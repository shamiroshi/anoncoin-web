import { Link, useParams } from 'react-router-dom'
import { useApi } from '../api'
import type { BlockDetail, Transaction } from '../types'
import { bytes, fullTime, num, timeAgo, truncate } from '../format'
import { ApiFallback, SpecList } from '../components/ui'
import { COIN } from '../chain'

export function BlockPage() {
  const { id } = useParams<{ id: string }>()
  const { result } = useApi<BlockDetail>(id ? `/api/block?id=${encodeURIComponent(id)}` : null)

  if (!result) {
    return (
      <div className="wrap">
        <div className="panel panel-body stack-sm">
          {Array.from({ length: 8 }).map((_, i) => (
            <div className="skeleton" key={i} />
          ))}
        </div>
      </div>
    )
  }

  if (!result.ok) {
    return (
      <div className="wrap">
        <Link to="/explorer" className="badge" style={{ marginBottom: '1.2rem' }}>
          &larr; Explorer
        </Link>
        <div className="panel">
          <ApiFallback result={result} />
        </div>
      </div>
    )
  }

  const b = result.data
  const txs = b.tx.filter((t): t is Transaction => typeof t === 'object')

  return (
    <div className="wrap">
      <Link to="/explorer" className="badge" style={{ marginBottom: '1.2rem' }}>
        &larr; Explorer
      </Link>

      <div className="eyebrow">Block</div>
      <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.3rem)', fontFamily: 'var(--mono)' }}>
        {num(b.height)}
      </h1>
      <p className="hash muted" style={{ marginTop: '0.4rem' }}>
        {b.hash}
      </p>

      <div className="row" style={{ marginTop: '1rem' }}>
        {b.previousblockhash && (
          <Link className="btn btn-ghost btn-sm" to={`/explorer/block/${b.previousblockhash}`}>
            &larr; Previous
          </Link>
        )}
        {b.nextblockhash && (
          <Link className="btn btn-ghost btn-sm" to={`/explorer/block/${b.nextblockhash}`}>
            Next &rarr;
          </Link>
        )}
        <span className="badge">{num(b.confirmations)} confirmations</span>
      </div>

      <section className="section" style={{ marginTop: '2.2rem' }}>
        <div className="panel">
          <div className="panel-head">
            <h3>Header</h3>
            <span className="badge">{timeAgo(b.time)}</span>
          </div>
          <div className="panel-body">
            <SpecList
              items={[
                ['Timestamp', fullTime(b.time)],
                ['Transactions', num(b.tx.length)],
                ['Size', bytes(b.size)],
                ['Difficulty', b.difficulty.toFixed(6)],
                ['Bits', b.bits],
                ['Nonce', b.nonce],
                ['Merkle root', b.merkleroot],
                ...(b.finalsaplingroot ? ([['Final Sapling root', b.finalsaplingroot]] as [string, string][]) : []),
                ['Chain work', b.chainwork],
                ['Version', String(b.version)],
                ...(b.solution
                  ? ([['Equihash solution', `${b.solution.length / 2} bytes`]] as [string, string][])
                  : []),
              ]}
            />
          </div>
        </div>
      </section>

      {b.valuePools && b.valuePools.length > 0 && (
        <section className="section">
          <div className="panel">
            <div className="panel-head">
              <h3>Shielded pool movement</h3>
            </div>
            <div className="table-scroll">
              <table className="data">
                <thead>
                  <tr>
                    <th>Pool</th>
                    <th style={{ textAlign: 'right' }}>Change in this block</th>
                    <th style={{ textAlign: 'right' }}>Chain total</th>
                  </tr>
                </thead>
                <tbody>
                  {b.valuePools.map((p) => (
                    <tr key={p.id}>
                      <td className="mono">{p.id}</td>
                      <td className="num">
                        {p.valueDelta != null ? `${p.valueDelta > 0 ? '+' : ''}${p.valueDelta}` : '—'}
                      </td>
                      <td className="num">{p.chainValue != null ? num(p.chainValue, 8) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="panel">
          <div className="panel-head">
            <h3>Transactions</h3>
            <span className="badge">{num(b.tx.length)}</span>
          </div>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>Txid</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Transparent out</th>
                  <th style={{ textAlign: 'right' }}>Shielded parts</th>
                </tr>
              </thead>
              <tbody>
                {txs.map((tx, i) => {
                  const isCoinbase = tx.vin?.some((v) => v.coinbase !== undefined)
                  const transparentOut = (tx.vout ?? []).reduce((sum, o) => sum + (o.value ?? 0), 0)
                  const shieldedParts =
                    (tx.vShieldedSpend?.length ?? 0) +
                    (tx.vShieldedOutput?.length ?? 0) +
                    (tx.orchard?.actions?.length ?? 0) +
                    (tx.vjoinsplit?.length ?? 0)
                  return (
                    <tr key={tx.txid ?? i}>
                      <td className="mono">
                        <Link to={`/explorer/tx/${tx.txid}`}>{truncate(tx.txid, 14, 10)}</Link>
                      </td>
                      <td>
                        {isCoinbase ? (
                          <span className="badge gold">coinbase</span>
                        ) : shieldedParts > 0 ? (
                          <span className="badge">shielded</span>
                        ) : (
                          <span className="badge">transparent</span>
                        )}
                      </td>
                      <td className="num">
                        {transparentOut.toFixed(8)} {COIN.ticker}
                      </td>
                      <td className="num">{shieldedParts || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
