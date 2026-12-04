import { Link, useParams } from 'react-router-dom'
import { useApi } from '../api'
import type { Transaction } from '../types'
import { bytes, fullTime, num, truncate } from '../format'
import { ApiFallback, Notice, SpecList } from '../components/ui'
import { COIN } from '../chain'

export function TxPage() {
  const { id } = useParams<{ id: string }>()
  const { result } = useApi<Transaction>(id ? `/api/tx?id=${encodeURIComponent(id)}` : null)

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

  const tx = result.data
  const isCoinbase = tx.vin?.some((v) => v.coinbase !== undefined)
  const shieldedSpends = tx.vShieldedSpend?.length ?? 0
  const shieldedOutputs = tx.vShieldedOutput?.length ?? 0
  const orchardActions = tx.orchard?.actions?.length ?? 0
  const joinSplits = tx.vjoinsplit?.length ?? 0
  const anyShielded = shieldedSpends + shieldedOutputs + orchardActions + joinSplits > 0
  const transparentOut = (tx.vout ?? []).reduce((sum, o) => sum + (o.value ?? 0), 0)

  return (
    <div className="wrap">
      <Link to="/explorer" className="badge" style={{ marginBottom: '1.2rem' }}>
        &larr; Explorer
      </Link>

      <div className="eyebrow">Transaction</div>
      <h1 className="hash" style={{ fontSize: 'clamp(1rem, 2.6vw, 1.5rem)', fontWeight: 600 }}>
        {tx.txid}
      </h1>

      <div className="row" style={{ marginTop: '1rem' }}>
        {isCoinbase && <span className="badge gold">coinbase</span>}
        {anyShielded && <span className="badge">shielded components</span>}
        {tx.confirmations != null && (
          <span className="badge">{num(tx.confirmations)} confirmations</span>
        )}
        {tx.blockhash && (
          <Link className="btn btn-ghost btn-sm" to={`/explorer/block/${tx.blockhash}`}>
            View block
          </Link>
        )}
      </div>

      <section className="section" style={{ marginTop: '2.2rem' }}>
        <div className="panel">
          <div className="panel-head">
            <h3>Summary</h3>
          </div>
          <div className="panel-body">
            <SpecList
              items={[
                ['Version', String(tx.version)],
                ...(tx.size != null ? ([['Size', bytes(tx.size)]] as [string, string][]) : []),
                ...(tx.blocktime
                  ? ([['Block time', fullTime(tx.blocktime)]] as [string, string][])
                  : []),
                ...(tx.height != null ? ([['Block height', num(tx.height)]] as [string, string][]) : []),
                ['Lock time', String(tx.locktime)],
                ...(tx.expiryheight != null
                  ? ([['Expiry height', num(tx.expiryheight)]] as [string, string][])
                  : []),
                ['Transparent inputs', String(tx.vin?.length ?? 0)],
                ['Transparent outputs', String(tx.vout?.length ?? 0)],
                ['Sapling spends', String(shieldedSpends)],
                ['Sapling outputs', String(shieldedOutputs)],
                ['Orchard actions', String(orchardActions)],
                ...(joinSplits ? ([['Sprout joinsplits', String(joinSplits)]] as [string, string][]) : []),
              ]}
            />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="grid grid-2">
          <div className="panel">
            <div className="panel-head">
              <h3>Inputs</h3>
              <span className="badge">{tx.vin?.length ?? 0}</span>
            </div>
            {!tx.vin?.length ? (
              <div className="empty">No transparent inputs.</div>
            ) : (
              <div className="panel-body stack-sm">
                {tx.vin.map((vin, i) => (
                  <div key={i} className="mono" style={{ fontSize: '0.84rem' }}>
                    {vin.coinbase ? (
                      <span>
                        <span className="badge gold" style={{ marginRight: '0.5rem' }}>
                          newly mined
                        </span>
                        {truncate(vin.coinbase, 24, 8)}
                      </span>
                    ) : (
                      <Link to={`/explorer/tx/${vin.txid}`}>
                        {truncate(vin.txid ?? '', 18, 10)}:{vin.vout}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Outputs</h3>
              <span className="badge">
                {transparentOut.toFixed(8)} {COIN.ticker}
              </span>
            </div>
            {!tx.vout?.length ? (
              <div className="empty">No transparent outputs.</div>
            ) : (
              <div className="panel-body stack-sm">
                {tx.vout.map((vout) => (
                  <div key={vout.n} style={{ fontSize: '0.84rem' }}>
                    <div className="mono" style={{ color: 'var(--gold)' }}>
                      {vout.value.toFixed(8)} {COIN.ticker}
                    </div>
                    <div className="mono muted" style={{ overflowWrap: 'anywhere' }}>
                      {vout.scriptPubKey?.addresses?.length ? (
                        vout.scriptPubKey.addresses.map((a) => (
                          <Link key={a} to={`/explorer/address/${a}`} style={{ marginRight: '0.5rem' }}>
                            {a}
                          </Link>
                        ))
                      ) : (
                        <span>{vout.scriptPubKey?.type ?? 'non-standard'}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {anyShielded && (
        <section className="section">
          <Notice title="Shielded components are not decodable">
            <p>
              This transaction carries {shieldedSpends + shieldedOutputs + orchardActions + joinSplits}{' '}
              shielded component{shieldedSpends + shieldedOutputs + orchardActions + joinSplits === 1 ? '' : 's'}.
              Their values and addresses are encrypted; the chain only proves they are valid. Only
              a holder of the relevant viewing key can see what moved.
            </p>
          </Notice>
        </section>
      )}
    </div>
  )
}
