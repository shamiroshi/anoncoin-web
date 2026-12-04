import type { ReactNode } from 'react'
import { COIN, CONSENSUS, EMISSION } from '../../chain'
import { num } from '../../format'

const TERMS: [string, ReactNode][] = [
  [
    'Block subsidy',
    <>
      The new coins created by a block. In {COIN.name} the whole subsidy goes to the miner, because
      there is no dev fund or founders reward taking a share.
    </>,
  ],
  [
    'Coinbase',
    <>
      The first transaction in a block. It has no inputs — it mints the subsidy and collects the
      fees. Its outputs cannot be spent for 100 blocks.
    </>,
  ],
  [
    'Confirmation',
    <>
      A block built on top of the one containing your transaction. More confirmations means more
      work would have to be redone to reverse it.
    </>,
  ],
  [
    'Difficulty',
    <>
      How much work a valid block needs. It retargets every block so that blocks keep arriving
      about every {CONSENSUS.blockSpacing} seconds regardless of how much hashrate is present.
    </>,
  ],
  [
    'Equihash',
    <>
      The proof-of-work algorithm. Instead of hashing repeatedly, it asks for a set of hashes that
      XOR to zero — a problem that needs a lot of memory to solve, which is what makes
      special-purpose hardware expensive to build.
    </>,
  ],
  [
    'Halving',
    <>
      The scheduled reduction of the block subsidy by half. {COIN.name} has{' '}
      {EMISSION.epochCount} of them, {num(EMISSION.epochLength)} blocks apart, and then stops
      halving — the tail subsidy that follows runs at a flat {num(EMISSION.tailReward)}{' '}
      {COIN.ticker} for ever.
    </>,
  ],
  [
    'Memo',
    <>
      Up to 512 bytes of encrypted data attached to a shielded output, readable only by the
      recipient. There is no transparent equivalent.
    </>,
  ],
  [
    'Mempool',
    <>
      The queue of valid transactions a node has seen but which are not yet in a block. Each node
      keeps its own.
    </>,
  ],
  [
    'Orchard',
    <>
      The newest shielded pool, and the one new funds should use. A unified address prefers it when
      the sender supports it.
    </>,
  ],
  [
    'Premine',
    <>
      Coins allocated at the start of a chain rather than mined gradually. {COIN.name} has one:
      consensus requires the coinbase of block {EMISSION.premineHeight} to pay{' '}
      {num(EMISSION.premine)} {COIN.ticker} to a fixed address, so a block that omits it is
      invalid. Nothing is allocated after that.
    </>,
  ],
  [
    'Proof of work',
    <>
      Making a block expensive to produce so that rewriting history is expensive too. The cost is
      electricity, and it is what secures the chain.
    </>,
  ],
  [
    'Sapling',
    <>
      The shielded pool introduced in 2018, which made shielded transactions fast enough to be
      practical. Still widely supported and perfectly usable.
    </>,
  ],
  [
    'Shielded',
    <>
      Funds in a pool where amounts, addresses and the transaction graph are encrypted, and validity
      is proved with zero-knowledge proofs rather than by publishing details.
    </>,
  ],
  [
    'Slow start',
    <>
      Zcash’s linear ramp of the block subsidy over the chain’s first 20,000 blocks.{' '}
      {COIN.name} removed it: the first mined block pays the full{' '}
      {num(EMISSION.blockReward)} {COIN.ticker}.
    </>,
  ],
  [
    'Solution',
    <>
      One answer to an Equihash puzzle. A solver run produces about two on average, and only a small
      fraction of them hash below the difficulty target.
    </>,
  ],
  [
    'Sprout',
    <>
      The original 2016 shielded pool. Present because the code is, but obsolete — there is no
      reason to put funds in it.
    </>,
  ],
  [
    'Tail subsidy',
    <>
      The flat block reward that follows the last halving. From block {num(EMISSION.tailHeight)}{' '}
      every {COIN.name} block pays {num(EMISSION.tailReward)} {COIN.ticker} and that figure never
      drops again, so miners are always paid to secure the chain and total supply has no cap.
    </>,
  ],
  [
    'Transparent',
    <>
      Funds that work like Bitcoin: addresses and amounts are permanently public. Addresses start
      with a1 or a3.
    </>,
  ],
  [
    'Unified address',
    <>
      An address that bundles several receivers (Orchard, Sapling, transparent) into one string, so
      the sender automatically uses the most private one it understands. Starts with u1.
    </>,
  ],
  [
    'UTXO',
    <>
      An unspent transparent output — a discrete piece of money that a future transaction consumes
      whole. The shielded pools use notes instead.
    </>,
  ],
  [
    'Zatoshi',
    <>
      The smallest unit, one hundred-millionth of a {COIN.ticker}. The node works in these
      internally even though its RPC interface speaks in decimal {COIN.ticker}.
    </>,
  ],
  [
    'Zero-knowledge proof',
    <>
      A proof that a statement is true which reveals nothing beyond its truth. It is what lets a
      shielded transaction prove it is not creating coins from nothing without saying who paid whom.
    </>,
  ],
  [
    'Zhash',
    <>
      The common name for Equihash (144,5), from Bitcoin Gold. Useful to know because GPU mining
      software lists the algorithm under that name rather than {COIN.name}’s.
    </>,
  ],
]

export function DocsGlossary() {
  return (
    <article className="prose">
      <div className="eyebrow">Help</div>
      <h1>Glossary</h1>
      <p className="lede">
        Plain definitions for the jargon used across these docs, in alphabetical order.
      </p>

      <dl className="kv" style={{ marginTop: '1.8rem' }}>
        {TERMS.map(([term, def]) => (
          <div key={term} style={{ display: 'contents' }}>
            <dt>{term}</dt>
            <dd>{def}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}
