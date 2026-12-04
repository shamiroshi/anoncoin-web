import type { Config } from '@netlify/functions'
import { badRequest, failure, ok, rpc } from '../lib/node.js'

const TXID = /^[0-9a-f]{64}$/i

export default async (req: Request) => {
  const id = new URL(req.url).searchParams.get('id')?.trim()
  if (!id || !TXID.test(id)) return badRequest('Pass a 64-character txid as ?id=')

  try {
    const tx = await rpc('getrawtransaction', [id.toLowerCase(), 1])
    return ok(tx, 60)
  } catch (err) {
    return failure(err)
  }
}

export const config: Config = { path: '/api/tx' }
