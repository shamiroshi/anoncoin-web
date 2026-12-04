import { Link, useParams } from 'react-router-dom'
import { useApi } from '../api'
import type { AddressDetail } from '../types'
import { num, truncate } from '../format'
import { ApiFallback, Notice, Stat } from '../components/ui'
import { COIN } from '../chain'

const ZAT = 100_000_000

export function AddressPage() {
  const { id } = useParams<{ id: string }>()
  const { result } = useApi<AddressDetail>(id ? `/api/address?id=${encodeURIComponent(id)}` : null)

  return (
    <div className="wrap">
      <Link to="/explorer" className="badge" style={{ marginBottom: '1.2rem' }}>
        &larr; Explorer
      </Link>

      <div className="eyebrow">Transparent address</div>
      <h1 className="hash" style={{ fontSize: 'clamp(1rem, 2.6vw, 1.5rem)', fontWeight: 600 }}>
        {id}
      </h1>

      <section className="section" style={{ marginTop: '2rem' }}>
        {!result ? (
          <div className="panel panel-body stack-sm">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="skeleton" key={i} />
            ))}
          </div>
        ) : !result.ok ? (
          <div className="panel">
            <ApiFallback result={result} />
          </div>
        ) : result.data.unsupported ? (
          <Notice title="Address indexing is not enabled on this node">
            <p>
              Balance lookups need the node to run with{' '}
              <code>-experimentalfeatures -insightexplorer</code>, which builds an address index.
              The node backing this explorer does not have it enabled, so transparent balances
              cannot be served. Block and transaction lookups still work.
            </p>
          </Notice>
        ) : (
          <>
            <div className="grid grid-3">
              <Stat
                label="Balance"
                value={`${((result.data.balance ?? 0) / ZAT).toFixed(8)} ${COIN.ticker}`}
                gold
              />
              <Stat
                label="Total received"
                value={`${((result.data.received ?? 0) / ZAT).toFixed(8)} ${COIN.ticker}`}
              />
              <Stat label="Transactions" value={num(result.data.txids?.length ?? 0)} />
            </div>

            <div className="panel" style={{ marginTop: '1.5rem' }}>
              <div className="panel-head">
                <h3>Transactions</h3>
              </div>
              {!result.data.txids?.length ? (
                <div className="empty">No transparent activity for this address.</div>
              ) : (
                <div className="table-scroll">
                  <table className="data">
                    <thead>
                      <tr>
                        <th>Txid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.data.txids.map((txid) => (
                        <tr key={txid}>
                          <td className="mono">
                            <Link to={`/explorer/tx/${txid}`}>{truncate(txid, 20, 12)}</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <section className="section">
        <Notice title="Transparent addresses are public">
          <p>
            Everything on this page is visible to anyone, forever. If you want privacy, move funds
            into a shielded address (<code>as1&hellip;</code>) and transact from there &mdash; those
            balances and transfers are not published anywhere, including here.
          </p>
        </Notice>
      </section>
    </div>
  )
}
