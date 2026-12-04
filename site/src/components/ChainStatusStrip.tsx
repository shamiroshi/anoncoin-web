import { Link } from 'react-router-dom'
import { useApi } from '../api'
import type { ChainStatus } from '../types'
import { num, solps, timeAgo } from '../format'
import { COIN } from '../chain'

/** Compact live-network banner used on the home page. */
export function ChainStatusStrip() {
  const { result, loading } = useApi<ChainStatus>('/api/status', 20_000)

  if (loading && !result) {
    return (
      <div className="panel" style={{ padding: '1.1rem 1.25rem' }}>
        <div className="skeleton" style={{ width: '42%' }} />
      </div>
    )
  }

  if (!result?.ok) {
    return (
      <div className="panel">
        <div
          className="panel-body"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}
        >
          <span className="badge gold">
            <span className="dot live" /> Network offline
          </span>
          <span style={{ color: 'var(--text-dim)', fontSize: '0.92rem', flex: 1, minWidth: '16rem' }}>
            No public {COIN.name} node is live yet, so the explorer has nothing to index. Chain
            statistics appear here automatically once one is.
          </span>
          <Link className="btn btn-ghost btn-sm" to="/explorer">
            Explorer
          </Link>
        </div>
      </div>
    )
  }

  const s = result.data
  return (
    <div className="panel">
      <div
        className="panel-body"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '1.6rem', alignItems: 'center' }}
      >
        <span className="badge mint">
          <span className="dot live" /> {s.chain} live
        </span>
        <StripItem label="Height" value={num(s.height)} />
        <StripItem label="Difficulty" value={s.difficulty.toFixed(4)} />
        {s.networkSolps !== null && <StripItem label="Network rate" value={solps(s.networkSolps)} />}
        {s.tipTime !== null && <StripItem label="Last block" value={timeAgo(s.tipTime)} />}
        <Link className="btn btn-ghost btn-sm" to="/explorer" style={{ marginLeft: 'auto' }}>
          Explorer
        </Link>
      </div>
    </div>
  )
}

function StripItem({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="stat-label" style={{ display: 'block' }}>
        {label}
      </span>
      <span className="mono" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
        {value}
      </span>
    </span>
  )
}
