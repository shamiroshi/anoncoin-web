import { Link } from 'react-router-dom'
import { COIN, NETWORKS } from '../../chain'
import { CodeBlock, Notice } from '../../components/ui'

const CURL = `curl -s --user anon:YOUR-RPC-PASSWORD \\
  --data-binary '{"jsonrpc":"1.0","id":"x","method":"getblockchaininfo","params":[]}' \\
  -H 'content-type: application/json' \\
  http://127.0.0.1:${NETWORKS.mainnet.rpcPort}/`

const HELP = `./src/zcash-cli help                  # every command, grouped
./src/zcash-cli help z_sendmany       # one command in detail`

const GROUPS: { title: string; note: string; calls: [string, string][] }[] = [
  {
    title: 'Chain and blocks',
    note: 'Reading the chain. These are safe to expose to anything you trust to read.',
    calls: [
      ['getblockchaininfo', 'Height, best block hash, difficulty, upgrade activation state.'],
      ['getblockcount', 'Height of the best chain. The cheapest liveness check there is.'],
      ['getbestblockhash', 'Hash of the tip.'],
      ['getblock "hash|height" ( verbosity )', 'A block. Verbosity 0 is raw hex, 1 adds txids, 2 expands transactions.'],
      ['getblockhash height', 'The hash at a given height.'],
      ['getblockheader "hash"', 'Just the header, without the transactions.'],
      ['getchaintips', 'Every chain tip the node knows, including orphaned branches.'],
      ['getdifficulty', 'Current difficulty as a number.'],
    ],
  },
  {
    title: 'Transactions',
    note: 'Looking up and broadcasting transactions. Most of these need txindex=1 to find transactions outside your wallet.',
    calls: [
      ['getrawtransaction "txid" ( verbose )', 'A transaction by id. Needs txindex=1 for ones that are not yours.'],
      ['decoderawtransaction "hex"', 'Parse a raw transaction without broadcasting it.'],
      ['sendrawtransaction "hex"', 'Broadcast a signed transaction.'],
      ['getrawmempool ( verbose )', 'Transactions waiting to be mined.'],
      ['gettxout "txid" n', 'An unspent output, if it is still unspent.'],
    ],
  },
  {
    title: 'Wallet',
    note: 'Everything that touches keys. Never expose these to anything you do not control.',
    calls: [
      ['z_getnewaccount', 'Create an account in the wallet.'],
      ['z_getaddressforaccount account', 'Derive a unified address for an account.'],
      ['getnewaddress', 'A transparent address.'],
      ['z_getbalanceforaccount account ( minconf )', 'Balance of an account, by pool.'],
      ['z_gettotalbalance ( minconf )', 'Transparent, shielded and total across the wallet.'],
      ['z_listunifiedreceivers "address"', 'The individual receivers inside a unified address.'],
      ['z_sendmany "from" \'[{"address":..,"amount":..}]\'', 'Send. Asynchronous; returns an operation id.'],
      ['z_getoperationstatus \'["opid"]\'', 'Progress of an async operation.'],
      ['z_getoperationresult \'["opid"]\'', 'Result of a finished operation, and forgets it.'],
      ['listtransactions', 'Recent transparent wallet activity.'],
      ['backupwallet "name"', 'Write a consistent copy of wallet.dat while running.'],
      ['z_exportwallet "name"', 'Export keys as text. Treat the output like cash.'],
      ['encryptwallet "passphrase"', 'Encrypt the keys at rest. Irreversible.'],
      ['walletpassphrase "passphrase" seconds', 'Unlock an encrypted wallet for a while.'],
    ],
  },
  {
    title: 'Mining',
    note: 'Controlling the built-in miner, and the two calls pool software needs.',
    calls: [
      ['getmininginfo', 'Whether mining is on, local and network solve rates, difficulty.'],
      ['setgenerate true|false ( n )', 'Start or stop mining with n solver instances.'],
      ['getnetworksolps ( blocks height )', 'Network solutions per second, averaged.'],
      ['getblocktemplate ( options )', 'A block to work on. The pool-facing half of mining.'],
      ['submitblock "hex"', 'Submit a solved block.'],
      ['generate n', 'Regtest only: mine n blocks immediately.'],
    ],
  },
  {
    title: 'Network and control',
    note: 'Peers and process control.',
    calls: [
      ['getinfo', 'Version, height, connections. Deprecated upstream but convenient.'],
      ['getnetworkinfo', 'Protocol version, listening addresses, relay policy.'],
      ['getpeerinfo', 'Every connected peer, with heights and latency.'],
      ['addnode "ip:port" add|remove|onetry', 'Connect to a specific peer.'],
      ['getconnectioncount', 'How many peers are connected.'],
      ['stop', 'Shut down cleanly. Always prefer this to a signal.'],
    ],
  },
]

export function DocsRpc() {
  return (
    <article className="prose">
      <div className="eyebrow">Reference</div>
      <h1>Node RPC</h1>
      <p className="lede">
        The node exposes a JSON-RPC interface, and <code>zcash-cli</code> is a thin client for it.
        Anything the CLI can do, your own code can do over HTTP.
      </p>

      <h2>Calling it</h2>
      <p>
        The CLI reads the credentials from <code>zcash.conf</code>, so most of the time there is
        nothing to configure:
      </p>
      <CodeBlock title="bash" code={HELP} />
      <p>Over HTTP, it is HTTP Basic auth and a JSON body:</p>
      <CodeBlock title="bash" code={CURL} />

      <Notice title="This interface can spend your coins">
        <p>
          There is no separation between the read-only calls and the wallet calls: one credential
          grants both. Keep the RPC port bound to localhost and tunnel over SSH if you need it
          remotely. If you want something safely public, put the{' '}
          <Link to="/docs/api">explorer API</Link> in front of it instead &mdash; that is exactly
          what it is for.
        </p>
      </Notice>

      <h2>The calls you will actually use</h2>
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h3>{group.title}</h3>
          <p>{group.note}</p>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th style={{ minWidth: '21rem' }}>Call</th>
                  <th>What it does</th>
                </tr>
              </thead>
              <tbody>
                {group.calls.map(([call, what]) => (
                  <tr key={call}>
                    <td className="mono" style={{ whiteSpace: 'normal', color: 'var(--text)' }}>
                      {call}
                    </td>
                    <td style={{ whiteSpace: 'normal' }}>{what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <h2>Notes that save time</h2>
      <ul>
        <li>
          <strong>Amounts are decimal {COIN.ticker}</strong>, not {COIN.minorUnit}, and are given as
          JSON numbers or strings. Eight decimal places.
        </li>
        <li>
          <strong>Shielded sends are asynchronous.</strong> <code>z_sendmany</code> returns an
          operation id immediately because building the proof takes seconds. Poll{' '}
          <code>z_getoperationstatus</code> rather than assuming it worked.
        </li>
        <li>
          <strong><code>txindex=1</code> is not the default.</strong> Without it the node can only
          find transactions that involve your wallet or are still in the mempool. It cannot be
          turned on later without a reindex.
        </li>
        <li>
          <strong>Coinbase outputs need 100 confirmations</strong> before they are spendable, and
          shielded ones take longer to show up than transparent ones.
        </li>
      </ul>

      <h2>Next</h2>
      <p>
        <Link to="/docs/api">Explorer API</Link> covers the public read-only interface, and{' '}
        <Link to="/docs/troubleshooting">Troubleshooting</Link> covers the errors these calls
        return when something is wrong.
      </p>
    </article>
  )
}
