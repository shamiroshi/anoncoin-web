export type ValuePool = {
  id: string
  monitored: boolean
  chainValue?: number
  valueDelta?: number
}

export type ChainStatus = {
  chain: string
  height: number
  headers: number
  bestBlockHash: string
  difficulty: number
  verificationProgress: number
  sizeOnDisk: number | null
  networkSolps: number | null
  mempoolTxs: number | null
  connections: number | null
  nodeVersion: string | null
  protocolVersion: number | null
  valuePools: ValuePool[]
  upgrades: Record<string, { name: string; activationheight: number; status: string }>
  tipTime: number | null
}

export type BlockSummary = {
  height: number
  hash: string
  time: number
  size: number
  difficulty: number
  txCount: number
}

export type BlocksResponse = {
  tipHeight: number
  blocks: BlockSummary[]
}

export type TxVin = {
  txid?: string
  vout?: number
  coinbase?: string
  scriptSig?: { asm: string; hex: string }
  sequence?: number
}

export type TxVout = {
  value: number
  valueZat?: number
  n: number
  scriptPubKey: {
    asm: string
    hex: string
    type: string
    reqSigs?: number
    addresses?: string[]
  }
}

export type Transaction = {
  txid: string
  hash?: string
  version: number
  size?: number
  locktime: number
  expiryheight?: number
  blockhash?: string
  height?: number
  confirmations?: number
  time?: number
  blocktime?: number
  vin: TxVin[]
  vout: TxVout[]
  vjoinsplit?: unknown[]
  vShieldedSpend?: unknown[]
  vShieldedOutput?: unknown[]
  orchard?: { actions?: unknown[]; valueBalance?: number }
  valueBalance?: number
  valueBalanceZat?: number
}

export type BlockDetail = {
  hash: string
  confirmations: number
  size: number
  height: number
  version: number
  merkleroot: string
  finalsaplingroot?: string
  tx: (Transaction | string)[]
  time: number
  nonce: string
  solution?: string
  bits: string
  difficulty: number
  chainwork: string
  anchor?: string
  valuePools?: ValuePool[]
  previousblockhash?: string
  nextblockhash?: string
}

export type AddressDetail = {
  address: string
  balance?: number
  received?: number
  txids?: string[]
  unsupported?: boolean
}

export type SearchResult =
  | { kind: 'block'; target: string }
  | { kind: 'tx'; target: string }
  | { kind: 'address'; target: string }
  | { kind: 'shielded'; message: string }
  | { kind: 'not_found'; message: string }

export type MempoolResponse = {
  count: number
  txs: { txid: string; size: number; fee: number; time: number }[]
}
