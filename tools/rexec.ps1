# Upload a local bash script to the ANON VPS and run it.
# Usage: .\tools\rexec.ps1 -Script .\tools\foo.sh [-TimeoutSec 3600]
param(
    [Parameter(Mandatory = $true)][string]$Script,
    [string]$Host_ = '104.168.79.93',
    [string]$User = 'root',
    [string]$Key = "$env:USERPROFILE\.ssh\anon_vps"
)

$ErrorActionPreference = 'Stop'
$name = Split-Path $Script -Leaf
$lf = (Get-Content -Raw $Script) -replace "`r`n", "`n"
$tmp = Join-Path $env:TEMP $name
[System.IO.File]::WriteAllText($tmp, $lf)

scp -i $Key -o BatchMode=yes -o StrictHostKeyChecking=accept-new $tmp "${User}@${Host_}:/root/$name"
if ($LASTEXITCODE -ne 0) { throw "scp failed with exit code $LASTEXITCODE" }

ssh -i $Key -o BatchMode=yes -o StrictHostKeyChecking=accept-new "${User}@${Host_}" "chmod +x /root/$name && bash /root/$name 2>&1"
exit $LASTEXITCODE
