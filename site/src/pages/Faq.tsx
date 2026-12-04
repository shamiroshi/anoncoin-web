import { Link } from 'react-router-dom'
import {
  ANNUAL_TAIL_ISSUANCE,
  COIN,
  CONSENSUS,
  EMISSION,
  KEYS,
  NETWORKS,
  UPSTREAM,
} from '../chain'
import { compact, num } from '../format'
import type { ReactNode } from 'react'

const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: `Why do you call ${COIN.name} the Dogecoin of Zcash?`,
    a: (
      <>
        Because it is a memecoin that runs on Zcash&rsquo;s privacy technology. The name is a
        comparison and nothing more: {COIN.name} is an independent fork of {UPSTREAM.base}, and it
        is not affiliated with, endorsed by, or connected to the Dogecoin project, the Zcash
        project, or the Electric Coin Company. What it borrows from Zcash is code &mdash; the
        shielded-transaction stack and the rest of the node. What it borrows from Dogecoin is
        nothing technical at all.
      </>
    ),
  },
  {
    /*
     * This entry is deliberately blunt. The home page raises the quantum
     * subject, and this is the answer that keeps that copy honest. Do not
     * soften it into "quantum resistant" of any kind.
     */
    q: `Is ${COIN.name} quantum resistant?`,
    a: (
      <>
        <p>
          <strong>Your coins are not.</strong> The proof of work holds up comparatively well; the
          cryptography that protects balances does not. Those are two different things and the
          distinction matters.
        </p>
        <p>
          The mining side is hash-based. {CONSENSUS.algorithm} is a memory-hard hash puzzle, and the
          best known quantum attack on a hash function is Grover&rsquo;s algorithm, which gives a
          quadratic speedup &mdash; a real loss, but a graceful one.
        </p>
        <p>
          The spending side is not. Transparent <code>a1&hellip;</code> addresses are secured by
          ECDSA on secp256k1. Sapling notes use the Jubjub curve with Groth16 proofs, and Orchard
          uses the Pallas and Vesta curves with Halo 2. Every one of those is an elliptic-curve
          discrete-log construction, and Shor&rsquo;s algorithm breaks all of them outright. An
          adversary with a large enough quantum computer could spend coins from any {COIN.name}{' '}
          address, shielded or transparent. Nothing in the codebase is post-quantum.
        </p>
        <p>
          Moving to post-quantum signatures would take a consensus change that has not been
          designed, scheduled, or put on the <Link to="/">roadmap</Link>. Until then, treat{' '}
          {COIN.name} exactly as you would treat Zcash or Bitcoin on this question.
        </p>
      </>
    ),
  },
  {
    q: `Can I buy ${COIN.ticker} right now?`,
    a: (
      <>
        No. The network has not launched, no coins exist, and there is no exchange listing. Anyone
        selling {COIN.ticker} today is selling you something that does not exist. The only way to
        get {COIN.ticker} will be to mine it.
      </>
    ),
  },
  {
    q: 'Is there a premine?',
    a: (
      <>
        Yes, one: block {EMISSION.premineHeight} must pay {num(EMISSION.premine)} {COIN.ticker} to
        a single address written into the consensus rules, on top of that block&rsquo;s normal{' '}
        {num(EMISSION.blockReward)} {COIN.ticker} subsidy. It is enforced the way Zcash enforced
        its founders reward: a block {EMISSION.premineHeight} that does not pay it is rejected by
        every node. That is the whole allocation &mdash; there is no founders reward and no funding
        stream taking a slice of later blocks, so every coin after block {EMISSION.premineHeight}{' '}
        goes to a miner.
      </>
    ),
  },
  {
    q: `How is ${COIN.name} different from Zcash?`,
    a: (
      <>
        Four things. The proof of work is Equihash (144,5) instead of (200,9), so existing Zcash
        ASICs are useless. The block reward is {num(EMISSION.blockReward)} {COIN.ticker} rather than
        1.5625 ZEC, front-loaded into {EMISSION.epochCount} fast halvings and then a flat{' '}
        {num(EMISSION.tailReward)} {COIN.ticker} tail that never ends. Every recurring dev-fund
        mechanism &mdash; founders reward, ZIP 214 funding streams, the NU6 lockbox, ZIP 271
        disbursements &mdash; has been deleted, so miners get the whole subsidy of every block
        after the premine. And the network identity is entirely separate: different magic bytes,
        different ports, different address prefixes. Everything else, including the whole
        zero-knowledge privacy stack, is {UPSTREAM.base}.
      </>
    ),
  },
  {
    q: 'What is the maximum supply?',
    a: (
      <>
        There is no maximum. The {num(EMISSION.tailReward)} {COIN.ticker} tail subsidy runs for
        ever, adding about {compact(ANNUAL_TAIL_ISSUANCE)} {COIN.ticker} a year on top of the{' '}
        {compact(EMISSION.firstYearTotal)} {COIN.ticker} issued in year one. What does exist is a
        protocol ceiling: <code>MAX_MONEY</code> is set to {compact(EMISSION.protocolCeiling)}{' '}
        {COIN.ticker}, which is as much as the node&rsquo;s money arithmetic can represent, and the
        tail reaches it roughly {EMISSION.protocolCeilingYears} years after launch. That is a
        deadline for a hard fork, not a supply cap, and it is documented in the source beside the
        constant.
      </>
    ),
  },
  {
    q: 'Is Equihash (144,5) really ASIC-resistant?',
    a: (
      <>
        Nothing is permanently ASIC-resistant. (144,5) needs roughly 2.5 GB of memory per solver
        instance, which makes a dedicated chip expensive to build and easy for a GPU to match. It
        raises the cost of specialising enough that early issuance is realistically reachable with
        ordinary hardware, which is the actual goal.
      </>
    ),
  },
  {
    q: 'Do I need a GPU to mine?',
    a: (
      <>
        No. The node has a CPU miner built in and that is how the chain will start. A GPU will be
        considerably faster once third-party (144,5) miners can be pointed at a pool, but no pool
        exists yet. See the <Link to="/mining">mining guide</Link>.
      </>
    ),
  },
  {
    q: 'Is my transaction private by default?',
    a: (
      <>
        Only if you use a shielded address. Transparent addresses (<code>a1…</code>,{' '}
        <code>a3…</code>) behave exactly like Bitcoin addresses: every amount and counterparty is
        public forever, including in this explorer. Sapling (<code>as1…</code>) and Orchard
        addresses hide sender, receiver and amount. Moving between the two leaks the boundary, so
        shield early and stay shielded.
      </>
    ),
  },
  {
    q: `Can ${COIN.name} and Zcash nodes talk to each other?`,
    a: (
      <>
        No, and that is deliberate. {COIN.name} mainnet uses the magic bytes{' '}
        <code>{NETWORKS.mainnet.magic}</code> (&ldquo;{NETWORKS.mainnet.magicAscii}&rdquo;) on port{' '}
        {NETWORKS.mainnet.p2pPort}, where Zcash uses <code>0x24e92764</code> on port 8233. Messages
        from the wrong network are dropped at the handshake. Address prefixes and the BIP 44 coin
        type differ too, so a wallet cannot accidentally send across chains.
      </>
    ),
  },
  {
    q: 'Why do the binaries still say zcash?',
    a: (
      <>
        Because the rebrand has not been done yet. The seven patches applied so far change
        consensus, emission and network identity; the executable names, the <code>~/.zcash</code>{' '}
        data directory and the <code>ZEC</code> ticker string in the code are still upstream. The
        node runs {COIN.name} rules regardless, and the cosmetic rename is tracked work.
      </>
    ),
  },
  {
    q: 'When does mainnet launch?',
    a: (
      <>
        There is no date. The remaining work is a reproducible build, mining the genesis blocks,
        standing up seed nodes, and running a testnet under real load. The{' '}
        <Link to="/">roadmap on the home page</Link> tracks it, and this explorer goes live the
        moment a public node does.
      </>
    ),
  },
  {
    q: 'Is there a wallet app?',
    a: (
      <>
        Not yet. The node includes a full wallet reachable through <code>zcash-cli</code>, with
        accounts, unified addresses and all three shielded pools. Third-party wallets would need to
        add {COIN.name}&rsquo;s address prefixes and BIP 44 coin type{' '}
        <code>{KEYS.bip44CoinType}</code> before they could be used.
      </>
    ),
  },
  {
    q: 'How do I verify any of this?',
    a: (
      <>
        Read the source. Every parameter on the <Link to="/network">network page</Link> comes from{' '}
        <code>src/chainparams.cpp</code>, <code>src/consensus/params.cpp</code> and{' '}
        <code>src/amount.h</code> in the {UPSTREAM.patchCount}-patch series on top of{' '}
        {UPSTREAM.base}. Build it yourself and run <code>zcash-cli getblockchaininfo</code> against
        your own node rather than trusting this site.
      </>
    ),
  },
]

export function Faq() {
  return (
    <div className="wrap">
      <div className="eyebrow">FAQ</div>
      <h1>Questions worth asking</h1>
      <p className="lede" style={{ marginTop: '0.8rem' }}>
        Honest answers, including the unflattering ones. {COIN.name} is{' '}
        {CONSENSUS.algorithm} proof-of-work software that does not have a live network yet.
      </p>

      <section className="section faq" style={{ marginTop: '2.5rem' }}>
        {FAQS.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            {/* A <div>, not a <p>: some answers run to several paragraphs. */}
            <div className="faq-body">{item.a}</div>
          </details>
        ))}
      </section>

      <section className="section">
        <div className="panel">
          <div className="panel-body" style={{ padding: 'clamp(1.5rem, 4vw, 2.2rem)' }}>
            <h2 style={{ marginBottom: '0.6rem' }}>Still curious?</h2>
            <p>
              The parameters page has every consensus constant, and the mining guide has the exact
              commands to run a node.
            </p>
            <div className="row" style={{ marginTop: '1.2rem' }}>
              <Link className="btn btn-primary" to="/network">
                Network parameters
              </Link>
              <Link className="btn btn-ghost" to="/mining">
                Mining guide
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
