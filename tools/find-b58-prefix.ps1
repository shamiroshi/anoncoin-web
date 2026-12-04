# Searches 2-byte Base58Check version prefixes for ones that yield a stable,
# human-recognizable leading string across the whole 20-byte payload space.
# Stability is checked against the extremes (all 0x00 / all 0xFF) plus probes.

$ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
$sha = [System.Security.Cryptography.SHA256]::Create()
$FIFTYEIGHT = [System.Numerics.BigInteger]58

function ConvertTo-Base58Check {
    param([byte[]]$Data)

    $h1 = $sha.ComputeHash($Data)
    $h2 = $sha.ComputeHash($h1)
    $full = New-Object byte[] ($Data.Length + 4)
    [Array]::Copy($Data, 0, $full, 0, $Data.Length)
    [Array]::Copy($h2, 0, $full, $Data.Length, 4)

    # BigInteger wants little-endian; append a 0 byte to force unsigned.
    $le = New-Object byte[] ($full.Length + 1)
    for ($i = 0; $i -lt $full.Length; $i++) { $le[$i] = $full[$full.Length - 1 - $i] }
    $bi = New-Object System.Numerics.BigInteger (,$le)

    $sb = New-Object System.Text.StringBuilder
    while ($bi -gt 0) {
        $rem = [int]($bi % $FIFTYEIGHT)
        [void]$sb.Insert(0, $ALPHABET[$rem])
        $bi = [System.Numerics.BigInteger]::Divide($bi, $FIFTYEIGHT)
    }
    foreach ($b in $full) { if ($b -eq 0) { [void]$sb.Insert(0, '1') } else { break } }
    return $sb.ToString()
}

# Payload probes: extremes bound the encoded range, midpoints catch instability.
$probes = @(
    (, [byte[]](@(0x00) * 20)),
    (, [byte[]](@(0xFF) * 20)),
    (, [byte[]](@(0x7F) * 20)),
    (, [byte[]](@(0x80) * 20))
) | ForEach-Object { $_ }

$results = @()
for ($v = 0; $v -lt 65536; $v++) {
    $v0 = [byte](($v -shr 8) -band 0xFF)
    $v1 = [byte]($v -band 0xFF)

    $prefix = $null
    $stable = $true
    foreach ($p in $probes) {
        $data = New-Object byte[] 22
        $data[0] = $v0
        $data[1] = $v1
        [Array]::Copy($p, 0, $data, 2, 20)
        $enc = ConvertTo-Base58Check -Data $data
        $head = $enc.Substring(0, 2)
        if ($null -eq $prefix) { $prefix = $head }
        elseif ($head -ne $prefix) { $stable = $false; break }
    }

    if ($stable) {
        $results += [pscustomobject]@{
            Version = ('0x{0:X2},0x{1:X2}' -f $v0, $v1)
            Prefix  = $prefix
        }
    }
}

$results | Export-Csv -NoTypeInformation -Path (Join-Path $PSScriptRoot 'b58-prefixes.csv')
Write-Host ("stable prefixes found: {0}" -f $results.Count)
