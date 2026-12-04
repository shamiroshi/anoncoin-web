import { Link } from 'react-router-dom'
import { BLOCKS_PER_DAY, COIN, CONSENSUS, EMISSION, NETWORKS, RELEASE } from '../../chain'
import { num } from '../../format'
import { CodeBlock, Notice } from '../../components/ui'

const CONF = `# --- mining ---
gen=1                  # run the miner
genproclimit=1         # solver instances; see the memory warning below
equihashsolver=tromp   # the fast solver (default on this build)
mineraddress=<your address>

# --- find the network ---
# There are no DNS seeds yet. Without a peer the miner refuses to start, so
# this line is not optional.
addnode=${RELEASE.seedNode}

# --- required for the node to start ---
rpcuser=anon
rpcpassword=PUT-A-LONG-RANDOM-STRING-HERE`

const START = `# Make an address to be paid into
./src/zcash-cli z_getnewaccount
./src/zcash-cli z_getaddressforaccount 0

# Mine without restarting (genproclimit = instances)
./src/zcash-cli setgenerate true 1

# How am I doing?
./src/zcash-cli getmininginfo

# What have I earned? Coinbase matures after 100 blocks.
./src/zcash-cli z_getbalanceforaccount 0`

const CHECK = `# Is the miner actually running, and what is the network doing?
./src/zcash-cli getmininginfo

# Local solve rate, averaged over the last 120 seconds
./src/zcash-cli getnetworksolps 120 -1

# Stop mining, leave the node up
./src/zcash-cli setgenerate false`

const REGTEST = `# A private chain where blocks cost nothing
./src/zcashd -regtest -daemon
./src/zcash-cli -regtest generate 101
./src/zcash-cli -regtest getbalance`

export function DocsMining() {
  return (
    <article className="prose">
      <div className="eyebrow">Mining</div>
      <h1>Mining {COIN.ticker}</h1>
      <p className="lede">
        There is no founders reward and no funding stream, so the entire block subsidy is paid to
        whoever found the block &mdash; {num(EMISSION.blockReward)} {COIN.ticker} during the first
        epoch. The one exception is the {num(EMISSION.premine)} {COIN.ticker} premine, which
        consensus requires the coinbase of block {EMISSION.premineHeight} to pay; everything after
        that is mined.
      </p>

      <Notice title="The network is nearly empty right now">
        <p>
          Difficulty is pinned at the minimum and there is roughly one CPU mining, so blocks are
          arriving about every quarter of an hour instead of every{' '}
          {CONSENSUS.blockSpacing} seconds. A single machine joining now is a large share of total
          hashrate. Difficulty will rise to meet whatever shows up, so do not read today&rsquo;s
          numbers as a forecast.
        </p>
        <p>
          The subsidy, on the other hand, is at its largest right now. There is no slow start:
          block 1 paid the full {num(EMISSION.blockReward)} {COIN.ticker}, and the reward halves at
          block {num(EMISSION.epochLength)}.
        </p>
      </Notice>

      <h2>What you are being paid</h2>
      <div className="table-scroll">
        <table className="data">
          <tbody>
            <tr>
              <td>Algorithm</td>
              <td className="mono">{CONSENSUS.algorithm}</td>
            </tr>
            <tr>
              <td>Block subsidy now</td>
              <td className="mono">
                {num(EMISSION.blockReward)} {COIN.ticker}, 100% to the miner
              </td>
            </tr>
            <tr>
              <td>Block target</td>
              <td className="mono">{CONSENSUS.blockSpacing}s ({num(BLOCKS_PER_DAY)} blocks/day)</td>
            </tr>
            <tr>
              <td>Halvings</td>
              <td className="mono">
                every {num(EMISSION.epochLength)} blocks, {EMISSION.epochCount} times
              </td>
            </tr>
            <tr>
              <td>Subsidy after block {num(EMISSION.tailHeight)}</td>
              <td className="mono">
                {num(EMISSION.tailReward)} {COIN.ticker}, flat for ever
              </td>
            </tr>
            <tr>
              <td>Coinbase maturity</td>
              <td className="mono">100 blocks</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        There is no slow start: the first mined block paid the full{' '}
        {num(EMISSION.blockReward)} {COIN.ticker}. The reward then halves every{' '}
        {num(EMISSION.epochLength)} blocks &mdash; about 73 days &mdash; five times in total, and
        from block {num(EMISSION.tailHeight)} it settles at {num(EMISSION.tailReward)}{' '}
        {COIN.ticker} and stays there. Mining the first year is worth far more per block than
        mining later, and the tail means block rewards never stop.
      </p>

      <h2>Why Equihash (144,5)</h2>
      <p>
        Zcash runs Equihash (200,9), which ASICs solved years ago. {COIN.name} uses (144,5), also
        known as Zhash, which is the same algorithm at a larger parameter set. Solving it needs
        about 2.5&nbsp;GB of memory per solver instance, which an ordinary computer has and a cheap
        fixed-function chip does not.
      </p>
      <p>
        This is not permanent ASIC resistance, because there is no such thing. It raises the cost
        of building one far enough that early issuance goes to people with normal hardware.
      </p>

      <Notice title="Each solver instance needs about 2.5 GB of RAM">
        <p>
          This is the constraint that decides everything about your setup.{' '}
          <code>genproclimit</code> is a count of solver instances, and each one allocates its own
          2.5&nbsp;GB. Setting it to the number of cores on an 8&nbsp;GB machine will push the
          machine into swap, where it will mine slower than a single instance. Start at 1, watch
          memory, and raise it only while free memory allows.
        </p>
      </Notice>

      <h2>Solo mining with the node</h2>
      <p>
        The node contains the miner, so nothing else is needed. There are no pools yet, which means
        solo mining is also the only option &mdash; you are paid the full subsidy when you find a
        block, and nothing in between.
      </p>
      <CodeBlock title="zcash.conf" code={CONF} />
      <CodeBlock title="bash" code={START} />

      <h3>Where to be paid</h3>
      <p>
        <code>mineraddress</code> accepts a transparent address (
        <code>{NETWORKS.mainnet.transparentPrefixes[0]}&hellip;</code>), a Sapling address (
        <code>{NETWORKS.mainnet.saplingHrp}1&hellip;</code>) or a unified address. Prefer a shielded
        one: a transparent miner address publishes every block you have ever found and your running
        balance to anyone who looks.
      </p>

      <h3>Checking on it</h3>
      <CodeBlock title="bash" code={CHECK} />

      <h2>What to expect</h2>
      <p>
        Equihash (144,5) is slow on a CPU. Measured on an ordinary cloud vCPU, one solver instance
        completes a run in roughly a minute and each run yields about two solutions. At the
        network&rsquo;s minimum difficulty a block needs roughly 32 solutions, so a single machine
        finding a block every few minutes is the right order of magnitude while {COIN.name} has
        little hashrate.
      </p>
      <p>
        That changes as hashrate arrives: difficulty retargets every block over a{' '}
        {CONSENSUS.powAveragingWindow}-block window, capped at {CONSENSUS.powMaxAdjustUp}% up and{' '}
        {CONSENSUS.powMaxAdjustDown}% down per step, so it climbs away from the floor quickly once
        real miners show up and your share of blocks falls accordingly.
      </p>

      <h2>GPU miners and pools</h2>
      <p>
        Equihash (144,5) is well-supported by existing GPU miners, because Bitcoin Gold used the
        same parameters under the name Zhash &mdash; lolMiner, GMiner, miniZ and SRBMiner all
        implement it, and a GPU is worth a few hundred CPU cores on this algorithm.
      </p>
      <p>
        The catch is that those miners speak Stratum to a pool, and no {COIN.name} pool exists yet.
        Until one does, GPU owners cannot point their existing software at the chain without
        running pool software themselves.
      </p>
      <Notice title="Running the first pool">
        <p>
          Everything a pool needs is already in the node: <code>getblocktemplate</code> and{' '}
          <code>submitblock</code> behave exactly as they do upstream, and the block header is the
          standard Zcash layout carrying a (144,5) solution. Pool software that already supports
          Zcash-family chains mostly needs new network parameters and the Equihash parameter
          change. If you build one, it will be the single most useful thing anyone has contributed
          to this chain.
        </p>
      </Notice>

      <h2>Testing without burning time</h2>
      <p>
        Use regtest to check your setup end to end. Blocks are generated on demand, so you can
        confirm that mining, maturity and spending all work in under a minute:
      </p>
      <CodeBlock title="bash" code={REGTEST} />

      <h2>Next</h2>
      <p>
        See <Link to="/docs/protocol">Protocol</Link> for the exact consensus rules behind these
        numbers, or <Link to="/docs/troubleshooting">Troubleshooting</Link> if the miner is not
        behaving.
      </p>
    </article>
  )
}
