import { Link } from 'react-router-dom'
import { COIN, KEYS, NETWORKS } from '../../chain'
import { CodeBlock, Notice } from '../../components/ui'

const NEWACCOUNT = `# Create an account (a key tree, not an address)
./src/zcash-cli z_getnewaccount

# Ask it for an address. This returns a unified address, which bundles
# an Orchard receiver, a Sapling receiver and a transparent receiver.
./src/zcash-cli z_getaddressforaccount 0

# Just a transparent address, if something only accepts those
./src/zcash-cli getnewaddress`

const BALANCE = `# Per account, with the confirmation count you want to trust
./src/zcash-cli z_getbalanceforaccount 0
./src/zcash-cli z_getbalanceforaccount 0 1   # include 1-confirmation funds

# Everything the wallet can see, split by pool
./src/zcash-cli z_gettotalbalance

# What can I spend from this specific address?
./src/zcash-cli z_getbalance "<address>"`

const SEND = `# Send from an account to one or more recipients.
# Amounts are in ANON, as decimal strings.
./src/zcash-cli z_sendmany "ANY_TADDR" \\
  '[{"address":"<recipient>","amount":0.5}]'

# z_sendmany is asynchronous: it returns an operation id.
./src/zcash-cli z_getoperationstatus '["opid-..."]'
./src/zcash-cli z_getoperationresult '["opid-..."]'`

const MEMO = `./src/zcash-cli z_sendmany "ANY_TADDR" \\
  '[{"address":"<shielded address>","amount":0.1,"memo":"48656c6c6f"}]'`

const BACKUP = `# With the node stopped, copy the wallet file
cp ~/.zcash/wallet.dat /secure/place/wallet-$(date +%F).dat

# Or, with the node running, let it write a consistent copy
./src/zcash-cli backupwallet anoncoin-backup

# Export the keys as text (treat this file like cash)
./src/zcash-cli z_exportwallet anoncoin-keys`

export function DocsWallet() {
  return (
    <article className="prose">
      <div className="eyebrow">Wallet</div>
      <h1>Holding and sending {COIN.ticker}</h1>
      <p className="lede">
        The node is the wallet. There is no separate application to install and, for now, no
        graphical one &mdash; everything here is driven through <code>zcash-cli</code>.
      </p>

      <h2>Transparent and shielded</h2>
      <p>
        {COIN.name} has two kinds of money, and the difference matters more than anything else on
        this page.
      </p>
      <p>
        <strong>Transparent</strong> funds work like Bitcoin: addresses, amounts and the links
        between them are permanently public. <strong>Shielded</strong> funds are held in a pool
        where amounts, addresses and the transaction graph are encrypted, and validity is proved
        with zero-knowledge proofs instead of by publishing the details.
      </p>
      <p>
        Both are real {COIN.ticker} and move freely between each other. But every move between the
        two is itself visible, so shielding coins after the fact reveals less than never having
        exposed them.
      </p>

      <h2>Address types</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Looks like</th>
              <th>Kind</th>
              <th>Privacy</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">{NETWORKS.mainnet.transparentPrefixes[0]}&hellip;</td>
              <td style={{ whiteSpace: 'normal' }}>Transparent, pay-to-public-key-hash</td>
              <td style={{ whiteSpace: 'normal' }}>None. Fully public.</td>
            </tr>
            <tr>
              <td className="mono">{NETWORKS.mainnet.transparentPrefixes[1]}&hellip;</td>
              <td style={{ whiteSpace: 'normal' }}>Transparent, pay-to-script-hash</td>
              <td style={{ whiteSpace: 'normal' }}>None. Fully public.</td>
            </tr>
            <tr>
              <td className="mono">{NETWORKS.mainnet.saplingHrp}1&hellip;</td>
              <td style={{ whiteSpace: 'normal' }}>Sapling shielded</td>
              <td style={{ whiteSpace: 'normal' }}>
                Amount, recipient and sender hidden. Widely supported.
              </td>
            </tr>
            <tr>
              <td className="mono">u1&hellip;</td>
              <td style={{ whiteSpace: 'normal' }}>Unified address</td>
              <td style={{ whiteSpace: 'normal' }}>
                Bundles several receivers; the sender uses the most private one it understands.
                Prefer this.
              </td>
            </tr>
            <tr>
              <td className="mono">{KEYS.texAddress}1&hellip;</td>
              <td style={{ whiteSpace: 'normal' }}>TEX address</td>
              <td style={{ whiteSpace: 'normal' }}>
                Transparent-only by construction, for exchanges that require it.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Accounts and addresses</h2>
      <p>
        Modern wallets are organised around <em>accounts</em> rather than loose keys. An account is
        a branch of the wallet&rsquo;s key tree; you ask it for addresses, and it can hand out as
        many as you want, all spendable by the same account.
      </p>
      <CodeBlock title="bash" code={NEWACCOUNT} />
      <p>
        Use a fresh address per sender when you can. Reusing one address lets anyone watching link
        all of its payments together.
      </p>

      <h2>Checking balances</h2>
      <CodeBlock title="bash" code={BALANCE} />
      <p>
        Mined coins are a special case: a coinbase output cannot be spent for 100 blocks, so newly
        mined {COIN.ticker} shows as immature until then.
      </p>

      <h2>Sending</h2>
      <p>
        <code>z_sendmany</code> is the one command that handles every combination of transparent
        and shielded, and it is asynchronous &mdash; building a shielded proof takes seconds, so it
        returns an operation id you poll.
      </p>
      <CodeBlock title="bash" code={SEND} />
      <p>
        The first argument is where funds come from: an account number, a specific address, or{' '}
        <code>ANY_TADDR</code> for any transparent funds in the wallet.
      </p>

      <h3>Memos</h3>
      <p>
        Shielded recipients can be sent an encrypted 512-byte memo, readable only by them. It is
        passed as hex:
      </p>
      <CodeBlock title="bash" code={MEMO} />

      <h2>Backups</h2>
      <Notice title="wallet.dat is the only thing you cannot replace">
        <p>
          Blocks and chainstate can always be resynced from the network. Your keys cannot. If{' '}
          <code>wallet.dat</code> is lost and you have no backup, the coins are gone permanently
          &mdash; there is nobody to appeal to.
        </p>
      </Notice>
      <CodeBlock title="bash" code={BACKUP} />
      <p>
        A backup taken today covers addresses that exist today. The wallet pre-generates a buffer
        of future keys, so a backup stays valid for a while after you make new addresses, but take
        a fresh one periodically regardless.
      </p>

      <h2>Encryption</h2>
      <p>
        <code>encryptwallet</code> encrypts the private keys at rest, and the node then needs{' '}
        <code>walletpassphrase</code> before it can spend. Two things to understand before using
        it: a forgotten passphrase is unrecoverable, and an encrypted wallet cannot mine or spend
        while locked.
      </p>

      <h2>Next</h2>
      <p>
        <Link to="/docs/mining">Mining</Link> covers paying block rewards into one of these
        addresses, and the <Link to="/docs/rpc">RPC reference</Link> lists the rest of the wallet
        calls.
      </p>
    </article>
  )
}
