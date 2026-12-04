/**
 * Thin JSON-RPC client for an anoncoind node, plus the response envelope every
 * /api/* function returns.
 *
 * Credentials never reach the browser: the node URL and the RPC password live
 * only in Netlify environment variables and are read here, server-side.
 */

export type ApiFailure =
  | { ok: false; status: 'unconfigured'; message: string }
  | { ok: false; status: 'unreachable'; message: string }
  | { ok: false; status: 'rpc_error'; message: string; code?: number }
  | { ok: false; status: 'bad_request'; message: string }

export type ApiResult<T> = { ok: true; data: T } | ApiFailure

const DEFAULT_TIMEOUT_MS = 8000

class RpcError extends Error {
  constructor(
    message: string,
    readonly kind: 'unconfigured' | 'unreachable' | 'rpc_error',
    readonly code?: number,
  ) {
    super(message)
  }
}

function endpoint() {
  const url = process.env.ANON_RPC_URL?.trim()
  if (!url) {
    throw new RpcError(
      'No anoncoind RPC endpoint is configured for this deployment.',
      'unconfigured',
    )
  }
  return url
}

function authHeader(): Record<string, string> {
  const user = process.env.ANON_RPC_USER
  const pass = process.env.ANON_RPC_PASSWORD
  if (!user || !pass) return {}
  return { authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` }
}

/** Single JSON-RPC call against the node. */
export async function rpc<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
  const url = endpoint()
  const timeout = Number(process.env.ANON_RPC_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS)

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeader() },
      body: JSON.stringify({ jsonrpc: '1.0', id: 'anon-explorer', method, params }),
      signal: AbortSignal.timeout(timeout),
    })
  } catch (err) {
    throw new RpcError(
      `Could not reach the anoncoind node (${(err as Error).name}).`,
      'unreachable',
    )
  }

  if (res.status === 401 || res.status === 403) {
    throw new RpcError('The node rejected the explorer RPC credentials.', 'unreachable')
  }

  let body: { result?: T; error?: { code: number; message: string } }
  try {
    body = await res.json()
  } catch {
    throw new RpcError(`The node returned a non-JSON response (HTTP ${res.status}).`, 'unreachable')
  }

  if (body.error) {
    throw new RpcError(body.error.message, 'rpc_error', body.error.code)
  }
  return body.result as T
}

/** Fan out several calls, failing the whole batch if any one fails. */
export async function rpcAll<T extends readonly [string, unknown[]][]>(calls: T) {
  return Promise.all(calls.map(([method, params]) => rpc(method, params)))
}

const json = (payload: unknown, status: number, cache: string) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cache,
      'access-control-allow-origin': '*',
    },
  })

export function ok<T>(data: T, maxAge = 10) {
  return json({ ok: true, data } satisfies ApiResult<T>, 200, `public, max-age=${maxAge}`)
}

export function badRequest(message: string) {
  return json({ ok: false, status: 'bad_request', message } satisfies ApiFailure, 400, 'no-store')
}

/**
 * Turn a thrown error into the envelope. `unconfigured` is a 200 because it is
 * the expected pre-launch state, not a server fault -- the explorer renders it
 * as "network not live yet" rather than as an error.
 */
export function failure(err: unknown) {
  if (err instanceof RpcError) {
    if (err.kind === 'unconfigured') {
      return json(
        { ok: false, status: 'unconfigured', message: err.message } satisfies ApiFailure,
        200,
        'public, max-age=60',
      )
    }
    if (err.kind === 'rpc_error') {
      return json(
        {
          ok: false,
          status: 'rpc_error',
          message: err.message,
          code: err.code,
        } satisfies ApiFailure,
        200,
        'no-store',
      )
    }
    return json(
      { ok: false, status: 'unreachable', message: err.message } satisfies ApiFailure,
      200,
      'no-store',
    )
  }
  return json(
    {
      ok: false,
      status: 'unreachable',
      message: (err as Error)?.message ?? 'Unknown error',
    } satisfies ApiFailure,
    200,
    'no-store',
  )
}
