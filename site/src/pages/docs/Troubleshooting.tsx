import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { COIN, NETWORKS, RELEASE } from '../../chain'
import { CodeBlock } from '../../components/ui'

const LOG = `tail -f ~/.zcash/debug.log

# Narrow it to a subsystem
./src/zcashd -daemon -debug=net
./src/zcashd -daemon -debug=pow`

const PEERS = `./src/zcash-cli getpeerinfo
./src/zcash-cli getconnectioncount
./src/zcash-cli addnode "${RELEASE.seedNode}" onetry`

const REINDEX = `# Rebuild the chainstate from the blocks already on disk
./src/zcashd -reindex-chainstate -daemon

# Rebuild everything, re-validating every block. Slow.
./src/zcashd -reindex -daemon`

type Problem = {
  symptom: string
  cause: string
  fix: ReactNode
}

const PROBLEMS: Problem[] = [
  {
    symptom: 'Error: To use zcashd, you must set rpcpassword=<password> in the configuration file',
    cause: 'The node will not start without RPC credentials, because an unauthenticated RPC port would be an open wallet.',
    fix: (
      <>
        Add <code>rpcuser</code> and <code>rpcpassword</code> to <code>zcash.conf</code>. Generate
        the password rather than inventing one &mdash; see <Link to="/docs/node">Run a node</Link>.
      </>
    ),
  },
  {
    symptom: 'error: couldn’t connect to server',
    cause: 'zcash-cli could not reach the node: either it is not running, or the two disagree about the port or the data directory.',
    fix: (
      <>
        Check the node is up, and pass the CLI the same <code>-datadir</code> and network flag the
        node uses. A node started with <code>-testnet</code> needs{' '}
        <code>zcash-cli -testnet</code> too.
      </>
    ),
  },
  {
    symptom: 'No blockchain data has been downloaded / 0 connections',
    cause: 'The node has no peers. On a young network there may be very few nodes to find, and DNS seeds may not exist yet.',
    fix: (
      <>
        Add a peer by hand with <code>addnode</code>, and make sure port{' '}
        {NETWORKS.mainnet.p2pPort} is open inbound if you want others to find you.
      </>
    ),
  },
  {
    symptom: 'The miner runs but finds nothing for hours',
    cause: 'Expected, at low hashrate. Equihash (144,5) is slow on CPUs, and block discovery is a lottery, not a queue.',
    fix: (
      <>
        Confirm it is actually mining with <code>getmininginfo</code> &mdash;{' '}
        <code>generate</code> should be <code>true</code> and the local solve rate above zero. If
        it is, the setup is fine and you are waiting on probability.
      </>
    ),
  },
  {
    symptom: 'The machine swaps or the OOM killer takes zcashd during mining',
    cause: 'Each solver instance allocates about 2.5 GB. genproclimit counts instances, so a high value multiplies that.',
    fix: (
      <>
        Lower <code>genproclimit</code> to 1 and raise it only while free memory allows. Mining in
        swap is slower than mining with a single instance.
      </>
    ),
  },
  {
    symptom: 'The tromp solver only supports Equihash<N,K>; this chain uses…',
    cause: 'The binary’s bundled solver was compiled for different Equihash parameters than the chain it is running.',
    fix: (
      <>
        Run with <code>-equihashsolver=default</code> to fall back to the portable solver, and
        rebuild from current source &mdash; a correct {COIN.name} build does not produce this.
      </>
    ),
  },
  {
    symptom: 'Assertion `consensus.hashGenesisBlock == uint256S(...)` failed',
    cause: 'The genesis block the binary computes does not match the one baked into it, so the build and its chain parameters disagree.',
    fix: (
      <>
        This means the binary is from a different commit than the chain parameters it carries.
        Rebuild from a clean checkout of the current source.
      </>
    ),
  },
  {
    symptom: 'No information available about transaction',
    cause: 'The node can only look up transactions involving your wallet, or still in the mempool, unless the transaction index is on.',
    fix: (
      <>
        Set <code>txindex=1</code> and restart with <code>-reindex</code>. It cannot be enabled
        retroactively without one.
      </>
    ),
  },
  {
    symptom: 'Method not found, on getaddressbalance or getaddresstxids',
    cause: 'Address index RPCs are gated behind an experimental flag.',
    fix: (
      <>
        Start the node with <code>-experimentalfeatures -insightexplorer</code> and{' '}
        <code>txindex=1</code>, then reindex.
      </>
    ),
  },
  {
    symptom: 'Mined coins show in the wallet but cannot be spent',
    cause: 'Not a bug. Coinbase outputs are unspendable for 100 blocks.',
    fix: <>Wait for maturity. They will show as immature until then.</>,
  },
  {
    symptom: 'z_sendmany returned an opid and nothing happened',
    cause: 'Shielded sends are asynchronous; the operation may still be running or may have failed.',
    fix: (
      <>
        Poll <code>z_getoperationstatus</code> and then{' '}
        <code>z_getoperationresult</code>, which carries the error if it failed.
      </>
    ),
  },
  {
    symptom: 'Corrupted block database detected',
    cause: 'Usually an unclean shutdown — a kill -9, a power cut, or a full disk mid-write.',
    fix: (
      <>
        Let it rebuild. <code>-reindex-chainstate</code> is the cheap option and usually enough;{' '}
        <code>-reindex</code> re-validates everything and is the fallback.
      </>
    ),
  },
]

export function DocsTroubleshooting() {
  return (
    <article className="prose">
      <div className="eyebrow">Help</div>
      <h1>Troubleshooting</h1>
      <p className="lede">
        Errors people actually hit, what each one means, and what to do. Most of them are
        configuration rather than faults.
      </p>

      <h2>Start with the log</h2>
      <p>
        The node writes everything to <code>debug.log</code> in its data directory. It is verbose,
        but it almost always contains the answer, and it is worth looking at before changing
        anything.
      </p>
      <CodeBlock title="bash" code={LOG} />

      <h2>Common problems</h2>
      <div className="faq" style={{ marginTop: '1.4rem' }}>
        {PROBLEMS.map((p) => (
          <details key={p.symptom}>
            <summary>{p.symptom}</summary>
            <p>
              <strong>Why:</strong> {p.cause}
            </p>
            <p>
              <strong>Fix:</strong> {p.fix}
            </p>
          </details>
        ))}
      </div>

      <h2>No peers</h2>
      <p>
        A new network is small, and there may be no DNS seeds yet, so peer discovery can come up
        empty through no fault of your configuration. Adding one known-good peer is usually enough
        to bootstrap from.
      </p>
      <CodeBlock title="bash" code={PEERS} />

      <h2>Rebuilding the chain</h2>
      <p>
        Chain data is disposable &mdash; it can always be fetched again. Reindexing is the right
        move whenever the node complains about its own database.
      </p>
      <CodeBlock title="bash" code={REINDEX} />
      <p>
        <strong>Never delete <code>wallet.dat</code></strong> while clearing things out. It is the
        one file that cannot be recovered from the network.
      </p>

      <h2>Still stuck</h2>
      <p>
        When reporting a problem, include the output of <code>getinfo</code>, the version string
        from <code>zcashd --version</code>, and the relevant lines from{' '}
        <code>debug.log</code>. Without those, nobody can tell your situation apart from a dozen
        others.
      </p>
    </article>
  )
}
