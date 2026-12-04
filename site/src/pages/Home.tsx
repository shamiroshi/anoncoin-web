import { Link } from 'react-router-dom'
import {
  ANNUAL_TAIL_ISSUANCE,
  BLOCKS_PER_DAY,
  COIN,
  CONSENSUS,
  DAILY_ISSUANCE,
  EMISSION,
  LAUNCH,
  NETWORKS,
  ROADMAP,
  UPSTREAM,
} from '../chain'
import { compact, duration, num } from '../format'
import { Notice, Stat } from '../components/ui'
import { ChainStatusStrip } from '../components/ChainStatusStrip'

const PILLARS = [
  {
    title: 'Shielded by default-capable',
    body: 'Anoncoin inherits the full Zcash cryptographic stack: Sprout, Sapling, and Orchard shielded pools, with zero-knowledge proofs hiding sender, receiver, and amount.',
    icon: (
      <path
        d="M12 3 5 5.8v5.7c0 4 2.8 7 7 8.5 4.2-1.5 7-4.5 7-8.5V5.8L12 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: 'No ongoing cut',
    body: 'No founders reward, no ZIP 214 funding streams, no lockbox. Every patch that routed a share of each block away from miners was removed. Beyond the one-off premine in block 1, the full subsidy is paid to whoever found the block.',
    icon: (
      <>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 16 16 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: 'GPU-friendly Equihash',
    body: 'Equihash (144,5) needs roughly 2.5 GB of memory per solver instance. That is comfortable for a consumer GPU and awkward for cheap ASICs, keeping issuance spread across ordinary hardware.',
    icon: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
        <rect x="9" y="9" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.8" />
      </>
    ),
  },
  {
    title: 'Predictable schedule',
    body: `${num(EMISSION.blockReward)} ${COIN.ticker} per block, halving every ${compact(EMISSION.epochLength)} blocks ${EMISSION.epochCount} times, then ${num(EMISSION.tailReward)} ${COIN.ticker} for ever. The whole issuance curve is fixed at genesis, so the security budget years out is arithmetic rather than guesswork.`,
    icon: (
      <>
        <path d="M4 17 9 11l4 3.5L20 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 7h5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
]

export function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="badge gold">
            <span className="dot live" /> {LAUNCH.stage} &middot;{' '}
            {LAUNCH.genesisMined ? 'genesis mined' : 'genesis not yet mined'}
          </div>
          <h1 style={{ marginTop: '1.1rem' }}>
            The <span style={{ color: 'var(--gold)' }}>Dogecoin</span> of Zcash.
          </h1>
          <p className="hero-sub">
            A memecoin built on Zcash&rsquo;s privacy technology &mdash; shielded money that nobody
            taxes.
          </p>
          <p className="lede">
            {COIN.name} is a proof-of-work chain forked from {UPSTREAM.base}. It keeps Zcash&rsquo;s
            zero-knowledge privacy and throws out the rest: no founders reward, no dev fund, no
            funding streams. {num(EMISSION.blockReward)} {COIN.ticker} per block, paid entirely to
            miners, with a single consensus-enforced premine in block {EMISSION.premineHeight}.
          </p>

          <div className="hero-actions">
            <Link className="btn btn-primary" to="/downloads">
              Download the node
            </Link>
            <Link className="btn btn-ghost" to="/mining">
              Start mining
            </Link>
            <Link className="btn btn-ghost" to="/explorer">
              Open the explorer
            </Link>
          </div>
        </div>
      </section>

      <div className="wrap">
        <ChainStatusStrip />

        <section className="section">
          <div className="grid grid-4">
            <Stat label="Algorithm" value={CONSENSUS.algorithm} gold sub="ASIC-resistant, GPU-friendly" />
            <Stat
              label="Block reward"
              value={`${num(EMISSION.blockReward)} ${COIN.ticker}`}
              sub={`Halves every ${compact(EMISSION.epochLength)} blocks, ${EMISSION.epochCount} times`}
            />
            <Stat
              label="Block target"
              value={duration(CONSENSUS.blockSpacing)}
              sub={`${num(BLOCKS_PER_DAY)} blocks per day`}
            />
            <Stat label="Miner share" value="100%" gold sub="No dev fund, no founders reward" />
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div className="eyebrow">What it is</div>
            <h2>Private money without a foundation</h2>
            <p>
              Privacy coins usually ask you to trust a foundation that takes a slice of every
              block, for ever. {COIN.name} has no such slice: the only allocation written into
              consensus is the premine in block {EMISSION.premineHeight}, and after that every
              coin goes to a miner.
            </p>
          </div>

          <div className="grid grid-2">
            {PILLARS.map((p) => (
              <div className="card" key={p.title}>
                <div className="card-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    {p.icon}
                  </svg>
                </div>
                <h3>{p.title}</h3>
                <p style={{ fontSize: '0.92rem' }}>{p.body}</p>
              </div>
            ))}
          </div>

          {/*
            Scoped strictly to the proof of work. The second paragraph is the
            part that keeps the first honest, so the two must stay together.
          */}
          <div style={{ marginTop: '1.2rem' }}>
            <Notice title="About quantum computers, precisely">
              <p>
                {COIN.name} is mined with {CONSENSUS.algorithm}, a memory-hard hash puzzle.
                Hash-based mining holds up comparatively well against a quantum attacker:
                Grover&rsquo;s algorithm buys only a quadratic speedup against a hash function,
                where Shor&rsquo;s algorithm breaks elliptic-curve signatures outright.
              </p>
              <p>
                That is a statement about the proof of work and nothing else. {COIN.name} addresses
                and all three shielded pools inherit Zcash&rsquo;s elliptic-curve cryptography, so
                they are <strong>not</strong> post-quantum and your coins are not protected from a
                quantum adversary. The <Link to="/docs/protocol">protocol reference</Link> has the
                parameters; the <Link to="/faq">FAQ</Link> spells out what this does and does not
                mean.
              </p>
            </Notice>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div className="eyebrow">Emission</div>
            <h2>Front-loaded, then flat for ever</h2>
            <p>
              Most of the supply is issued in the first year, while the chain is small enough that
              ordinary hardware can win blocks. After that the subsidy settles at a flat tail that
              never halves again, so miners are always paid something to secure the chain.
            </p>
          </div>

          <div className="grid grid-3">
            <div className="card">
              <h3>No slow start</h3>
              <p style={{ fontSize: '0.92rem' }}>
                The first mined block pays the full {num(EMISSION.blockReward)} {COIN.ticker}.
                There is no ramp to wait out. At a {duration(CONSENSUS.blockSpacing)} target that
                is {num(BLOCKS_PER_DAY)} blocks and {compact(DAILY_ISSUANCE)} {COIN.ticker} a day,
                split across everyone mining.
              </p>
            </div>
            <div className="card">
              <h3>{EMISSION.epochCount} halvings, then done</h3>
              <p style={{ fontSize: '0.92rem' }}>
                The reward halves every {num(EMISSION.epochLength)} blocks &mdash; about 73 days
                &mdash; from {num(EMISSION.blockReward)} down to{' '}
                {num(EMISSION.epochs[EMISSION.epochCount - 1].reward)} {COIN.ticker} by block{' '}
                {num(EMISSION.tailHeight)}. Roughly {compact(EMISSION.firstYearTotal)}{' '}
                {COIN.ticker} exists at the end of year one.
              </p>
            </div>
            <div className="card">
              <h3>Perpetual tail</h3>
              <p style={{ fontSize: '0.92rem' }}>
                From block {num(EMISSION.tailHeight)} every block pays {num(EMISSION.tailReward)}{' '}
                {COIN.ticker} and never halves again &mdash; about{' '}
                {compact(ANNUAL_TAIL_ISSUANCE)} {COIN.ticker} a year. Supply is unbounded, and
                inflation falls toward zero as a percentage instead.
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="grid grid-2" style={{ alignItems: 'start' }}>
            <div>
              <div className="eyebrow">Where it stands</div>
              <h2 style={{ marginBottom: '1rem' }}>Build progress</h2>
              <p>{LAUNCH.summary}</p>
              {/* Driven by chain.ts so the page cannot contradict its own data source. */}
              {!LAUNCH.genesisMined && (
                <Notice title="This is pre-launch software">
                  <p>
                    There is no live {COIN.name} network yet, so {COIN.ticker} has no supply, no
                    price, and no way to be bought. Anyone offering to sell it is selling you
                    something else.
                  </p>
                </Notice>
              )}
            </div>

            <ul className="timeline">
              {ROADMAP.map((item) => (
                <li key={item.title} className={item.done ? 'done' : undefined}>
                  <div className="row" style={{ gap: '0.6rem', marginBottom: '0.2rem' }}>
                    <h3 style={{ margin: 0 }}>{item.title}</h3>
                    <span className={`badge${item.done ? ' mint' : ''}`}>
                      {item.done ? 'done' : 'pending'}
                    </span>
                  </div>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section">
          <div className="panel">
            <div className="panel-body" style={{ padding: 'clamp(1.5rem, 4vw, 2.4rem)' }}>
              <div className="grid grid-2" style={{ alignItems: 'center', gap: '2rem' }}>
                <div>
                  <h2 style={{ marginBottom: '0.7rem' }}>Run a node, mine a block</h2>
                  <p style={{ marginBottom: 0 }}>
                    {COIN.name} speaks its own protocol on port {NETWORKS.mainnet.p2pPort} with the
                    magic bytes <code>{NETWORKS.mainnet.magicAscii}</code>, so it can never be
                    confused with Zcash. Build the node, point it at the network, and the built-in
                    Equihash miner does the rest.
                  </p>
                </div>
                <div className="row" style={{ justifyContent: 'flex-end' }}>
                  <Link className="btn btn-primary" to="/mining">
                    Mining guide
                  </Link>
                  <Link className="btn btn-ghost" to="/network">
                    Full parameters
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
