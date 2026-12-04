import { useCallback, useEffect, useRef, useState } from 'react'

export type ApiFailure = {
  ok: false
  status: 'unconfigured' | 'unreachable' | 'rpc_error' | 'bad_request'
  message: string
  code?: number
}

export type ApiResult<T> = { ok: true; data: T } | ApiFailure

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { signal, headers: { accept: 'application/json' } })
    const body = (await res.json()) as ApiResult<T>
    if (typeof body?.ok !== 'boolean') {
      return { ok: false, status: 'unreachable', message: 'The explorer API returned an unexpected response.' }
    }
    return body
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    return {
      ok: false,
      status: 'unreachable',
      message: 'The explorer API could not be reached from this browser.',
    }
  }
}

export type ApiState<T> = {
  result: ApiResult<T> | null
  loading: boolean
  refresh: () => void
}

/** Fetches `path`, optionally re-polling while the tab is visible. */
export function useApi<T>(path: string | null, pollMs?: number): ApiState<T> {
  const [result, setResult] = useState<ApiResult<T> | null>(null)
  const [loading, setLoading] = useState(path !== null)
  const [nonce, setNonce] = useState(0)
  const controller = useRef<AbortController | null>(null)

  const refresh = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    if (path === null) {
      setResult(null)
      setLoading(false)
      return
    }

    controller.current?.abort()
    const ac = new AbortController()
    controller.current = ac
    let cancelled = false

    setLoading(true)
    apiGet<T>(path, ac.signal)
      .then((r) => {
        if (!cancelled) {
          setResult(r)
          setLoading(false)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
      ac.abort()
    }
  }, [path, nonce])

  useEffect(() => {
    if (!pollMs || path === null) return
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, pollMs)
    return () => clearInterval(id)
  }, [pollMs, path, refresh])

  return { result, loading, refresh }
}
