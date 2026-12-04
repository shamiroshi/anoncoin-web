import { Link } from 'react-router-dom'
import { COIN, CONSENSUS, EMISSION, UPSTREAM } from '../../chain'
import { num } from '../../format'
import { DOC_GROUPS, docPath } from './nav'

export function DocsOverview() {
  return (
    <article className="prose">
      <div className="eyebrow">Documentation</div>
      <h1>{COIN.name} documentation</h1>
      <p className="lede">
        Everything needed to run a node, hold coins, mine blocks, and build on top of{' '}
        {COIN.name}. Every number in these pages is read out of the node&rsquo;s own source tree, so
        if the chain and the docs disagree, the chain is right and this is a bug.
      </p>

      <h2>What {COIN.name} is</h2>
      <p>
        {COIN.name} is a proof-of-work cryptocurrency with shielded transactions, forked from{' '}
        {UPSTREAM.base} at commit <code>{UPSTREAM.baseCommit}</code>. It keeps Zcash&rsquo;s
        cryptography &mdash; the Sprout, Sapling and Orchard shielded pools, unified addresses, and
        the whole zero-knowledge transaction machinery &mdash; and changes the economics and the
        proof-of-work.
      </p>
      <p>There are four changes that matter, and everything else follows from them:</p>
      <ul>
        <li>
          <strong>No dev fund and no founders reward.</strong> Zcash directs part of every block
          subsidy to a development fund. {COIN.name} removes that machinery entirely: the whole
          subsidy of every block is paid to whoever mined it. The single exception is a one-off{' '}
          {num(EMISSION.premine)} {COIN.ticker} premine that consensus requires block{' '}
          {EMISSION.premineHeight} to pay, on top of that block&rsquo;s normal subsidy.
        </li>
        <li>
          <strong>{CONSENSUS.algorithm} instead of Equihash (200,9).</strong> The larger parameter
          set needs roughly 2.5&nbsp;GB of memory per solver instance, which ordinary hardware has
          and cheap fixed-function chips do not.
        </li>
        <li>
          <strong>{num(EMISSION.blockReward)} {COIN.ticker} per block, halving every{' '}
          {num(EMISSION.epochLength)} blocks</strong>, on a {CONSENSUS.blockSpacing}-second target.
          The subsidy halves {EMISSION.epochCount} times in the first year and then stays at{' '}
          {num(EMISSION.tailReward)} {COIN.ticker} for ever, so supply is unbounded rather than
          capped.
        </li>
        <li>
          <strong>The entire protocol is active from block zero.</strong> Zcash activated its
          upgrades over eight years. {COIN.name} starts with all of them on, so Orchard, unified
          addresses and {CONSENSUS.blockSpacing}-second blocks work at height 1.
        </li>
      </ul>
      <p>
        The full parameter set, including the consensus-critical values, is on the{' '}
        <Link to="/docs/protocol">protocol page</Link>.
      </p>

      <h2>A warning worth reading</h2>
      <p>
        {COIN.name} is a new chain running modified consensus code. The modifications are small and
        documented, but they have not been audited and the network has no history behind it. The
        coins have no market, no exchange, and no guarantee that anyone will ever value them. Run
        it because the engineering interests you, mine it because you want to support a fair
        launch, and do not put in money you would miss.
      </p>

      <h2>Where to go</h2>
      <div className="docs-index">
        {DOC_GROUPS.map((group) => (
          <section key={group.title}>
            <h4>{group.title}</h4>
            {group.pages
              .filter((p) => p.slug !== '')
              .map((page) => (
                <Link key={page.slug} to={docPath(page.slug)} className="docs-index-card">
                  <strong>{page.title}</strong>
                  <span>{page.blurb}</span>
                </Link>
              ))}
          </section>
        ))}
      </div>

      <h2>In a hurry</h2>
      <p>
        If you just want to be mining in the next twenty minutes, read{' '}
        <Link to="/docs/install">Install</Link>, then{' '}
        <Link to="/docs/mining">Mining</Link>, and skip everything else. The node is a single
        program that is simultaneously the full node, the wallet and the miner, so there is nothing
        else to download.
      </p>
    </article>
  )
}
