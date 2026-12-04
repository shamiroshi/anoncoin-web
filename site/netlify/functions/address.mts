import type { Config } from '@netlify/functions'
import { badRequest, failure, ok, rpc } from '../lib/node.js'

const TRANSPARENT = /^(a1|a3|am|a2)[1-9A-HJ-NP-Za-km-z]{20,}$/

/**
 * Transparent address lookup. These RPCs only exist when the node runs with
 * `-experimentalfeatures -insightexplorer`, so a missing-method error is
 * reported as an explorer capability gap rather than a chain error.
 */
export default async (req: Request) => {
  const addr = new URL(req.url).searchParams.get('id')?.trim()
  if (!addr) return badRequest('Pass a transparent address as ?id=')
  if (!TRANSPARENT.test(addr)) {
    return badRequest('Only transparent ANON addresses (a1/a3) can be looked up. Shielded balances are private.')
  }

  try {
    const balance = (await rpc('getaddressbalance', [{ addresses: [addr] }])) as {
      balance: number
      received: number
    }
    const txids = (await rpc('getaddresstxids', [{ addresses: [addr] }]).catch(() => [])) as string[]

    return ok({ address: addr, balance: balance.balance, received: balance.received, txids: txids.slice(-200).reverse() }, 20)
  } catch (err) {
    const message = (err as Error).message ?? ''
    if (/Method not found|insightexplorer|not enabled/i.test(message)) {
      return ok({ address: addr, unsupported: true }, 300)
    }
    return failure(err)
  }
}

export const config: Config = { path: '/api/address' }
