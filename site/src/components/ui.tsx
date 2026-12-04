import { useState, type ReactNode } from 'react'
import type { ApiResult } from '../api'

export function CodeBlock({
  title,
  code,
  language,
}: {
  title?: string
  code: string
  language?: string
}) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable; the text is selectable anyway */
    }
  }

  return (
    <div className="code">
      {(title || language) && (
        <div className="code-head">
          <span className="code-title">{title ?? language}</span>
          <button className="copy-btn" onClick={copy} type="button">
            {copied ? 'copied' : 'copy'}
          </button>
        </div>
      )}
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}

export function Notice({
  title,
  children,
}: {
  title?: string
  children: ReactNode
}) {
  return (
    <div className="notice">
      <svg className="notice-icon" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.5" r="1.2" fill="currentColor" />
      </svg>
      <div>
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  )
}

export function Stat({
  label,
  value,
  sub,
  gold,
  loading,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  gold?: boolean
  loading?: boolean
}) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      {loading ? (
        <div className="skeleton" style={{ height: '1.32rem', marginTop: '0.45rem', width: '70%' }} />
      ) : (
        <div className={`stat-value${gold ? ' gold' : ''}`}>{value}</div>
      )}
      {sub && !loading && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export function SpecList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="kv">
      {items.map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Renders the non-success states of an API call. The pre-launch
 * `unconfigured` state gets its own copy because it is expected, not broken.
 */
export function ApiFallback({ result }: { result: Exclude<ApiResult<unknown>, { ok: true }> }) {
  if (result.status === 'unconfigured') {
    return (
      <div className="empty">
        <div className="badge gold" style={{ marginBottom: '0.9rem' }}>
          <span className="dot" /> Network not live
        </div>
        <p style={{ maxWidth: '46ch', margin: '0 auto' }}>
          The explorer is connected to nothing yet. Anoncoin has no public node to index &mdash;
          genesis has not been mined and no seed nodes are running. This panel fills in the moment a
          node comes online.
        </p>
      </div>
    )
  }

  if (result.status === 'unreachable') {
    return (
      <div className="empty">
        <div className="badge rose" style={{ marginBottom: '0.9rem' }}>
          <span className="dot" /> Node unreachable
        </div>
        <p style={{ maxWidth: '46ch', margin: '0 auto' }}>{result.message}</p>
      </div>
    )
  }

  return (
    <div className="empty">
      <p style={{ margin: 0 }}>{result.message}</p>
    </div>
  )
}
