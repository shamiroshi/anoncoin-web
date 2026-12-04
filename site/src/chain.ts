/**
 * Every protocol number shown on this site comes from here, and every value
 * here is read out of the anoncoind source tree (src/chainparams.cpp,
 * src/chainparamsbase.cpp, src/consensus/params.{h,cpp}, src/amount.h).
 * Change the chain, change this file -- nothing else hard-codes a parameter.
 */

export const COIN = {
  name: 'Anoncoin',
  ticker: 'ANON',
  tagline: 'Shielded money, mined by everyone.',
  decimals: 8,
  minorUnit: 'zatoshi',
} as const

/**
 * The emission curve is front-loaded: the subsidy halves five times across the
 * first year and then pays a flat tail for ever. Epoch length, the only chosen
 * number, is Consensus::SUBSIDY_EPOCH_LENGTH in src/consensus/params.h.
 */
export const EMISSION_EPOCHS: {
  epoch: number
  fromHeight: number
  toHeight: number
  reward: number
}[] = [
  { epoch: 1, fromHeight: 0, toHeight: 83_999, reward: 250_000 },
  { epoch: 2, fromHeight: 84_000, toHeight: 167_999, reward: 125_000 },
  { epoch: 3, fromHeight: 168_000, toHeight: 251_999, reward: 62_500 },
  { epoch: 4, fromHeight: 252_000, toHeight: 335_999, reward: 31_250 },
  { epoch: 5, fromHeight: 336_000, toHeight: 419_999, reward: 15_625 },
]

export const EMISSION = {
  /** Epoch 1's reward. There is no slow start: block 1 pays this in full. */
  blockReward: 250_000,
  epochLength: 84_000,
  epochCount: 5,
  epochs: EMISSION_EPOCHS,
  /** First height of the flat tail, and the reward it pays for ever after. */
  tailHeight: 420_000,
  tailReward: 10_000,
  halving: 'Halves every 84,000 blocks (~73 days) five times, then flat for ever.',
  slowStart: 'None. The first mined block pays the full 250,000 ANON.',
  devFund: 'None. 100% of every block subsidy goes to the miner.',
  founderReward: 'None.',
  /**
   * Paid by the coinbase of block 1, enforced by consensus rather than by
   * whoever mines that block: Consensus::PREMINE_AMOUNT in
   * src/consensus/params.h. It is additional to that block's 250,000 subsidy,
   * so block 1 issues 1,000,250,000 ANON.
   */
  premine: 1_000_000_000,
  premineHeight: 1,
  /** Block subsidy paid over the five epochs, i.e. the whole decaying part. */
  firstYearSubsidy: 40_687_250_000,
  /** The five epochs plus the premine: everything issued in year one. */
  firstYearTotal: 41_687_250_000,
  /**
   * There is no maximum supply. The tail never decays, so issuance grows
   * without bound at roughly 4.2e9 ANON a year.
   */
  maxSupply: null,
  /**
   * MAX_MONEY in src/amount.h. Not a monetary cap but a representability
   * limit: zcashd tracks supply in a signed 64-bit count of zatoshi, whose
   * ceiling is ~92.23e9 ANON. At 90e9 the chain reaches it about 11.5 years
   * after launch and will need a hard fork before then.
   */
  protocolCeiling: 90_000_000_000,
  protocolCeilingYears: 11.5,
} as const

export const CONSENSUS = {
  algorithm: 'Equihash (144,5)',
  equihashN: 144,
  equihashK: 5,
  /** Blossom is active from genesis, so this is the target at every height. */
  blockSpacing: 75,
  powAveragingWindow: 17,
  powMaxAdjustDown: 32,
  powMaxAdjustUp: 16,
  /**
   * The easiest target difficulty will ever reach. Zcash uses 0007ffff...,
   * which under Equihash (144,5) is ~8192 solutions per block -- far too much
   * work for a chain with no hashrate on day one. This is the easiest floor
   * the retargeting algorithm permits: maxUint/powLimit must stay at or above
   * nPowAveragingWindow, which rules out anything larger.
   */
  powLimit: '07ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
  /** Roughly how many Equihash solutions a block costs at the floor. */
  minDifficultySolutions: 32,
  shieldedPools: ['Sprout', 'Sapling', 'Orchard'],
} as const

export type NetworkKey = 'mainnet' | 'testnet' | 'regtest'

export const NETWORKS: Record<
  NetworkKey,
  {
    label: string
    magic: string
    magicAscii: string
    p2pPort: number
    rpcPort: number
    transparentPrefixes: [string, string]
    saplingHrp: string
    dataDirFlag: string
    genesisHash: string
  }
> = {
  mainnet: {
    label: 'Mainnet',
    magic: '0x414e4f4e',
    magicAscii: 'ANON',
    p2pPort: 9233,
    rpcPort: 8232,
    transparentPrefixes: ['a1', 'a3'],
    saplingHrp: 'as',
    dataDirFlag: '',
    genesisHash: '07c2bff14d7b39b18fb9cedd6dc278505f8e29fac01a0e56a2e0bf8b1fbfc976',
  },
  testnet: {
    label: 'Testnet',
    magic: '0x414e4f54',
    magicAscii: 'ANOT',
    p2pPort: 19233,
    rpcPort: 18232,
    transparentPrefixes: ['am', 'a2'],
    saplingHrp: 'atestsapling',
    dataDirFlag: '-testnet',
    genesisHash: '01efbbe1bdcbadc1df77f27b69555383eafde1af638082450b011cba437ba0c6',
  },
  regtest: {
    label: 'Regtest',
    magic: '0x414e4f52',
    magicAscii: 'ANOR',
    p2pPort: 19344,
    rpcPort: 18232,
    transparentPrefixes: ['am', 'a2'],
    saplingHrp: 'aregtestsapling',
    dataDirFlag: '-regtest',
    genesisHash: '0d2349164a165e44dd6287256a2105a54892a4d0f4e134da6fd6fe085384bff3',
  },
}

/**
 * All three networks share a merkle root because they share one genesis
 * coinbase transaction; only the nonce and the Equihash solution differ.
 */
export const GENESIS_MERKLE_ROOT =
  'cf4419682be0d10e9b386428c8dcd1443f08cb358ba7a091db5067ff68db3a96'

export const KEYS = {
  bip44CoinType: '0x414e (16718)',
  saplingPaymentAddress: 'as',
  saplingFullViewingKey: 'aviews',
  saplingIncomingViewingKey: 'aivks',
  saplingExtendedFvk: 'axviews',
  saplingExtendedSpendKey: 'anon-secret-extended-key-main',
  texAddress: 'atex',
} as const

/**
 * Anoncoin launches with the whole protocol switched on: every upgrade is
 * ALWAYS_ACTIVE, so the chain runs modern rules from block zero instead of
 * replaying eight years of Zcash's activation schedule.
 */
export const UPGRADES: { name: string; protocol: number }[] = [
  { name: 'Sprout', protocol: 170002 },
  { name: 'Overwinter', protocol: 170005 },
  { name: 'Sapling', protocol: 170007 },
  { name: 'Blossom', protocol: 170009 },
  { name: 'Heartwood', protocol: 170011 },
  { name: 'Canopy', protocol: 170013 },
  { name: 'NU5', protocol: 170100 },
  { name: 'NU6', protocol: 170120 },
  { name: 'NU6.1', protocol: 170140 },
  { name: 'NU6.2', protocol: 170150 },
]

export const BLOCKS_PER_DAY = Math.round(86_400 / CONSENSUS.blockSpacing)
export const BLOCKS_PER_YEAR = Math.round((365 * 86_400) / CONSENSUS.blockSpacing)
/** Issuance per day during epoch 1, which is the highest it ever is. */
export const DAILY_ISSUANCE = BLOCKS_PER_DAY * EMISSION.blockReward
/** Issuance per day once the flat tail begins, which is what it stays at. */
export const DAILY_TAIL_ISSUANCE = BLOCKS_PER_DAY * EMISSION.tailReward
export const ANNUAL_TAIL_ISSUANCE = BLOCKS_PER_YEAR * EMISSION.tailReward

export const UPSTREAM = {
  base: 'zcashd 6.20.0',
  baseCommit: '558f686',
  patchCount: 12,
} as const

/**
 * The published source. The node repository keeps the whole upstream zcashd
 * history underneath the Anoncoin commits, so `git diff 558f686..main` is the
 * entire fork and anyone can audit it or reproduce the binaries themselves.
 */
export const SOURCE = {
  node: 'https://github.com/CondomFun/anoncoin',
  nodeClone: 'https://github.com/CondomFun/anoncoin.git',
  web: 'https://github.com/CondomFun/anoncoin-web',
} as const

/**
 * Launch status. The explorer and the download page both read this so the site
 * cannot claim the network is live while it is not.
 */
export const LAUNCH = {
  stage: 'live',
  genesisMined: true,
  binariesPublished: true,
  summary:
    'Mainnet is live. Genesis is mined, the first node is running and mining, and a Linux build is published. There is one node on the network so far, so expect slow blocks and treat this as an early network.',
} as const

/**
 * The published build. `url` is served by the launch node over HTTPS; verify
 * the archive against `sha256` before running it.
 */
export const RELEASE = {
  version: '0.2.0',
  commit: 'b216aa20',
  platform: 'Linux x86_64',
  filename: 'anoncoin-0.2.0-b216aa20-linux-x86_64.tar.gz',
  url: 'https://104-168-79-93.sslip.io/dl/anoncoin-latest-linux-x86_64.tar.gz',
  sha256: '5a4dd052eed124659b83e319adf72d92fd1bcaf82a516da0f898ec0130461cf2',
  sizeMb: 111,
  seedNode: '104.168.79.93:9233',
} as const

export const ROADMAP: { title: string; detail: string; done: boolean }[] = [
  {
    title: 'Fork zcashd 6.20.0',
    detail: `${UPSTREAM.patchCount} patches on top of commit ${UPSTREAM.baseCommit}: Equihash (144,5) support, the front-loaded emission curve, dev-fund removal, network identity, and address prefixes.`,
    done: true,
  },
  {
    title: 'Equihash (144,5) solver',
    detail: 'The tromp solver is guarded against parameter mismatch so (144,5) blocks validate and mine correctly.',
    done: true,
  },
  {
    title: 'Activate the full protocol at genesis',
    detail:
      'Every network upgrade through NU6.2 is ALWAYS_ACTIVE, so Orchard, unified addresses and 75-second blocks are live from block zero rather than years of blocks away.',
    done: true,
  },
  {
    title: 'Reproducible node build',
    detail: 'A full depends + configure + make build of the node from a clean Linux host.',
    done: true,
  },
  {
    title: 'Mine genesis',
    detail: `Mined for all three networks. Mainnet genesis is ${NETWORKS.mainnet.genesisHash.slice(0, 16)}…, pinned in chainparams and asserted at startup.`,
    done: true,
  },
  {
    title: 'Mainnet launch',
    detail: 'The first node is running as a service, mining, and serving the explorer and the download over HTTPS.',
    done: true,
  },
  {
    title: 'Seed nodes and testnet',
    detail: 'DNS seeds and a public testnet, so that a second node has somewhere to connect without being told an address by hand.',
    done: false,
  },
  {
    title: 'More miners',
    detail: 'With one CPU on the network a block takes about a quarter of an hour. Difficulty will rise and blocks will reach the 75-second target as hashrate joins.',
    done: false,
  },
  {
    title: 'macOS and Windows builds',
    detail: 'Only a Linux x86_64 build is published today. Other platforms must be built from source.',
    done: false,
  },
]
