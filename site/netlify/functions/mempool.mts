import type { Config } from '@netlify/functions'
import { failure, ok, rpc } from '../lib/node.js'

type MempoolEntry = { size: number; fee: number; time: number }

export default async () => {
  try {
    const entries = (await rpc('getrawmempool', [true])) as Record<string, MempoolEntry>
    const txs = Object.entries(entries)
      .map(([txid, entry]) => ({ txid, size: entry.size, fee: entry.fee, time: entry.time }))
      .sort((a, b) => b.time - a.time)
      .slice(0, 25)

    return ok({ count: Object.keys(entries).length, txs }, 5)
  } catch (err) {
    return failure(err)
  }
}

export const config: Config = { path: '/api/mempool' }
