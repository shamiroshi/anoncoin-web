import type { Config } from '@netlify/functions'
import { badRequest, failure, ok, rpc } from '../lib/node.js'

const HEX64 = /^[0-9a-f]{64}$/i

/**
 * Resolves a free-text query to an explorer route. A 64-character hex string is
 * ambiguous between a block hash and a txid, so we ask the node which one it is
 * rather than guessing.
 */
export default async (req: Request) => {
  const q = new URL(req.url).searchParams.get('q')?.trim()
  if (!q) return badRequest('Pass a search term as ?q=')

  try {
    if (/^\d+$/.test(q)) {
      const tipHeight = (await rpc('getblockcount')) as number
      const height = Number(q)
      if (height > tipHeight) {
        return ok({ kind: 'not_found', message: `Height ${height} is beyond the chain tip (${tipHeight}).` })
      }
      return ok({ kind: 'block', target: q })
    }

    if (HEX64.test(q)) {
      const hex = q.toLowerCase()
      const asBlock = await rpc('getblockheader', [hex]).then(() => true).catch(() => false)
      if (asBlock) return ok({ kind: 'block', target: hex })

      const asTx = await rpc('getrawtransaction', [hex, 1]).then(() => true).catch(() => false)
      if (asTx) return ok({ kind: 'tx', target: hex })

      return ok({ kind: 'not_found', message: 'No block or transaction matches that hash.' })
    }

    // Shielded addresses are private by construction: there is nothing on chain
    // to look up, and saying so is more useful than an empty result page.
    if (/^(as1|anon-secret|aviews|axviews|aivks)/i.test(q)) {
      return ok({ kind: 'shielded', message: 'Shielded addresses are not visible on the public chain.' })
    }

    if (/^(a1|a3|am|a2)[1-9A-HJ-NP-Za-km-z]{20,}$/.test(q)) {
      return ok({ kind: 'address', target: q })
    }

    return ok({ kind: 'not_found', message: 'That does not look like a height, hash, txid, or ANON address.' })
  } catch (err) {
    return failure(err)
  }
}

export const config: Config = { path: '/api/search' }
