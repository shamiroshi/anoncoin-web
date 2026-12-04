import { Link } from 'react-router-dom'
import { NETWORKS, RELEASE } from '../../chain'
import { CodeBlock, Notice } from '../../components/ui'

const CONF = `# Linux:   ~/.zcash/zcash.conf
# macOS:   ~/Library/Application Support/Zcash/zcash.conf
# Windows: %APPDATA%\\Zcash\\zcash.conf

# --- RPC: how zcash-cli talks to the node ---
rpcuser=anon
rpcpassword=PUT-A-LONG-RANDOM-STRING-HERE
rpcport=${NETWORKS.mainnet.rpcPort}

# --- peer-to-peer ---
listen=1
port=${NETWORKS.mainnet.p2pPort}

# There are no DNS seeds yet, so the first peer has to be given by hand.
addnode=${RELEASE.seedNode}

# --- housekeeping ---
txindex=1          # needed to look up any transaction by id
logtimestamps=1`

const START = `# Start in the background
./src/zcashd -daemon

# Is it alive?
./src/zcash-cli getinfo
./src/zcash-cli getblockchaininfo

# Follow the log
tail -f ~/.zcash/debug.log

# Stop it cleanly -- never kill -9 a syncing node
./src/zcash-cli stop`

const GENPASS = `printf 'rpcuser=anon\\nrpcpassword=%s\\n' "$(head -c 32 /dev/urandom | base64)" \\
  >> ~/.zcash/zcash.conf`

const SYSTEMD = `[Unit]
Description=Anoncoin full node
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
User=anoncoin
Group=anoncoin
ExecStart=/opt/anoncoin/zcashd -daemon -datadir=/var/lib/anoncoin
ExecStop=/opt/anoncoin/zcash-cli -datadir=/var/lib/anoncoin stop
PIDFile=/var/lib/anoncoin/zcashd.pid
Restart=on-failure
RestartSec=30
TimeoutStopSec=300

# The node needs none of these
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/anoncoin

[Install]
WantedBy=multi-user.target`

const FIREWALL = `# Let peers in
sudo ufw allow ${NETWORKS.mainnet.p2pPort}/tcp comment 'Anoncoin P2P'

# Do NOT open the RPC port. Reach it over an SSH tunnel instead:
ssh -N -L ${NETWORKS.mainnet.rpcPort}:127.0.0.1:${NETWORKS.mainnet.rpcPort} user@your-node`

export function DocsRunNode() {
  return (
    <article className="prose">
      <div className="eyebrow">Run a node</div>
      <h1>Running a full node</h1>
      <p className="lede">
        A full node validates every block and transaction for itself, which is the only way to know
        the rules are being followed rather than taking somebody&rsquo;s word for it.
      </p>

      <h2>Configuration</h2>
      <p>
        The node reads <code>zcash.conf</code> from its data directory at startup. Command-line
        flags override it, and every option can be given either way. A workable starting point:
      </p>
      <CodeBlock title="zcash.conf" code={CONF} />
      <p>
        The node refuses to start without an RPC password. Generate one rather than inventing it:
      </p>
      <CodeBlock title="bash" code={GENPASS} />

      <Notice title="The RPC port is the keys to the wallet">
        <p>
          Anything that can reach the RPC port and authenticate can spend everything in the wallet.
          Keep it bound to localhost, which is the default, and never set{' '}
          <code>rpcallowip</code> unless you can explain exactly why. If you need remote access,
          tunnel it over SSH &mdash; the example is further down.
        </p>
      </Notice>

      <h2>Starting and stopping</h2>
      <CodeBlock title="bash" code={START} />
      <p>
        Always stop with <code>zcash-cli stop</code>. The node flushes its chainstate on the way
        out, and killing it mid-write means a reindex on the next start, which is slow.
      </p>

      <h2>The data directory</h2>
      <p>
        Everything lives in one directory &mdash; <code>~/.zcash</code> on Linux. Testnet and
        regtest get their own subdirectories, so the three networks never collide.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Path</th>
              <th>What it is</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">zcash.conf</td>
              <td style={{ whiteSpace: 'normal' }}>Configuration, read once at startup.</td>
            </tr>
            <tr>
              <td className="mono">wallet.dat</td>
              <td style={{ whiteSpace: 'normal' }}>
                Your keys. This is the only file that is irreplaceable &mdash; everything else can
                be resynced from the network.
              </td>
            </tr>
            <tr>
              <td className="mono">blocks/, chainstate/</td>
              <td style={{ whiteSpace: 'normal' }}>
                The chain and the UTXO set. Safe to delete; the node will resync.
              </td>
            </tr>
            <tr>
              <td className="mono">debug.log</td>
              <td style={{ whiteSpace: 'normal' }}>
                Everything the node has to say. The first place to look when something is wrong.
              </td>
            </tr>
            <tr>
              <td className="mono">peers.dat</td>
              <td style={{ whiteSpace: 'normal' }}>Known peer addresses, so restarts reconnect fast.</td>
            </tr>
            <tr>
              <td className="mono">testnet3/, regtest/</td>
              <td style={{ whiteSpace: 'normal' }}>
                The same layout again, for <code>-testnet</code> and <code>-regtest</code>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Networks</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Network</th>
              <th>Flag</th>
              <th>P2P</th>
              <th>RPC</th>
            </tr>
          </thead>
          <tbody>
            {(['mainnet', 'testnet', 'regtest'] as const).map((key) => {
              const n = NETWORKS[key]
              return (
                <tr key={key}>
                  <td>{n.label}</td>
                  <td className="mono">{n.dataDirFlag || '(default)'}</td>
                  <td className="mono">{n.p2pPort}</td>
                  <td className="mono">{n.rpcPort}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p>
        Use <code>-regtest</code> for development: it gives you a private chain where you mine
        blocks on demand with <code>generate</code>, so nothing takes 75 seconds and nothing costs
        anything.
      </p>

      <h2>Firewall</h2>
      <p>
        Open the P2P port so other nodes can reach you. Leave the RPC port closed &mdash; there is
        no good reason to expose it to the internet.
      </p>
      <CodeBlock title="bash" code={FIREWALL} />

      <h2>Running it as a service</h2>
      <p>
        For a node that should come back after a reboot, run it under systemd as its own
        unprivileged user. This unit keeps the node off everything it does not need:
      </p>
      <CodeBlock title="/etc/systemd/system/anoncoind.service" code={SYSTEMD} />
      <p>
        Then <code>systemctl enable --now anoncoind</code>, and{' '}
        <code>journalctl -u anoncoind -f</code> to watch it.
      </p>

      <h2>Next</h2>
      <p>
        Set up a wallet in <Link to="/docs/wallet">Wallet</Link>, start{' '}
        <Link to="/docs/mining">mining</Link>, or read the{' '}
        <Link to="/docs/rpc">RPC reference</Link> for what else the node can be asked to do.
      </p>
    </article>
  )
}
