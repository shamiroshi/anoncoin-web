import { Link } from 'react-router-dom'
import { BLOCKS_PER_DAY, COIN, CONSENSUS, DAILY_ISSUANCE, EMISSION, NETWORKS } from '../chain'
import { compact, duration, num } from '../format'
import { CodeBlock, Notice, Stat } from '../components/ui'

const CONF = `# Linux:   ~/.zcash/zcash.conf
# macOS:   ~/Library/Application Support/Zcash/zcash.conf
# Windows: %APPDATA%\\Zcash\\zcash.conf

# --- RPC access for zcash-cli ---
rpcuser=anon
rpcpassword=CHANGE-THIS-TO-SOMETHING-LONG-AND-RANDOM
rpcport=${NETWORKS.mainnet.rpcPort}

# --- mining ---
gen=1                       # turn the built-in miner on
genproclimit=1              # solver instances -- each one needs ~2.5 GB of RAM
equihashsolver=tromp        # the fast solver; "default" is the slow portable one
mineraddress=a1YOUR_ADDRESS_HERE

# --- networking ---
listen=1
port=${NETWORKS.mainnet.p2pPort}`

const START = `# Start the node
./src/zcashd -daemon

# Watch it come up
./src/zcash-cli getinfo
./src/zcash-cli getmininginfo`

const SOLO = `# Create an account and a shielded address to be paid into
./src/zcash-cli z_getnewaccount
./src/zcash-cli z_getaddressforaccount 0

# Turn mining on without restarting the node (1 = one solver instance)
./src/zcash-cli setgenerate true 1

# How fast am I going, and how fast is everyone else?
./src/zcash-cli getmininginfo

# What have I been paid? (coinbase matures after 100 blocks)
./src/zcash-cli z_getbalanceforaccount 0
./src/zcash-cli z_gettotalbalance`

export function Mining() {
  return (
    <div className="wrap">
      <div className="eyebrow">Mining</div>
      <h1>No dev fund. The subsidy goes to the miner.</h1>
      <p className="lede" style={{ marginTop: '0.8rem' }}>
        There is no founders reward and no funding stream in {COIN.name}: the whole block subsidy
        is paid to whoever found the block. The one allocation is the{' '}
        {num(EMISSION.premine)} {COIN.ticker} premine in block {EMISSION.premineHeight}, which
        consensus requires rather than leaving to the first miner&rsquo;s goodwill. Every coin
        after that is mined.
      </p>

      <section className="section" style={{ marginTop: '2.5rem' }}>
        <div className="grid grid-4">
          <Stat label="Algorithm" value={CONSENSUS.algorithm} gold />
          <Stat
            label="Reward per block"
            value={`${num(EMISSION.blockReward)} ${COIN.ticker}`}
            sub={`100% to the miner, until block ${num(EMISSION.epochLength)}`}
          />
          <Stat
            label="Block target"
            value={duration(CONSENSUS.blockSpacing)}
            sub={`${num(BLOCKS_PER_DAY)} blocks/day`}
          />
          <Stat
            label="Network issuance"
            value={`${compact(DAILY_ISSUANCE)} ${COIN.ticker}/day`}
            sub="split across all miners"
          />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div className="eyebrow">Why this algorithm</div>
          <h2>Equihash (144,5)</h2>
          <p>
            Zcash runs Equihash (200,9), which ASICs solved years ago. {COIN.name} uses (144,5)
            instead &mdash; sometimes called Zhash. The larger parameter set needs roughly 2.5 GB of
            memory per solver instance, which a consumer GPU has and a cheap fixed-function chip
            does not. The effect is not permanent ASIC resistance, because nothing is, but it keeps
            early issuance in the hands of people with ordinary hardware.
          </p>
        </div>

        <div className="grid grid-3">
          <div className="card">
            <h3>Memory-hard</h3>
            <p style={{ fontSize: '0.92rem' }}>
              Solving (144,5) means finding {2 ** CONSENSUS.equihashK} hashes that XOR to zero out
              of a list of 2<sup>{CONSENSUS.equihashN / (CONSENSUS.equihashK + 1) + 1}</sup>{' '}
              candidates. That list has to be held in memory and repeatedly sorted, so the
              bottleneck is memory bandwidth rather than raw arithmetic.
            </p>
          </div>
          <div className="card">
            <h3>Difficulty adjustment</h3>
            <p style={{ fontSize: '0.92rem' }}>
              DigiShield-style retargeting every block over a {CONSENSUS.powAveragingWindow}-block
              window, capped at {CONSENSUS.powMaxAdjustUp}% up and {CONSENSUS.powMaxAdjustDown}%
              down. A hashrate spike cannot stall the chain for long.
            </p>
          </div>
          <div className="card">
            <h3>Front-loaded rewards</h3>
            <p style={{ fontSize: '0.92rem' }}>
              The subsidy halves every {num(EMISSION.epochLength)} blocks &mdash; about 73 days
              &mdash; {EMISSION.epochCount} times, then settles at {num(EMISSION.tailReward)}{' '}
              {COIN.ticker} for ever from block {num(EMISSION.tailHeight)}. Mining the first year
              pays far more per block than mining later, and the tail means it never pays nothing.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div className="eyebrow">Getting started</div>
          <h2>Solo mine with the node</h2>
          <p>
            {COIN.name} ships with an Equihash miner inside the node, so you do not need separate
            mining software to get started. There are no pools yet &mdash; at launch, solo mining
            against your own node is how blocks get found.
          </p>
        </div>

        <ol className="steps">
          <li>
            <h3>Build the node</h3>
            <p>
              Follow the <Link to="/downloads">downloads page</Link> to build from source. Binary
              releases are not published yet. The build still produces upstream-named executables
              &mdash; <code>zcashd</code>, <code>zcash-cli</code>, <code>zcash-tx</code> &mdash;
              because the {COIN.name} rebrand has not landed yet. They run the {COIN.name}{' '}
              consensus rules regardless.
            </p>
          </li>
          <li>
            <h3>Start the node</h3>
            <p>
              There are no proving parameters to download: the Sapling and Orchard keys are
              compiled into the binary, so the node is ready the moment it is built.
            </p>
            <CodeBlock title="bash" code={START} />
          </li>
          <li>
            <h3>Configure the miner</h3>
            <p>
              Point <code>mineraddress</code> at an address you control. It must be a transparent
              P2PKH address (<code>a1&hellip;</code>), a Sapling address (<code>as1&hellip;</code>),
              or a unified address. Coinbase outputs mature after 100 blocks.
            </p>
            <CodeBlock title="anoncoin.conf" code={CONF} />
          </li>
          <li>
            <h3>Mine and check on it</h3>
            <CodeBlock title="bash" code={SOLO} />
          </li>
        </ol>
      </section>

      <section className="section">
        <div className="grid grid-2">
          <Notice title="Set a real RPC password">
            <p>
              Anything that can reach your RPC port can spend your wallet. Use a long random
              password, never expose port {NETWORKS.mainnet.rpcPort} to the internet, and keep{' '}
              <code>rpcallowip</code> unset unless you know exactly why you are setting it.
            </p>
          </Notice>
          <Notice title="Mine to a shielded address if you can">
            <p>
              A transparent miner address publishes every block you have ever found and your
              running balance. Mining straight into a Sapling address (<code>as1&hellip;</code>)
              keeps your payout history off the public chain.
            </p>
          </Notice>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div className="eyebrow">Pools and GPU miners</div>
          <h2>Not yet, and here is why</h2>
          <p>
            Third-party Equihash (144,5) GPU miners speak Stratum to a pool, and no {COIN.name} pool
            exists because the network has not launched. The node&rsquo;s own{' '}
            <code>getblocktemplate</code> RPC is standard, so pool software that already supports
            Zcash-family chains can be pointed at {COIN.name} with little more than new network
            parameters once there is a chain to point it at.
          </p>
        </div>
        <Notice title="Want to run the first pool?">
          <p>
            The pieces you need are all in the node: <code>getblocktemplate</code>,{' '}
            <code>submitblock</code>, and the standard Zcash block header layout with an Equihash
            (144,5) solution. Watch the <Link to="/explorer">explorer</Link> for the chain going
            live.
          </p>
        </Notice>
      </section>
    </div>
  )
}
