/**
 * Verifies that the constants published on the website still match the
 * anoncoind source tree. The fork moves; this is how we find out before the
 * site starts lying about consensus.
 *
 *   npm run check:chain
 *
 * Exits 0 and skips if ../fork is not present (e.g. on Netlify's builders).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const siteRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const fork = join(siteRoot, '..', 'fork')

if (!existsSync(fork)) {
  console.log('check-chain: ../fork not found, skipping.')
  process.exit(0)
}

const read = (rel) => readFileSync(join(fork, rel), 'utf8')
const chainTs = readFileSync(join(siteRoot, 'src', 'chain.ts'), 'utf8')

const failures = []
const check = (label, expected, actual) => {
  const ok = String(expected) === String(actual)
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${label}: site=${actual} source=${expected}`)
  if (!ok) failures.push(label)
}

/** Pull `name: <number>` out of chain.ts, ignoring numeric separators. */
const siteNum = (name) => {
  const m = chainTs.match(new RegExp(`${name}:\\s*([0-9_]+)`))
  return m ? Number(m[1].replaceAll('_', '')) : undefined
}
const siteStr = (name) => chainTs.match(new RegExp(`${name}:\\s*'([^']*)'`))?.[1]

const first = (text, re, label) => {
  const m = text.match(re)
  if (!m) throw new Error(`could not locate ${label} in the source tree`)
  return m[1]
}

const amount = read('src/amount.h')
const params = read('src/consensus/params.cpp')
const paramsH = read('src/consensus/params.h')
const chainparams = read('src/chainparams.cpp')
const basep = read('src/chainparamsbase.cpp')

// Supply
check(
  'protocolCeiling',
  Number(first(amount, /MAX_MONEY = (\d+)LL \* COIN/, 'MAX_MONEY')),
  siteNum('protocolCeiling'),
)
check(
  'blockReward',
  Number(first(params, /CAmount nSubsidy = (\d+) \* COIN/, 'block subsidy')),
  siteNum('blockReward'),
)
check(
  'slowStartInterval',
  Number(first(chainparams, /nSubsidySlowStartInterval = (\d+)/, 'slow start')),
  siteNum('slowStartInterval'),
)

// Proof of work
const [, n, k] = chainparams.match(/const size_t N = (\d+), K = (\d+);/)
check('equihashN', n, siteNum('equihashN'))
check('equihashK', k, siteNum('equihashK'))
check(
  'blockSpacing',
  Number(first(paramsH, /POST_BLOSSOM_POW_TARGET_SPACING = (\d+)/, 'block spacing')),
  siteNum('blockSpacing'),
)
check(
  'powAveragingWindow',
  Number(first(chainparams, /nPowAveragingWindow = (\d+)/, 'averaging window')),
  siteNum('powAveragingWindow'),
)
check(
  'powMaxAdjustDown',
  Number(first(chainparams, /nPowMaxAdjustDown = (\d+)/, 'max adjust down')),
  siteNum('powMaxAdjustDown'),
)
check(
  'powMaxAdjustUp',
  Number(first(chainparams, /nPowMaxAdjustUp = (\d+)/, 'max adjust up')),
  siteNum('powMaxAdjustUp'),
)
check('powLimit', first(chainparams, /powLimit = uint256S\("([0-9a-f]+)"\)/, 'powLimit'), siteStr('powLimit'))

// Network identity. Ports appear mainnet, testnet, regtest in source order.
const p2pPorts = [...chainparams.matchAll(/nDefaultPort = (\d+)/g)].map((m) => Number(m[1]))
const rpcPorts = [...basep.matchAll(/nRPCPort = (\d+)/g)].map((m) => Number(m[1]))
const sitePorts = [...chainTs.matchAll(/p2pPort: (\d+)/g)].map((m) => Number(m[1]))
const siteRpc = [...chainTs.matchAll(/rpcPort: (\d+)/g)].map((m) => Number(m[1]))
check('p2p ports', p2pPorts.join(','), sitePorts.join(','))
check('rpc ports', rpcPorts.join(','), siteRpc.join(','))

// The site states that every upgrade is live at genesis; confirm Blossom is,
// since the 75 s block target and blocks-per-day figures depend on it.
const blossom = chainparams.match(
  /UPGRADE_BLOSSOM\]\.nActivationHeight =\s*\n\s*Consensus::NetworkUpgrade::(\w+)/,
)?.[1]
check('Blossom activation', 'ALWAYS_ACTIVE', blossom)

// The site says genesis is unmined; that holds while the asserts still carry
// upstream Zcash hashes.
const genesisMined = !chainparams.includes(
  '0x00040fe8ec8471911baa1db1266ea15dd06b4a8a5c453883c000b031973dce08',
)
check('genesisMined', genesisMined, /genesisMined:\s*true/.test(chainTs))

// Patch count relative to the upstream base commit.
const baseCommit = siteStr('baseCommit')
const count = execFileSync('git', ['rev-list', '--count', `${baseCommit}..HEAD`], {
  cwd: fork,
  encoding: 'utf8',
}).trim()
check('patchCount', count, siteNum('patchCount'))

console.log()
if (failures.length) {
  console.error(`check-chain: ${failures.length} value(s) drifted: ${failures.join(', ')}`)
  console.error('Update site/src/chain.ts (and any prose that quotes these numbers).')
  process.exit(1)
}
console.log('check-chain: site matches the anoncoind source tree.')
