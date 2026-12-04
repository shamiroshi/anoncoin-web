# Safe remote execution on the Anoncoin VPS for multiple agents.
#
#   .\tools\vps.ps1 -ReadOnly -Command "tail -40 /var/log/anon-build.log"
#   .\tools\vps.ps1 -Command "apt-get install -y foo"
#   .\tools\vps.ps1 -Script .\tools\vps-build-start.sh
#   .\tools\vps.ps1 -Script .\tools\vps-mine-genesis.sh -ScriptArgs mainnet
#
# Two layers of protection:
#   1. Local - mutating calls require you to hold the `server` lane (lane.ps1).
#   2. Remote - the command runs under flock on /var/lock/anon-vps.lock, so even
#      a perfect race cannot put two builds on the box at once.
#
# -ReadOnly skips both: inspection is always safe and never blocks another agent.

[CmdletBinding(DefaultParameterSetName = 'Command')]
param(
    [Parameter(Mandatory = $true, ParameterSetName = 'Command')]
    [string]$Command,

    [Parameter(Mandatory = $true, ParameterSetName = 'Script')]
    [string]$Script,

    [Parameter(ParameterSetName = 'Script')]
    [string[]]$ScriptArgs = @(),

    [switch]$ReadOnly,
    [int]$LockWaitSec = 10,
    [string]$Server = '104.168.79.93',
    [string]$User = 'root',
    [string]$Key = "$env:USERPROFILE\.ssh\anon_vps",
    [string]$Agent = $env:ANON_AGENT
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

$ssh = @(
    '-i', $Key,
    '-o', 'BatchMode=yes',
    '-o', 'StrictHostKeyChecking=accept-new',
    '-o', 'ConnectTimeout=20',
    '-o', 'ServerAliveInterval=30',
    "$User@$Server"
)

if (-not $ReadOnly) {
    $lockFile = Join-Path $Root '.agent\locks\server.lock'
    if (Test-Path $lockFile) {
        $held = Get-Content -Raw $lockFile | ConvertFrom-Json
        if ($held.agent -ne $Agent) {
            Write-Output "REFUSED  The 'server' lane is held by $($held.agent): $($held.task)"
            Write-Output "         Use -ReadOnly to inspect, or wait for them to release it."
            exit 3
        }
    }
    else {
        Write-Output "REFUSED  You do not hold the 'server' lane."
        Write-Output "         Run: .\tools\lane.ps1 claim server -Task '<what you are doing>'"
        Write-Output "         Or pass -ReadOnly for inspection-only commands."
        exit 3
    }
}

# Build the remote payload.
if ($PSCmdlet.ParameterSetName -eq 'Script') {
    $name = Split-Path $Script -Leaf
    $lf   = (Get-Content -Raw $Script) -replace "`r`n", "`n"
    $tmp  = Join-Path $env:TEMP $name
    [System.IO.File]::WriteAllText($tmp, $lf)

    scp -i $Key -o BatchMode=yes -o StrictHostKeyChecking=accept-new $tmp "${User}@${Server}:/root/$name"
    if ($LASTEXITCODE -ne 0) { throw "scp failed with exit code $LASTEXITCODE" }

    $quoted  = ($ScriptArgs | ForEach-Object { "'" + ($_ -replace "'", "'\''") + "'" }) -join ' '
    $payload = "chmod +x /root/$name && bash /root/$name $quoted"
}
else {
    $payload = $Command
}

if ($ReadOnly) {
    # Base64 the payload for the same reason the locked path does: otherwise
    # PowerShell and ssh between them eat the quoting before bash sees it.
    $b64ro = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($payload -replace "`r`n", "`n")))
    ssh @ssh "echo $b64ro | base64 -d | bash 2>&1"
    exit $LASTEXITCODE
}

# Wrap in flock and record who is holding the box, for the other agents.
$remote = @"
mkdir -p /var/lock
exec 9>/var/lock/anon-vps.lock
if ! flock -w $LockWaitSec 9; then
  echo "VPS-BUSY: another agent holds /var/lock/anon-vps.lock"
  cat /var/lock/anon-vps.owner 2>/dev/null
  exit 75
fi
echo "agent=$Agent since=`$(date -u +%FT%TZ)" > /var/lock/anon-vps.owner
trap 'rm -f /var/lock/anon-vps.owner' EXIT
# Run the payload with fd 9 closed. This shell keeps holding the lock, but any
# job the payload detaches cannot inherit it -- otherwise a backgrounded build
# or miner would hold the server lock for its entire life and wedge everyone.
( $payload ) 9>&-
"@ -replace "`r`n", "`n"

# Ship it base64-encoded so no quoting or CRLF translation can corrupt it.
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($remote))
ssh @ssh "echo $b64 | base64 -d | bash 2>&1"
$code = $LASTEXITCODE
if ($code -eq 75) {
    Write-Output "         Another agent is mid-operation on the server. Wait and retry."
}
exit $code
