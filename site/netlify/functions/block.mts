import type { Config } from '@netlify/functions'
import { badRequest, failure, ok, rpc } from '../lib/node.js'

const HASH = /^[0-9a-f]{64}$/i

export default async (req: Request) => {
  const id = new URL(req.url).searchParams.get('id')?.trim()
  if (!id) return badRequest('Pass a block height or hash as ?id=')

  try {
    let hash: string
    if (HASH.test(id)) {
      hash = id.toLowerCase()
    } else if (/^\d+$/.test(id)) {
      hash = (await rpc('getblockhash', [Number(id)])) as string
    } else {
      return badRequest('A block identifier must be a height or a 64-character hash.')
    }

    const block = await rpc('getblock', [hash, 2])
    return ok(block, 30)
  } catch (err) {
    return failure(err)
  }
}

export const config: Config = { path: '/api/block' }
