import {
  ANNUAL_TAIL_ISSUANCE,
  BLOCKS_PER_DAY,
  COIN,
  CONSENSUS,
  DAILY_ISSUANCE,
  EMISSION,
  KEYS,
  NETWORKS,
  RELEASE,
  UPGRADES,
  UPSTREAM,
} from '../chain'
import { compact, duration, num } from '../format'
import { CodeBlock, Notice, SpecList } from '../components/ui'

const RPC_SNIPPET = `# Enable the RPC server for local tools only
rpcuser=anon
rpcpassword=<long-random-string>
rpcport=${NETWORKS.mainnet.rpcPort}
rpcbind=127.0.0.1

# Optional: the address index the explorer needs for
# transparent balance lookups. Costs extra disk.
experimentalfeatures=1
insightexplorer=1`

const CLI_SNIPPET = `zcash-cli getblockchaininfo     # height, upgrades, pool balances
zcash-cli getmininginfo         # local and network solution rate
zcash-cli getpeerinfo           # who you are connected to
zcash-cli getblock <height|hash> 2
zcash-cli getrawtransaction <txid> 1`

export function Network() {
  return (
    <div className="wrap">
      <div className="eyebrow">Network</div>
      <h1>Parameters</h1>
      <p className="lede" style={{ marginTop: '0.8rem' }}>
        Everything below is read directly from the {COIN.name} source tree. If a number here
        disagrees with the code, the code wins &mdash; please report it.
      </p>

      <section className="section" style={{ marginTop: '2.2rem' }}>
        <div className="grid grid-2">
          <div className="panel">
            <div className="panel-head">
              <h3>Consensus</h3>
              <span className="badge gold">{CONSENSUS.algorithm}</span>
            </div>
            <div className="panel-body">
              <SpecList
                items={[
                  ['Proof of work', `Equihash N=${CONSENSUS.equihashN}, K=${CONSENSUS.equihashK}`],
                  ['Block target', `${duration(CONSENSUS.blockSpacing)} from genesis`],
                  ['Blocks per day', num(BLOCKS_PER_DAY)],
                  ['Averaging window', `${CONSENSUS.powAveragingWindow} blocks`],
                  [
                    'Max retarget',
                    `+${CONSENSUS.powMaxAdjustUp}% / \u2212${CONSENSUS.powMaxAdjustDown}% per block`,
                  ],
                  ['PoW limit', CONSENSUS.powLimit],
                  ['Shielded pools', CONSENSUS.shieldedPools.join(', ')],
                  ['Base', `${UPSTREAM.base} @ ${UPSTREAM.baseCommit}`],
                ]}
              />
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Supply</h3>
              <span className="badge gold">100% mined</span>
            </div>
            <div className="panel-body">
              <SpecList
                items={[
                  ['Block subsidy (epoch 1)', `${num(EMISSION.blockReward)} ${COIN.ticker}`],
                  ['Halving', EMISSION.halving],
                  ['First halving', `block ${num(EMISSION.epochLength)}`],
                  [
                    'Tail subsidy',
                    `${num(EMISSION.tailReward)} ${COIN.ticker} from block ${num(EMISSION.tailHeight)}, for ever`,
                  ],
                  ['Slow start', EMISSION.slowStart],
                  [
                    'Premine',
                    `${num(EMISSION.premine)} ${COIN.ticker} at block ${EMISSION.premineHeight}, enforced by consensus`,
                  ],
                  ['Daily issuance (epoch 1)', `${compact(DAILY_ISSUANCE)} ${COIN.ticker}`],
                  ['Annual issuance (tail)', `${compact(ANNUAL_TAIL_ISSUANCE)} ${COIN.ticker}`],
                  [
                    'Issued in year one',
                    `${num(EMISSION.firstYearTotal)} ${COIN.ticker} (premine included)`,
                  ],
                  ['Total supply', 'unbounded; the tail never ends'],
                  ['Dev fund', EMISSION.devFund],
                  ['Founders reward', EMISSION.founderReward],
                  [
                    'Protocol ceiling',
                    `${num(EMISSION.protocolCeiling)} ${COIN.ticker} (CAmount bound, reached ~${EMISSION.protocolCeilingYears}y out)`,
                  ],
                  ['Smallest unit', `1 ${COIN.minorUnit} = 1e-${COIN.decimals} ${COIN.ticker}`],
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Networks</h2>
          <p>
            The magic bytes differ from Zcash on every network, so an {COIN.name} node and a Zcash
            node will drop each other&rsquo;s messages rather than half-connect.
          </p>
        </div>
        <div className="panel">
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>Network</th>
                  <th>Magic</th>
                  <th>P2P port</th>
                  <th>RPC port</th>
                  <th>Transparent</th>
                  <th>Sapling HRP</th>
                  <th>Flag</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(NETWORKS).map(([key, n]) => (
                  <tr key={key}>
                    <td style={{ color: 'var(--text)' }}>{n.label}</td>
                    <td className="mono">
                      {n.magic} <span className="muted">&ldquo;{n.magicAscii}&rdquo;</span>
                    </td>
                    <td className="num">{n.p2pPort}</td>
                    <td className="num">{n.rpcPort}</td>
                    <td className="mono">
                      {n.transparentPrefixes[0]}… / {n.transparentPrefixes[1]}…
                    </td>
                    <td className="mono">{n.saplingHrp}</td>
                    <td className="mono">{n.dataDirFlag || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Address and key formats</h2>
          <p>
            Transparent addresses are Base58Check with prefixes chosen so the first two characters
            are always the same. Shielded addresses use Bech32 with an {COIN.name}-specific human
            readable part, so a Zcash wallet will refuse them outright instead of silently
            misinterpreting them.
          </p>
        </div>
        <div className="grid grid-2">
          <div className="panel">
            <div className="panel-head">
              <h3>Mainnet</h3>
            </div>
            <div className="panel-body">
              <SpecList
                items={[
                  ['Transparent P2PKH', 'a1…'],
                  ['Transparent P2SH', 'a3…'],
                  ['Sapling payment', `${KEYS.saplingPaymentAddress}1…`],
                  ['Sapling full viewing key', `${KEYS.saplingFullViewingKey}1…`],
                  ['Sapling incoming viewing key', `${KEYS.saplingIncomingViewingKey}1…`],
                  ['Sapling extended FVK', `${KEYS.saplingExtendedFvk}1…`],
                  ['Sapling extended spending key', KEYS.saplingExtendedSpendKey],
                  ['TEX address', `${KEYS.texAddress}1…`],
                  ['BIP 44 coin type', KEYS.bip44CoinType],
                ]}
              />
            </div>
          </div>
          <div className="panel">
            <div className="panel-head">
              <h3>Testnet</h3>
            </div>
            <div className="panel-body">
              <SpecList
                items={[
                  ['Transparent P2PKH', 'am…'],
                  ['Transparent P2SH', 'a2…'],
                  ['Sapling payment', 'atestsapling1…'],
                  ['Sapling full viewing key', 'aviewtestsapling1…'],
                  ['Sapling extended FVK', 'axviewtestsapling1…'],
                  ['Sapling extended spending key', 'anon-secret-extended-key-test'],
                  ['TEX address', 'atextest1…'],
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="upgrades">
        <div className="section-head">
          <h2>Network upgrades</h2>
          <p>
            {COIN.name} does not replay Zcash&rsquo;s eight-year activation schedule. Every upgrade
            through NU6.2 is <code>ALWAYS_ACTIVE</code>, so the chain runs the full modern protocol
            from block zero: Orchard, unified addresses, shielded coinbase and{' '}
            {duration(CONSENSUS.blockSpacing)} blocks are all there on day one.
          </p>
        </div>

        <div className="panel">
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>Upgrade</th>
                  <th>Active from</th>
                  <th style={{ textAlign: 'right' }}>Protocol version</th>
                  <th>Brings</th>
                </tr>
              </thead>
              <tbody>
                {UPGRADES.map((u) => (
                  <tr key={u.name}>
                    <td style={{ color: 'var(--text)' }}>{u.name}</td>
                    <td>
                      <span className="badge mint">genesis</span>
                    </td>
                    <td className="num">{u.protocol}</td>
                    <td style={{ whiteSpace: 'normal' }}>{UPGRADE_NOTES[u.name]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" id="rpc">
        <div className="section-head">
          <h2>Node RPC</h2>
          <p>
            The node exposes the standard Zcash JSON-RPC interface. This explorer is a thin,
            read-only proxy in front of exactly these calls.
          </p>
        </div>
        <div className="grid grid-2">
          <CodeBlock title="zcash.conf" code={RPC_SNIPPET} />
          <CodeBlock title="bash" code={CLI_SNIPPET} />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Seed nodes</h2>
        </div>
        <Notice title="One seed, given by hand">
          <p>
            Both <code>vSeeds</code> and <code>vFixedSeeds</code> are still empty in the source, so
            a fresh node has nowhere to bootstrap from on its own. Point it at the launch node
            explicitly, either in <code>zcash.conf</code> or on the command line:
          </p>
          <CodeBlock title="zcash.conf" code={`addnode=${RELEASE.seedNode}`} />
          <p>
            DNS seeds will replace this once there is more than one node worth resolving to.
          </p>
        </Notice>
      </section>
    </div>
  )
}

const UPGRADE_NOTES: Record<string, string> = {
  Sprout: 'The original shielded pool and the JoinSplit circuit.',
  Overwinter: 'Transaction expiry, versioned transaction format, replay protection.',
  Sapling: 'The efficient shielded pool: fast proofs, hardware-wallet viable.',
  Blossom: 'Sets the block interval to 75 s, half of Zcash\u2019s original 150 s.',
  Heartwood: 'Shielded coinbase, so miners can be paid directly into a shielded address.',
  Canopy: 'Deprecates Sprout and restructures the funding mechanism Anoncoin removed.',
  NU5: 'The Orchard pool and unified addresses.',
  NU6: 'Funding stream changes upstream; no effect on Anoncoin, which has none.',
  'NU6.1': 'Lockbox disbursement machinery upstream; removed from Anoncoin.',
  'NU6.2': 'Consensus maintenance carried over from upstream.',
}
