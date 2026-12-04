import type { Config } from '@netlify/functions'
import { failure, ok, rpc } from '../lib/node.js'

type RawBlock = {
  hash: string
  height: number
  time: number
  size: number
  difficulty: number
  tx: string[]
  anchor?: string
}

const MAX_LIMIT = 50

export default async (req: Request) => {
  const url = new URL(req.url)
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 12), 1), MAX_LIMIT)
  const beforeParam = url.searchParams.get('before')

  try {
    const tipHeight = (await rpc('getblockcount')) as number
    const start = beforeParam === null ? tipHeight : Math.min(Number(beforeParam) - 1, tipHeight)
    if (!Number.isFinite(start) || start < 0) return ok({ tipHeight, blocks: [] }, 10)

    const heights: number[] = []
    for (let h = start; h > start - limit && h >= 0; h--) heights.push(h)

    const blocks = await Promise.all(
      heights.map(async (height) => {
        const hash = (await rpc('getblockhash', [height])) as string
        const block = (await rpc('getblock', [hash, 1])) as RawBlock
        return {
          height: block.height,
          hash: block.hash,
          time: block.time,
          size: block.size,
          difficulty: block.difficulty,
          txCount: block.tx.length,
        }
      }),
    )

    return ok({ tipHeight, blocks }, 10)
  } catch (err) {
    return failure(err)
  }
}

export const config: Config = { path: '/api/blocks' }
