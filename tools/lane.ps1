# Lane coordination for multiple agents working on Anoncoin at the same time.
#
#   .\tools\lane.ps1 status
#   .\tools\lane.ps1 claim server -Task "run depends build"
#   .\tools\lane.ps1 beat server
#   .\tools\lane.ps1 log -Message "depends finished, 20/20 cached"
#   .\tools\lane.ps1 release server
#
# A lane is a slice of the project only one agent may touch at a time.
# Locks live in .agent/locks/<lane>.lock; the shared log is .agent/JOURNAL.md.

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet('status', 'claim', 'release', 'beat', 'log', 'whoami',
                 'plan', 'next', 'start', 'done', 'block')]
    [string]$Action,

    [Parameter(Position = 1)]
    [string]$Lane,

    [string]$Step,
    [string]$Task,
    [string]$Message,
    [string]$Agent = $env:ANON_AGENT,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'

$Root     = Split-Path -Parent $PSScriptRoot
$LockDir  = Join-Path $Root '.agent\locks'
$Journal  = Join-Path $Root '.agent\JOURNAL.md'
$PlanFile = Join-Path $Root '.agent\plan.json'
$StaleMin = 45

# For step actions the positional argument is a step id, not a lane.
if ($Action -in 'start', 'done', 'block' -and -not $Step) { $Step = $Lane; $Lane = $null }

$Lanes = [ordered]@{
    chain  = 'fork/ and patches/ - C++ source, chainparams, genesis, commits'
    server = 'the VPS 104.168.79.93 - builds, node, systemd, firewall'
    site   = 'site/ - website, block explorer, Netlify deploys'
    infra  = 'tools/, COORDINATION.md, .cursor/ - scripts and coordination'
}

New-Item -ItemType Directory -Force -Path $LockDir | Out-Null

function Get-Stamp { (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') }

function Resolve-Agent {
    if ($Agent) { return $Agent }
    throw "No agent name. Run: `$env:ANON_AGENT = '<short-name>'  (e.g. 'chain-agent') and retry."
}

function Get-LanePath {
    param([string]$Name)
    if (-not $Name) { throw "This action needs a lane name. One of: $($Lanes.Keys -join ', ')" }
    if (-not $Lanes.Contains($Name)) { throw "Unknown lane '$Name'. One of: $($Lanes.Keys -join ', ')" }
    Join-Path $LockDir "$Name.lock"
}

function Read-Lock {
    param([string]$Path)
    if (-not (Test-Path $Path)) { return $null }
    try { Get-Content -Raw $Path | ConvertFrom-Json } catch { $null }
}

function Get-AgeMinutes {
    param($Lock)
    if (-not $Lock.heartbeat) { return [double]::MaxValue }
    ((Get-Date) - [datetime]$Lock.heartbeat).TotalMinutes
}

function Write-Journal {
    param([string]$Text)
    if (-not (Test-Path $Journal)) {
        Set-Content -Path $Journal -Encoding UTF8 -Value @(
            '# Agent journal',
            '',
            'Append-only. Newest entries at the bottom. This is how agents tell each',
            'other what happened; read the tail before starting work.',
            ''
        )
    }
    Add-Content -Path $Journal -Encoding UTF8 -Value $Text
}

function Read-Plan {
    if (-not (Test-Path $PlanFile)) { throw "No plan at $PlanFile." }
    Get-Content -Raw $PlanFile | ConvertFrom-Json
}

function Save-Plan {
    param($Plan)
    $Plan.updated = Get-Stamp
    $Plan | ConvertTo-Json -Depth 6 | Set-Content -Path $PlanFile -Encoding UTF8
}

function Get-Step {
    param($Plan, [string]$Id)
    if (-not $Id) { throw "This action needs a step id. Run: .\tools\lane.ps1 plan" }
    $s = $Plan.steps | Where-Object { $_.id -eq $Id }
    if (-not $s) { throw "Unknown step '$Id'. Run: .\tools\lane.ps1 plan" }
    $s
}

# A step is blocked until every prerequisite is 'done'.
function Get-Unmet {
    param($Plan, $StepObj)
    $unmet = @()
    foreach ($needId in @($StepObj.needs)) {
        if (-not $needId) { continue }
        $dep = $Plan.steps | Where-Object { $_.id -eq $needId }
        if (-not $dep) { $unmet += "$needId (unknown step)"; continue }
        if ($dep.status -ne 'done') { $unmet += "$needId is $($dep.status)" }
    }
    $unmet
}

switch ($Action) {

    'whoami' {
        if ($Agent) { Write-Output "agent: $Agent" } else { Write-Output 'agent: (unset - set $env:ANON_AGENT)' }
    }

    'status' {
        $rows = foreach ($name in $Lanes.Keys) {
            $lock = Read-Lock (Join-Path $LockDir "$name.lock")
            if ($lock) {
                $age = Get-AgeMinutes $lock
                [pscustomobject]@{
                    Lane  = $name
                    State = if ($age -gt $StaleMin) { 'STALE' } else { 'HELD' }
                    Owner = $lock.agent
                    Idle  = '{0:N0}m' -f $age
                    Task  = $lock.task
                }
            }
            else {
                [pscustomobject]@{ Lane = $name; State = 'free'; Owner = ''; Idle = ''; Task = $Lanes[$name] }
            }
        }
        $rows | Format-Table -AutoSize
        if (Test-Path $Journal) {
            Write-Output "--- last 12 journal lines ---"
            Get-Content $Journal -Tail 12
        }
    }

    'claim' {
        $me   = Resolve-Agent
        $path = Get-LanePath $Lane
        $lock = Read-Lock $path

        if ($lock -and $lock.agent -eq $me) {
            # Already ours: refresh and update the task description.
            $lock.heartbeat = Get-Stamp
            if ($Task) { $lock.task = $Task }
            $lock | ConvertTo-Json | Set-Content -Path $path -Encoding UTF8
            Write-Output "OK  already yours: $Lane"
            break
        }

        if ($lock) {
            $age = Get-AgeMinutes $lock
            if ($age -le $StaleMin -and -not $Force) {
                Write-Output "BUSY  '$Lane' is held by $($lock.agent) since $($lock.claimed) (last active $('{0:N0}' -f $age)m ago)."
                Write-Output "      Task: $($lock.task)"
                Write-Output "      Do not touch this lane. Work another lane, or wait and retry."
                exit 3
            }
            $why = if ($Force) { 'forced' } else { "stale after $('{0:N0}' -f $age)m" }
            Write-Journal "- $(Get-Stamp) **$me** took over lane ``$Lane`` from $($lock.agent) ($why)"
            Remove-Item $path -Force
        }

        $new = [pscustomobject]@{
            lane      = $Lane
            agent     = $me
            task      = if ($Task) { $Task } else { '(unspecified)' }
            claimed   = Get-Stamp
            heartbeat = Get-Stamp
            pid       = $PID
        }
        $new | ConvertTo-Json | Set-Content -Path $path -Encoding UTF8
        Write-Journal "- $(Get-Stamp) **$me** claimed ``$Lane`` - $($new.task)"
        Write-Output "OK  claimed: $Lane"
    }

    'beat' {
        $me   = Resolve-Agent
        $path = Get-LanePath $Lane
        $lock = Read-Lock $path
        if (-not $lock)            { Write-Output "WARN  '$Lane' is not claimed."; exit 1 }
        if ($lock.agent -ne $me)   { Write-Output "WARN  '$Lane' belongs to $($lock.agent), not you."; exit 3 }
        $lock.heartbeat = Get-Stamp
        if ($Task) { $lock.task = $Task }
        $lock | ConvertTo-Json | Set-Content -Path $path -Encoding UTF8
        Write-Output "OK  heartbeat: $Lane"
    }

    'release' {
        $me   = Resolve-Agent
        $path = Get-LanePath $Lane
        $lock = Read-Lock $path
        if (-not $lock) { Write-Output "OK  '$Lane' was already free."; break }
        if ($lock.agent -ne $me -and -not $Force) {
            Write-Output "REFUSED  '$Lane' belongs to $($lock.agent). Use -Force only if it is clearly abandoned."
            exit 3
        }
        Remove-Item $path -Force
        Write-Journal "- $(Get-Stamp) **$me** released ``$Lane``$(if ($Message) { " - $Message" })"
        Write-Output "OK  released: $Lane"
    }

    'log' {
        $me = Resolve-Agent
        if (-not $Message) { throw 'Pass -Message "what happened".' }
        Write-Journal "- $(Get-Stamp) **$me**$(if ($Lane) { " [$Lane]" }) $Message"
        Write-Output 'OK  logged.'
    }

    'plan' {
        $plan = Read-Plan
        $plan.steps | ForEach-Object {
            $unmet = Get-Unmet $plan $_
            [pscustomobject]@{
                Step    = $_.id
                Lane    = $_.lane
                Status  = $_.status
                Gate    = if ($_.status -ne 'todo') { '-' }
                          elseif ($unmet.Count) { 'WAITS ON ' + ($unmet -join ', ') }
                          else { 'READY NOW' }
                ETA     = $_.eta
                Title   = $_.title
            }
        } | Format-Table -AutoSize -Wrap
    }

    'next' {
        $plan = Read-Plan
        $ready = $plan.steps | Where-Object {
            $_.status -eq 'todo' -and -not (Get-Unmet $plan $_).Count -and
            (-not $Lane -or $_.lane -eq $Lane)
        }
        if (-not $ready) {
            Write-Output 'Nothing is startable right now.'
            $plan.steps | Where-Object { $_.status -eq 'running' } | ForEach-Object {
                Write-Output "  waiting on: $($_.id) [$($_.lane)] is running - $($_.title)"
            }
            break
        }
        foreach ($s in $ready) {
            Write-Output "READY  $($s.id)  [lane: $($s.lane)]  (~$($s.eta))"
            Write-Output "       $($s.title)"
            Write-Output "       $($s.note)"
            Write-Output ''
        }
    }

    'start' {
        $me   = Resolve-Agent
        $plan = Read-Plan
        $s    = Get-Step $plan $Step
        if ($s.status -eq 'done')    { Write-Output "ALREADY DONE  $($s.id) - do not redo it."; exit 3 }
        if ($s.status -eq 'running') { Write-Output "ALREADY RUNNING  $($s.id) (started by $($s.owner)). Do not start a second copy."; exit 3 }

        $unmet = Get-Unmet $plan $s
        if ($unmet.Count) {
            Write-Output "GATED  '$($s.id)' cannot start yet. Waiting on: $($unmet -join ', ')"
            Write-Output "       Starting it now would collide. Run '.\tools\lane.ps1 next' for what you CAN do."
            exit 3
        }

        $lock = Read-Lock (Join-Path $LockDir "$($s.lane).lock")
        if ($lock -and $lock.agent -ne $me -and (Get-AgeMinutes $lock) -le $StaleMin) {
            Write-Output "BUSY  '$($s.id)' runs in lane '$($s.lane)', held by $($lock.agent): $($lock.task)"
            exit 3
        }

        $s.status = 'running'
        $s | Add-Member -NotePropertyName owner   -NotePropertyValue $me -Force
        $s | Add-Member -NotePropertyName started -NotePropertyValue (Get-Stamp) -Force
        Save-Plan $plan
        Write-Journal "- $(Get-Stamp) **$me** STARTED ``$($s.id)`` [$($s.lane)] - $($s.title)"
        Write-Output "OK  started: $($s.id)"
    }

    'done' {
        $me   = Resolve-Agent
        $plan = Read-Plan
        $s    = Get-Step $plan $Step
        $s.status = 'done'
        $s | Add-Member -NotePropertyName finished -NotePropertyValue (Get-Stamp) -Force
        Save-Plan $plan
        Write-Journal "- $(Get-Stamp) **$me** DONE ``$($s.id)``$(if ($Message) { " - $Message" })"
        Write-Output "OK  done: $($s.id)"

        # Tell the operator what this just unblocked, so the next agent can pick it up.
        $freed = $plan.steps | Where-Object { $_.status -eq 'todo' -and -not (Get-Unmet $plan $_).Count }
        if ($freed) {
            Write-Output 'This unblocked:'
            $freed | ForEach-Object { Write-Output "  -> $($_.id) [lane: $($_.lane)] $($_.title)" }
        }
    }

    'block' {
        $me   = Resolve-Agent
        $plan = Read-Plan
        $s    = Get-Step $plan $Step
        if (-not $Message) { throw 'Pass -Message "why it is blocked".' }
        $s.status = 'blocked'
        $s | Add-Member -NotePropertyName blocker -NotePropertyValue $Message -Force
        Save-Plan $plan
        Write-Journal "- $(Get-Stamp) **$me** BLOCKED ``$($s.id)`` - $Message"
        Write-Output "OK  marked blocked: $($s.id)"
    }
}
