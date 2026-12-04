import { Link } from 'react-router-dom'
import {
  ANNUAL_TAIL_ISSUANCE,
  BLOCKS_PER_DAY,
  COIN,
  CONSENSUS,
  DAILY_ISSUANCE,
  EMISSION,
  KEYS,
  NETWORKS,
  UPGRADES,
  UPSTREAM,
} from '../../chain'
import { compact, num } from '../../format'
import { Notice } from '../../components/ui'

export function DocsProtocol() {
  return (
    <article className="prose">
      <div className="eyebrow">Reference</div>
      <h1>Protocol</h1>
      <p className="lede">
        The consensus-critical parameters, as they are written in the node&rsquo;s source. Changing
        any of these changes which blocks are valid, so they are fixed for the life of the chain
        unless the network agrees otherwise.
      </p>

      <h2>Proof of work</h2>
      <div className="table-scroll">
        <table className="data">
          <tbody>
            <tr>
              <td>Algorithm</td>
              <td className="mono">
                Equihash (n={CONSENSUS.equihashN}, k={CONSENSUS.equihashK})
              </td>
            </tr>
            <tr>
              <td>Solution size</td>
              <td className="mono">100 bytes</td>
            </tr>
            <tr>
              <td>Memory per solver</td>
              <td className="mono">~2.5 GB</td>
            </tr>
            <tr>
              <td>Block spacing</td>
              <td className="mono">{CONSENSUS.blockSpacing} seconds</td>
            </tr>
            <tr>
              <td>Retarget</td>
              <td className="mono">
                every block, {CONSENSUS.powAveragingWindow}-block average
              </td>
            </tr>
            <tr>
              <td>Max adjustment</td>
              <td className="mono">
                +{CONSENSUS.powMaxAdjustUp}% / &minus;{CONSENSUS.powMaxAdjustDown}% per block
              </td>
            </tr>
            <tr>
              <td>Minimum difficulty (powLimit)</td>
              <td className="mono" style={{ wordBreak: 'break-all' }}>
                {CONSENSUS.powLimit}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Difficulty uses the DigiShield-style algorithm Zcash uses: the average solve time over the
        last {CONSENSUS.powAveragingWindow} blocks is compared with the target and the difficulty is
        nudged, with the per-step cap stopping a hashrate spike or collapse from stalling the chain.
      </p>

      <Notice title="Why the minimum difficulty is low">
        <p>
          Zcash sets its floor at <code>0007ffff&hellip;</code>, which under Equihash (144,5) works
          out to roughly 8,192 solutions per block &mdash; on the order of nineteen CPU-core-hours.
          A chain with no hashrate on launch day cannot produce blocks at that floor, so{' '}
          {COIN.name} uses the easiest floor the retargeting algorithm allows (the averaging window
          requires <code>maxUint / powLimit &ge; {CONSENSUS.powAveragingWindow}</code>). That is
          about 32 solutions per block, low enough for one ordinary machine to keep the chain
          moving. It is a floor, not a target: difficulty rises above it as soon as real hashrate
          arrives.
        </p>
      </Notice>

      <h2>Emission</h2>
      <p>
        The subsidy is front-loaded. It halves {EMISSION.epochCount} times over epochs of{' '}
        {num(EMISSION.epochLength)} blocks each &mdash; {Math.round(EMISSION.epochLength * CONSENSUS.blockSpacing / 86_400)}{' '}
        days apiece, so the decay finishes a little under a year after launch &mdash; and then pays
        a flat {num(EMISSION.tailReward)} {COIN.ticker} per block for ever. There is no sixth
        halving.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Epoch</th>
              <th>Height range</th>
              <th>Reward per block</th>
            </tr>
          </thead>
          <tbody>
            {EMISSION.epochs.map((e) => (
              <tr key={e.epoch}>
                <td>{e.epoch}</td>
                <td className="mono">
                  {num(e.fromHeight)} &ndash; {num(e.toHeight)}
                </td>
                <td className="mono">
                  {num(e.reward)} {COIN.ticker}
                </td>
              </tr>
            ))}
            <tr>
              <td>tail</td>
              <td className="mono">{num(EMISSION.tailHeight)} and after, for ever</td>
              <td className="mono">
                {num(EMISSION.tailReward)} {COIN.ticker}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="table-scroll">
        <table className="data">
          <tbody>
            <tr>
              <td>Miner&rsquo;s share</td>
              <td className="mono">100%</td>
            </tr>
            <tr>
              <td>Dev fund / founders reward</td>
              <td className="mono">none</td>
            </tr>
            <tr>
              <td>Premine</td>
              <td className="mono">
                {num(EMISSION.premine)} {COIN.ticker} at block {EMISSION.premineHeight}
              </td>
            </tr>
            <tr>
              <td>Slow start</td>
              <td className="mono">none</td>
            </tr>
            <tr>
              <td>Epoch length</td>
              <td className="mono">{num(EMISSION.epochLength)} blocks (~73 days)</td>
            </tr>
            <tr>
              <td>First halving</td>
              <td className="mono">block {num(EMISSION.epochLength)}</td>
            </tr>
            <tr>
              <td>Total supply</td>
              <td className="mono">unbounded (the tail never ends)</td>
            </tr>
            <tr>
              <td>Issued in year one</td>
              <td className="mono">
                {num(EMISSION.firstYearTotal)} {COIN.ticker} (including the premine)
              </td>
            </tr>
            <tr>
              <td>Issuance in epoch 1</td>
              <td className="mono">
                {compact(DAILY_ISSUANCE)} {COIN.ticker}/day ({num(BLOCKS_PER_DAY)} blocks)
              </td>
            </tr>
            <tr>
              <td>Issuance in the tail</td>
              <td className="mono">
                {compact(ANNUAL_TAIL_ISSUANCE)} {COIN.ticker}/year
              </td>
            </tr>
            <tr>
              <td>Smallest unit</td>
              <td className="mono">
                1 {COIN.minorUnit} = 10<sup>&minus;{COIN.decimals}</sup> {COIN.ticker}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        There is no maximum supply, because the tail never decays. The five epochs issue{' '}
        {num(EMISSION.firstYearSubsidy)} {COIN.ticker} between them, the premine adds{' '}
        {num(EMISSION.premine)} {COIN.ticker} at block {EMISSION.premineHeight}, and from block{' '}
        {num(EMISSION.tailHeight)} onward issuance continues at about{' '}
        {compact(ANNUAL_TAIL_ISSUANCE)} {COIN.ticker} a year indefinitely.
      </p>
      <Notice title="MAX_MONEY is a deadline, not a cap">
        <p>
          The node tracks chain supply in a signed 64-bit count of {COIN.minorUnit}, so the largest
          representable supply is about 92.23 billion {COIN.ticker}.{' '}
          <code>MAX_MONEY</code> is set just below that, at {num(EMISSION.protocolCeiling)}{' '}
          {COIN.ticker}. Because the tail is perpetual the chain will actually reach that ceiling,
          roughly {EMISSION.protocolCeilingYears} years after launch, and the network will need a
          hard fork before then to raise it or to widen the amount type.
        </p>
      </Notice>

      <h2>Network identity</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Network</th>
              <th>Magic</th>
              <th>P2P</th>
              <th>RPC</th>
              <th>Transparent</th>
              <th>Sapling HRP</th>
            </tr>
          </thead>
          <tbody>
            {(['mainnet', 'testnet', 'regtest'] as const).map((key) => {
              const n = NETWORKS[key]
              return (
                <tr key={key}>
                  <td>{n.label}</td>
                  <td className="mono">
                    {n.magic} &ldquo;{n.magicAscii}&rdquo;
                  </td>
                  <td className="mono">{n.p2pPort}</td>
                  <td className="mono">{n.rpcPort}</td>
                  <td className="mono">{n.transparentPrefixes.join(' / ')}</td>
                  <td className="mono">{n.saplingHrp}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p>
        The message magic differs from Zcash&rsquo;s <code>0x24e92764</code>, so the two networks
        cannot accidentally talk to each other: a Zcash node and an {COIN.name} node will not even
        complete a handshake.
      </p>

      <h2>Key and address prefixes</h2>
      <div className="table-scroll">
        <table className="data">
          <tbody>
            <tr>
              <td>BIP44 coin type</td>
              <td className="mono">{KEYS.bip44CoinType}</td>
            </tr>
            <tr>
              <td>Sapling payment address</td>
              <td className="mono">{KEYS.saplingPaymentAddress}</td>
            </tr>
            <tr>
              <td>Sapling full viewing key</td>
              <td className="mono">{KEYS.saplingFullViewingKey}</td>
            </tr>
            <tr>
              <td>Sapling incoming viewing key</td>
              <td className="mono">{KEYS.saplingIncomingViewingKey}</td>
            </tr>
            <tr>
              <td>Sapling extended FVK</td>
              <td className="mono">{KEYS.saplingExtendedFvk}</td>
            </tr>
            <tr>
              <td>Sapling extended spending key</td>
              <td className="mono">{KEYS.saplingExtendedSpendKey}</td>
            </tr>
            <tr>
              <td>TEX address</td>
              <td className="mono">{KEYS.texAddress}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Network upgrades</h2>
      <p>
        Zcash activated these over eight years. {COIN.name} switches all of them on at genesis, so
        the chain runs the current protocol from block zero rather than replaying history it never
        had.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Upgrade</th>
              <th>Protocol version</th>
              <th>Active from</th>
            </tr>
          </thead>
          <tbody>
            {UPGRADES.map((u) => (
              <tr key={u.name}>
                <td>{u.name}</td>
                <td className="mono">{u.protocol}</td>
                <td className="mono">genesis</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Shielded pools</h2>
      <p>
        All three of Zcash&rsquo;s shielded pools are present and active from genesis:{' '}
        {CONSENSUS.shieldedPools.join(', ')}. Sprout exists only because the code does; there is no
        reason to use it. New funds should live in Orchard, which is what a unified address
        prefers.
      </p>
      <p>
        The proving and verifying parameters for Sapling and Orchard are compiled into the binary,
        so there is no parameter download step &mdash; unlike older Zcash releases, where{' '}
        <code>fetch-params.sh</code> pulled several hundred megabytes before the node would run.
      </p>

      <h2>Relationship to Zcash</h2>
      <p>
        {COIN.name} is {UPSTREAM.base} at commit <code>{UPSTREAM.baseCommit}</code> with a small
        number of consensus patches on top. The cryptography is untouched. What changed is the
        proof-of-work parameters, the emission schedule, the removal of the dev fund and founders
        reward, the network identity and address prefixes, and the activation heights.
      </p>
      <p>
        That inheritance cuts both ways. {COIN.name} gets a decade of reviewed zero-knowledge
        engineering for free, and it also inherits any bug in it. The modifications themselves have
        not been audited.
      </p>

      <h2>Next</h2>
      <p>
        The <Link to="/docs/rpc">RPC reference</Link> shows how to read these values out of a
        running node, and <Link to="/network">Network</Link> shows them live.
      </p>
    </article>
  )
}
