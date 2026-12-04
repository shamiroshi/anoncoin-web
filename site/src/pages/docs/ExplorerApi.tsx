import { Link } from 'react-router-dom'
import { COIN } from '../../chain'
import { CodeBlock, Notice } from '../../components/ui'

const EXAMPLE = `curl -s https://anoncoin.netlify.app/api/status | jq`

const ENVELOPE = `// success
{ "ok": true, "data": { ... } }

// failure -- also HTTP 200, so check "ok" rather than the status code
{ "ok": false, "status": "unreachable", "message": "..." }`

const POLL = `const res = await fetch('/api/blocks?limit=20')
const body = await res.json()
if (!body.ok) {
  // "unconfigured" means no node is attached yet; "unreachable" means it is down
  console.warn(body.status, body.message)
} else {
  for (const block of body.data.blocks) console.log(block.height, block.hash)
}`

const ENDPOINTS: {
  path: string
  params: string
  returns: string
  cache: string
}[] = [
  {
    path: '/api/status',
    params: '—',
    returns:
      'Chain height, tip hash, difficulty, network solutions/sec, peer count, node version, value pools, upgrade activation state.',
    cache: '10s',
  },
  {
    path: '/api/blocks',
    params: 'limit (1–50, default 12), before (height)',
    returns:
      'A page of recent blocks, newest first: height, hash, time, size, difficulty, transaction count. Page backwards with before.',
    cache: '10s',
  },
  {
    path: '/api/block',
    params: 'id (height or 64-char hash)',
    returns: 'One block with its transactions expanded — the node’s getblock at verbosity 2.',
    cache: '30s',
  },
  {
    path: '/api/tx',
    params: 'id (64-char txid)',
    returns: 'One transaction, decoded — the node’s getrawtransaction at verbosity 1.',
    cache: '60s',
  },
  {
    path: '/api/address',
    params: 'id (transparent address)',
    returns:
      'Balance, total received, and up to 200 recent txids. Transparent only; shielded balances do not exist on the public chain.',
    cache: '20s',
  },
  {
    path: '/api/mempool',
    params: '—',
    returns: 'Transactions waiting to be mined.',
    cache: '5s',
  },
  {
    path: '/api/search',
    params: 'q (free text)',
    returns:
      'Resolves a height, hash, txid or address to { kind, target } so a UI knows where to navigate.',
    cache: 'none',
  },
]

export function DocsExplorerApi() {
  return (
    <article className="prose">
      <div className="eyebrow">Reference</div>
      <h1>Explorer API</h1>
      <p className="lede">
        The read-only HTTP API behind this site&rsquo;s block explorer. It is public, needs no key,
        and returns JSON. Use it instead of exposing a node&rsquo;s RPC port.
      </p>

      <h2>Why it exists</h2>
      <p>
        The node&rsquo;s own RPC interface cannot safely be made public: one credential grants both
        the read-only calls and the wallet. This API sits in front of a node, exposes only the
        read-only half, and keeps the credentials server-side.
      </p>
      <CodeBlock title="bash" code={EXAMPLE} />

      <h2>The response envelope</h2>
      <p>Every endpoint returns the same shape:</p>
      <CodeBlock title="json" code={ENVELOPE} />
      <Notice title="Check ok, not the HTTP status">
        <p>
          Failures come back as HTTP 200 with <code>ok: false</code>. This is deliberate: &ldquo;no
          node is attached yet&rdquo; and &ldquo;the node is down&rdquo; are states a client should
          render, not transport errors it should retry blindly. The <code>status</code> field says
          which: <code>unconfigured</code> (no node configured), <code>unreachable</code> (node
          down or refusing), <code>rpc_error</code> (the node rejected the call), or{' '}
          <code>bad_request</code> (your parameters, and the only one that is a real HTTP 400).
        </p>
      </Notice>

      <h2>Endpoints</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Path</th>
              <th>Query</th>
              <th>Returns</th>
              <th>Cache</th>
            </tr>
          </thead>
          <tbody>
            {ENDPOINTS.map((e) => (
              <tr key={e.path}>
                <td className="mono" style={{ color: 'var(--text)' }}>
                  {e.path}
                </td>
                <td className="mono" style={{ whiteSpace: 'normal' }}>
                  {e.params}
                </td>
                <td style={{ whiteSpace: 'normal', minWidth: '20rem' }}>{e.returns}</td>
                <td className="mono">{e.cache}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Using it</h2>
      <CodeBlock title="javascript" code={POLL} />
      <p>
        Responses are cached at the edge for the durations above, and every endpoint sends{' '}
        <code>access-control-allow-origin: *</code>, so browser code can call it directly. Polling
        more often than the cache window gets you the cached copy, not fresher data.
      </p>

      <h2>What it cannot tell you</h2>
      <ul>
        <li>
          <strong>Anything shielded.</strong> Shielded balances, amounts and recipients are not in
          the public chain data. No explorer can show them, including this one.
        </li>
        <li>
          <strong>Address history, unless the node allows it.</strong>{' '}
          <code>/api/address</code> depends on the node running with{' '}
          <code>-insightexplorer</code>. If it is not, the endpoint returns{' '}
          <code>unsupported: true</code> rather than failing.
        </li>
        <li>
          <strong>Historical price or market data.</strong> {COIN.name} has no market.
        </li>
      </ul>

      <h2>Running your own</h2>
      <p>
        The explorer is a static site plus a handful of serverless functions that hold the RPC
        credentials. To point one at your own node, set <code>ANON_RPC_URL</code>,{' '}
        <code>ANON_RPC_USER</code> and <code>ANON_RPC_PASSWORD</code> in the deployment
        environment. The node needs <code>txindex=1</code> for transaction lookups, and{' '}
        <code>-experimentalfeatures -insightexplorer</code> for address lookups.
      </p>

      <h2>Next</h2>
      <p>
        <Link to="/docs/rpc">Node RPC</Link> documents the full interface this wraps, and the{' '}
        <Link to="/explorer">explorer</Link> is this API in use.
      </p>
    </article>
  )
}
