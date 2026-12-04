import { Link } from 'react-router-dom'
import { useApi } from '../api'
import type { BlocksResponse, ChainStatus, MempoolResponse } from '../types'
import { bytes, num, solps, timeAgo, truncate } from '../format'
import { ApiFallback, Notice, Stat } from '../components/ui'
import { SearchBar } from '../components/SearchBar'
import { COIN, CONSENSUS, NETWORKS } from '../chain'

export function Explorer() {
  const status = useApi<ChainStatus>('/api/status', 20_000)
  const blocks = useApi<BlocksResponse>('/api/blocks?limit=15', 20_000)
  const mempool = useApi<MempoolResponse>('/api/mempool', 20_000)

  const s = status.result?.ok ? status.result.data : null

  return (
    <div className="wrap">
      <div className="eyebrow">Block explorer</div>
      <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>{COIN.name} chain</h1>
      <p className="lede" style={{ marginTop: '0.7rem' }}>
        A direct view straight from an {COIN.name} node. Transparent activity is shown in full;
        shielded activity is, by design, not here to show.
      </p>

      <div style={{ marginTop: '1.8rem' }}>
        <SearchBar />
      </div>

      {/* ---- network summary ---- */}
      <section className="section" style={{ marginTop: '2.5rem' }}>
        {status.result && !status.result.ok ? (
          <div className="panel">
            <ApiFallback result={status.result} />
          </div>
        ) : (
          <div className="grid grid-4">
            <Stat label="Chain" value={s?.chain ?? '—'} gold loading={!s} />
            <Stat
              label="Block height"
              value={s ? num(s.height) : '—'}
              sub={s && s.headers > s.height ? `syncing to ${num(s.headers)}` : undefined}
              loading={!s}
            />
            <Stat
              label="Network rate"
              value={s?.networkSolps != null ? solps(s.networkSolps) : '—'}
              sub={CONSENSUS.algorithm}
              loading={!s}
            />
            <Stat
              label="Difficulty"
              value={s ? s.difficulty.toFixed(4) : '—'}
              loading={!s}
            />
            <Stat
              label="Connections"
              value={s?.connections != null ? num(s.connections) : '—'}
              sub={`port ${NETWORKS.mainnet.p2pPort}`}
              loading={!s}
            />
            <Stat
              label="Mempool"
              value={mempool.result?.ok ? num(mempool.result.data.count) : '—'}
              sub="unconfirmed transactions"
              loading={!mempool.result}
            />
            <Stat
              label="Chain size"
              value={s?.sizeOnDisk != null ? bytes(s.sizeOnDisk) : '—'}
              loading={!s}
            />
            <Stat
              label="Node"
              value={s?.nodeVersion ?? '—'}
              sub={s?.protocolVersion ? `protocol ${s.protocolVersion}` : undefined}
              loading={!s}
            />
          </div>
        )}
      </section>

      {/* ---- shielded pools ---- */}
      {s && s.valuePools.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Shielded pools</h2>
            <p>
              Pool totals are public even though individual shielded transactions are not. These
              are the aggregate balances held in each pool.
            </p>
          </div>
          <div className="grid grid-4">
            {s.valuePools.map((pool) => (
              <Stat
                key={pool.id}
                label={pool.id}
                value={
                  pool.chainValue != null ? `${num(pool.chainValue, 2)} ${COIN.ticker}` : 'unmonitored'
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* ---- latest blocks ---- */}
      <section className="section">
        <div className="panel">
          <div className="panel-head">
            <h3>Latest blocks</h3>
            {blocks.result?.ok && (
              <span className="badge">tip {num(blocks.result.data.tipHeight)}</span>
            )}
          </div>

          {!blocks.result ? (
            <div className="panel-body stack-sm">
              {Array.from({ length: 6 }).map((_, i) => (
                <div className="skeleton" key={i} />
              ))}
            </div>
          ) : !blocks.result.ok ? (
            <ApiFallback result={blocks.result} />
          ) : blocks.result.data.blocks.length === 0 ? (
            <div className="empty">No blocks yet.</div>
          ) : (
            <div className="table-scroll">
              <table className="data">
                <thead>
                  <tr>
                    <th>Height</th>
                    <th>Hash</th>
                    <th>Age</th>
                    <th style={{ textAlign: 'right' }}>Txs</th>
                    <th style={{ textAlign: 'right' }}>Size</th>
                    <th style={{ textAlign: 'right' }}>Difficulty</th>
                  </tr>
                </thead>
                <tbody>
                  {blocks.result.data.blocks.map((b) => (
                    <tr key={b.hash}>
                      <td className="mono">
                        <Link to={`/explorer/block/${b.height}`}>{num(b.height)}</Link>
                      </td>
                      <td className="mono">
                        <Link to={`/explorer/block/${b.hash}`}>{truncate(b.hash, 12, 10)}</Link>
                      </td>
                      <td>{timeAgo(b.time)}</td>
                      <td className="num">{b.txCount}</td>
                      <td className="num">{bytes(b.size)}</td>
                      <td className="num">{b.difficulty.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* ---- mempool ---- */}
      {mempool.result?.ok && mempool.result.data.txs.length > 0 && (
        <section className="section">
          <div className="panel">
            <div className="panel-head">
              <h3>Mempool</h3>
              <span className="badge">{num(mempool.result.data.count)} waiting</span>
            </div>
            <div className="table-scroll">
              <table className="data">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Seen</th>
                    <th style={{ textAlign: 'right' }}>Size</th>
                    <th style={{ textAlign: 'right' }}>Fee</th>
                  </tr>
                </thead>
                <tbody>
                  {mempool.result.data.txs.map((tx) => (
                    <tr key={tx.txid}>
                      <td className="mono">
                        <Link to={`/explorer/tx/${tx.txid}`}>{truncate(tx.txid, 14, 10)}</Link>
                      </td>
                      <td>{timeAgo(tx.time)}</td>
                      <td className="num">{bytes(tx.size)}</td>
                      <td className="num">{tx.fee.toFixed(8)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <Notice title="What an explorer cannot show you">
          <p>
            Transactions inside the Sapling and Orchard pools reveal no sender, no receiver, and no
            amount &mdash; only a proof that the transaction was valid. A shielded address lookup
            returns nothing here because there is nothing public to return. That is the point.
          </p>
        </Notice>
      </section>
    </div>
  )
}
