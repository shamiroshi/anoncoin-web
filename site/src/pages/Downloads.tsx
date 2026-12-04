import { Link } from 'react-router-dom'
import { COIN, LAUNCH, RELEASE, SOURCE, UPSTREAM } from '../chain'
import { CodeBlock, Notice } from '../components/ui'

const VERIFY = `curl -LO ${RELEASE.url}
echo "${RELEASE.sha256}  anoncoin-latest-linux-x86_64.tar.gz" | sha256sum -c -

tar xzf anoncoin-latest-linux-x86_64.tar.gz
cd ${RELEASE.filename.replace('.tar.gz', '')}
./bin/zcashd --version`

const DEPS = `sudo apt-get update
sudo apt-get install -y \\
  build-essential pkg-config libc6-dev m4 g++-multilib \\
  autoconf libtool ncurses-dev unzip git python3 python3-zmq \\
  zlib1g-dev curl bsdmainutils automake cmake ca-certificates \\
  libssl-dev

# Rust is required; the tree pins its own toolchain via rust-toolchain.toml
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
source "$HOME/.cargo/env"`

const BUILD = `git clone ${SOURCE.nodeClone} anoncoin
cd anoncoin

# Builds every dependency from source into depends/, then the node itself.
# Expect 1-3 hours on a laptop and a good deal longer on a small VPS.
# Use -j3 or lower if the machine has under 8 GB of RAM: the link step is
# the memory peak and the OOM killer will take it otherwise.
./zcutil/build.sh -j$(nproc)

./src/zcashd --version`

const RUN = `# Minimal ~/.zcash/zcash.conf
rpcuser=anon
rpcpassword=$(head -c 32 /dev/urandom | base64)

# Start it
./src/zcashd -daemon

# Follow along
tail -f ~/.zcash/debug.log
./src/zcash-cli getblockchaininfo`

const PLATFORMS = [
  {
    name: 'Linux x86-64',
    detail: 'Primary target. A prebuilt archive is published above; it also builds cleanly on Debian and Ubuntu with the package set below.',
    status: 'Binary available',
    supported: true,
  },
  {
    name: 'macOS',
    detail: 'Upstream zcashd supports Apple Silicon and Intel via the same depends system.',
    status: 'Build from source',
    supported: true,
  },
  {
    name: 'Windows',
    detail: 'No native build. Use WSL2 with an Ubuntu image, or cross-compile from Linux.',
    status: 'Via WSL2',
    supported: true,
  },
  {
    name: 'ARM64 / Raspberry Pi',
    detail: 'Untested on this fork. The node needs several GB of RAM to build and to mine.',
    status: 'Untested',
    supported: false,
  },
]

export function Downloads() {
  return (
    <div className="wrap">
      <div className="eyebrow">Downloads</div>
      <h1>Get the node</h1>
      <p className="lede" style={{ marginTop: '0.8rem' }}>
        One program does everything: full node, wallet, and Equihash miner. {COIN.name} is a fork of{' '}
        {UPSTREAM.base} with {UPSTREAM.patchCount} consensus patches on top of commit{' '}
        <code>{UPSTREAM.baseCommit}</code>.
      </p>

      <section className="section" style={{ marginTop: '2.2rem' }}>
        <div className="panel">
          <div className="panel-body" style={{ padding: 'clamp(1.5rem, 4vw, 2.2rem)' }}>
            <div className="eyebrow">Latest release</div>
            <h2 style={{ marginBottom: '0.6rem' }}>
              {COIN.name} {RELEASE.version} &mdash; {RELEASE.platform}
            </h2>
            <p>
              A single archive containing <code>bin/zcashd</code> and <code>bin/zcash-cli</code>,
              built from commit <code>{RELEASE.commit}</code>. About {RELEASE.sizeMb}&nbsp;MB. There
              are no proving parameters to fetch.
            </p>
            <div className="row" style={{ marginTop: '1.2rem' }}>
              <a className="btn btn-primary" href={RELEASE.url}>
                Download for Linux x86-64
              </a>
              <Link className="btn btn-ghost" to="/docs/install">
                Installation guide
              </Link>
            </div>
            <p style={{ fontSize: '0.88rem', marginTop: '1.2rem', marginBottom: '0.5rem' }}>
              Verify the archive before you run it. The checksum below is the one published with
              this build:
            </p>
            <CodeBlock title="bash" code={VERIFY} />
          </div>
        </div>
      </section>

      <section className="section">
        <Notice title="This is an early network">
          <p>{LAUNCH.summary}</p>
          <p>
            The emission schedule changed before {RELEASE.version}, so anything built from an
            earlier commit enforces subsidy rules the network no longer follows and will reject the
            live chain. If you downloaded {COIN.name} 0.1.0, replace it; there is no upgrade path
            other than the new binary.
          </p>
          <p>
            These binaries are not signed yet, so the checksum is the only thing vouching for them.
            If you would rather not trust a build you did not make, the source instructions below
            produce the same program. Treat any {COIN.name} executable you find anywhere else as
            malware.
          </p>
        </Notice>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Platform support</h2>
        </div>
        <div className="panel">
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Notes</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {PLATFORMS.map((p) => (
                  <tr key={p.name}>
                    <td className="mono" style={{ color: 'var(--text)' }}>
                      {p.name}
                    </td>
                    <td style={{ whiteSpace: 'normal', minWidth: '22rem' }}>{p.detail}</td>
                    <td>
                      <span className={`badge${p.supported ? ' mint' : ''}`}>{p.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" id="source">
        <div className="section-head">
          <div className="eyebrow">Build from source</div>
          <h2>Three commands and some patience</h2>
          <p>
            The build is hermetic: <code>zcutil/build.sh</code> compiles Boost, BerkeleyDB,
            libsodium, Rust crates and the rest into <code>depends/</code> before touching the node
            itself. Nothing is pulled from system libraries, which is why it takes a while and why
            the result is reproducible.
          </p>
        </div>

        <ol className="steps">
          <li>
            <h3>Install host tooling</h3>
            <p>Debian or Ubuntu. These are build tools only; libraries are compiled by the tree.</p>
            <CodeBlock title="bash" code={DEPS} />
          </li>
          <li>
            <h3>Clone and build</h3>
            <p>
              Budget at least 8 GB of RAM or add swap. The linker is the peak, and a 4 GB box needs{' '}
              <code>-j3</code> or lower to survive it.
            </p>
            <CodeBlock title="bash" code={BUILD} />
          </li>
          <li>
            <h3>Configure and run</h3>
            <p>
              The node refuses to start without an RPC password. Generate a random one rather than
              inventing it.
            </p>
            <CodeBlock title="bash" code={RUN} />
          </li>
        </ol>
      </section>

      <section className="section">
        <div className="grid grid-2">
          <div className="card">
            <h3>What you get</h3>
            <p style={{ fontSize: '0.92rem', marginBottom: '0.7rem' }}>
              The build produces three executables in <code>src/</code>:
            </p>
            <ul style={{ color: 'var(--text-dim)', fontSize: '0.92rem', paddingLeft: '1.1rem', margin: 0 }}>
              <li>
                <code>zcashd</code> &mdash; the full node, wallet, and miner
              </li>
              <li>
                <code>zcash-cli</code> &mdash; the JSON-RPC client
              </li>
              <li>
                <code>zcash-tx</code> &mdash; offline transaction construction
              </li>
            </ul>
            <p style={{ fontSize: '0.88rem', marginTop: '0.8rem', marginBottom: 0 }}>
              The upstream names are still in place; the {COIN.name} rebrand of the binaries, data
              directory and ticker string has not been done yet.
            </p>
          </div>

          <div className="card">
            <h3>Disk and memory</h3>
            <p style={{ fontSize: '0.92rem' }}>
              The source tree plus <code>depends/</code> build artifacts need roughly 15 GB. There
              are no proving parameters to download &mdash; Sapling and Orchard keys are compiled
              into the binary. Chain data starts near zero and grows with the network. Mining
              Equihash (144,5) wants about 2.5 GB of memory per solver instance, which is the real
              constraint on how many you can run.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="panel">
          <div className="panel-body" style={{ padding: 'clamp(1.5rem, 4vw, 2.2rem)' }}>
            <h2 style={{ marginBottom: '0.6rem' }}>Built it. Now what?</h2>
            <p>
              Point the node at the network and turn the miner on, or read the full parameter set
              first.
            </p>
            <div className="row" style={{ marginTop: '1.2rem' }}>
              <Link className="btn btn-primary" to="/mining">
                Mining guide
              </Link>
              <Link className="btn btn-ghost" to="/network">
                Network parameters
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
