import type { Config } from '@netlify/functions'
import { failure, ok, rpc } from '../lib/node.js'

type ChainInfo = {
  chain: string
  blocks: number
  headers: number
  bestblockhash: string
  difficulty: number
  verificationprogress: number
  estimatedheight?: number
  size_on_disk?: number
  valuePools?: { id: string; monitored: boolean; chainValue?: number }[]
  upgrades?: Record<string, { name: string; activationheight: number; status: string }>
}

type MiningInfo = { networksolps?: number; networkhashps?: number; pooledtx?: number }
type NetworkInfo = { version: number; subversion: string; connections: number; protocolversion: number }
type TipBlock = { time: number; height: number; hash: string; tx: string[]; size: number }

export default async () => {
  try {
    const [chainInfo, miningInfo, networkInfo] = (await Promise.all([
      rpc('getblockchaininfo'),
      rpc('getmininginfo').catch(() => ({})),
      rpc('getnetworkinfo').catch(() => ({})),
    ])) as [ChainInfo, MiningInfo, NetworkInfo]

    const tip = (await rpc('getblock', [chainInfo.bestblockhash, 1]).catch(() => null)) as TipBlock | null

    return ok(
      {
        chain: chainInfo.chain,
        height: chainInfo.blocks,
        headers: chainInfo.headers,
        bestBlockHash: chainInfo.bestblockhash,
        difficulty: chainInfo.difficulty,
        verificationProgress: chainInfo.verificationprogress,
        sizeOnDisk: chainInfo.size_on_disk ?? null,
        networkSolps: miningInfo.networksolps ?? miningInfo.networkhashps ?? null,
        mempoolTxs: miningInfo.pooledtx ?? null,
        connections: networkInfo.connections ?? null,
        nodeVersion: networkInfo.subversion ?? null,
        protocolVersion: networkInfo.protocolversion ?? null,
        valuePools: chainInfo.valuePools ?? [],
        upgrades: chainInfo.upgrades ?? {},
        tipTime: tip?.time ?? null,
      },
      10,
    )
  } catch (err) {
    return failure(err)
  }
}

export const config: Config = { path: '/api/status' }
