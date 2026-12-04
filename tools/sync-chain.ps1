# Ship commits from the local fork/ to /opt/anon on the VPS, then restart the
# compile. This is the `sync-chain` step.
#
#   .\tools\sync-chain.ps1                 # stop build, ship, restart build
#   .\tools\sync-chain.ps1 -NoRestart      # ship only
#
# Requires the `server` lane. Everything runs inside one flock'd remote script,
# so no other agent can slip a build in between the stop and the restart.
#
# Safety: the remote fast-forwards only. If /opt/anon has commits that are not
# in local fork/, the merge is refused rather than discarding them.

[CmdletBinding()]
param(
    [switch]$NoRestart,
    [string]$Branch = 'main',
    [string]$Server = '104.168.79.93',
    [string]$User = 'root',
    [string]$Key = "$env:USERPROFILE\.ssh\anon_vps",
    [string]$Agent = $env:ANON_AGENT
)

$ErrorActionPreference = 'Stop'
$Root   = Split-Path -Parent $PSScriptRoot
$ForkIx = Join-Path $Root 'fork'

$lockFile = Join-Path $Root '.agent\locks\server.lock'
if (-not (Test-Path $lockFile)) {
    Write-Output "REFUSED  Claim the server lane first: .\tools\lane.ps1 claim server -Task '...'"
    exit 3
}
$held = Get-Content -Raw $lockFile | ConvertFrom-Json
if ($held.agent -ne $Agent) {
    Write-Output "REFUSED  The server lane belongs to $($held.agent): $($held.task)"
    exit 3
}

Push-Location $ForkIx
try {
    if (git status --porcelain) {
        Write-Output 'REFUSED  fork/ has uncommitted changes. Commit them first so the server matches a real commit.'
        exit 3
    }
    $head = (git rev-parse --short HEAD).Trim()
    Write-Output "Local $Branch is at $head. Bundling..."
    $bundle = Join-Path $env:TEMP 'anoncoin-sync.bundle'
    git bundle create $bundle $Branch --quiet
    if ($LASTEXITCODE -ne 0) { throw 'git bundle failed' }
}
finally { Pop-Location }

$size = [math]::Round((Get-Item $bundle).Length / 1MB, 1)
Write-Output "Uploading ${size}MB bundle..."
scp -i $Key -o BatchMode=yes -o StrictHostKeyChecking=accept-new $bundle "${User}@${Server}:/root/anoncoin-sync.bundle"
if ($LASTEXITCODE -ne 0) { throw "scp failed with exit code $LASTEXITCODE" }

$restart = if ($NoRestart) { 'no' } else { 'yes' }

# Single-quoted here-string: PowerShell must not touch the bash $ expansions.
# Placeholders are substituted below.
$remote = @'
set -uo pipefail
cd /opt/anon || exit 1

echo "=== stopping any running build ==="
if pgrep -f 'zcutil/build.sh' >/dev/null; then
  pkill -f 'zcutil/build.sh'
  pkill -9 -f 'cc1plus' 2>/dev/null
  n=0
  while pgrep -f 'zcutil/build.sh' >/dev/null && [ $n -lt 20 ]; do
    sleep 1
    n=$((n + 1))
  done
  echo "stopped (object files are kept, so the restart resumes)"
else
  echo "nothing was running"
fi

echo "=== shipping __HEAD__ ==="
before=$(git rev-parse --short HEAD)
git fetch --quiet /root/anoncoin-sync.bundle "__BRANCH__:refs/remotes/sync/__BRANCH__" || { echo "FATAL: fetch failed"; exit 1; }
if ! git merge --ff-only "refs/remotes/sync/__BRANCH__"; then
  echo "FATAL: not a fast-forward. /opt/anon has commits that local fork/ does not."
  echo "       Nothing was changed. Reconcile the two histories first."
  exit 1
fi
echo "moved $before -> $(git rev-parse --short HEAD)"
git --no-pager log --oneline -3

if [ "__RESTART__" = "yes" ]; then
  echo "=== restarting compile ==="
  echo "--- restart after sync to __HEAD__ ---" >> /var/log/anon-build.log
  setsid nohup nice -n 10 ionice -c2 -n6 \
    ./zcutil/build.sh -j3 >> /var/log/anon-build.log 2>&1 < /dev/null &
  sleep 6
  echo "compile pid(s): $(pgrep -f 'zcutil/build.sh' | tr '\n' ' ')"
fi
'@

$remote = $remote.
    Replace('__HEAD__', $head).
    Replace('__BRANCH__', $Branch).
    Replace('__RESTART__', $restart) -replace "`r`n", "`n"

$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($remote))
ssh -i $Key -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20 `
    "$User@$Server" "mkdir -p /var/lock; exec 9>/var/lock/anon-vps.lock; flock -w 60 9 || { echo 'VPS-BUSY'; exit 75; }; echo $b64 | base64 -d | bash 2>&1"
exit $LASTEXITCODE
