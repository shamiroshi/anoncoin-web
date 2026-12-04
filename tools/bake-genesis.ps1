# Write mined genesis values into fork/src/chainparams.cpp.
#
# The genesis miner (ANON_MINE_GENESIS=1) prints nNonce, nSolution, the block
# hash and the merkle root for each network in turn. This substitutes all three
# networks' values into the CreateGenesisBlock calls and the asserts that guard
# them, in one pass.
#
#   .\tools\bake-genesis.ps1

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Path = Join-Path $Root 'fork\src\chainparams.cpp'

# In file order: mainnet, testnet, regtest.
$Networks = @(
    @{
        label    = 'mainnet'
        nonce    = '0x0000000000000000000000000000000000000000000000000000000000000006'
        solution = '02b11077b9a1899374c5f634429af064792be8b764eb944666231fc9c2cad95108220da57e7393de6f891ab4f00902c38b9e10fa66fcf73f90fbff7633cdd2e4c51f28f28d4483b4e5d88837247a4897c21ad9c9f0fa6f351a3f3e62ce7b5b5a43fe7043'
        hash     = '0x07c2bff14d7b39b18fb9cedd6dc278505f8e29fac01a0e56a2e0bf8b1fbfc976'
        merkle   = '0xcf4419682be0d10e9b386428c8dcd1443f08cb358ba7a091db5067ff68db3a96'
    },
    @{
        label    = 'testnet'
        nonce    = '0x000000000000000000000000000000000000000000000000000000000000000b'
        solution = '0fe1b45ddc408eb08db6cd40a27c92fba0fe04b0b87d80ae1a2f1b0ae2776b19b1d28d283914e14f6c5ef58a4743e968849e105a3bf9d67e690aaeb5b26f294f98cf2c65f375eae1f5939c39327f7d3e1a6934995702ebe47054fafa024b650791f85705'
        hash     = '0x01efbbe1bdcbadc1df77f27b69555383eafde1af638082450b011cba437ba0c6'
        merkle   = '0xcf4419682be0d10e9b386428c8dcd1443f08cb358ba7a091db5067ff68db3a96'
    },
    @{
        label    = 'regtest'
        nonce    = '0x0000000000000000000000000000000000000000000000000000000000000033'
        solution = '00a6993bb19eaef3c5120bcce91615aed18502e50b9cf80e86372d0778caf25396a1efac'
        hash     = '0x0d2349164a165e44dd6287256a2105a54892a4d0f4e134da6fd6fe085384bff3'
        merkle   = '0xcf4419682be0d10e9b386428c8dcd1443f08cb358ba7a091db5067ff68db3a96'
    }
)

$src = [System.IO.File]::ReadAllText($Path)

$callRe = [regex]'(genesis = CreateGenesisBlock\(\s*\r?\n\s*\d+,\s*\r?\n\s*uint256S\(")0x[0-9a-f]{64}("\),\s*\r?\n\s*ParseHex\(")[0-9a-f]+("\),)'
$assertRe = [regex]'(assert\(consensus\.hashGenesisBlock == uint256S\(")0x[0-9a-f]{64}("\)\);\s*\r?\n\s*assert\(genesis\.hashMerkleRoot == uint256S\(")0x[0-9a-f]{64}("\)\);)'

$calls = @($callRe.Matches($src))
$asserts = @($assertRe.Matches($src))

if ($calls.Count -ne 3 -or $asserts.Count -ne 3) {
    throw "Expected 3 CreateGenesisBlock calls and 3 assert pairs; found $($calls.Count) and $($asserts.Count)."
}

# Back to front, so the earlier match offsets stay valid.
for ($i = 2; $i -ge 0; $i--) {
    $net = $Networks[$i]

    $m = $asserts[$i]
    $src = $src.Substring(0, $m.Index) +
           $m.Groups[1].Value + $net.hash +
           $m.Groups[2].Value + $net.merkle +
           $m.Groups[3].Value +
           $src.Substring($m.Index + $m.Length)

    $m = $calls[$i]
    $src = $src.Substring(0, $m.Index) +
           $m.Groups[1].Value + $net.nonce +
           $m.Groups[2].Value + $net.solution +
           $m.Groups[3].Value +
           $src.Substring($m.Index + $m.Length)

    Write-Output "baked $($net.label): $($net.hash)"
}

[System.IO.File]::WriteAllText($Path, $src)
Write-Output "wrote $Path"
