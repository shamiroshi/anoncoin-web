import { Link } from 'react-router-dom'
import { COIN, RELEASE, SOURCE, UPSTREAM } from '../../chain'
import { CodeBlock, Notice } from '../../components/ui'

const DEPS = `sudo apt-get update
sudo apt-get install -y \\
  build-essential pkg-config libc6-dev m4 g++-multilib \\
  autoconf libtool ncurses-dev unzip git python3 python3-zmq \\
  zlib1g-dev curl bsdmainutils automake cmake ca-certificates \\
  libssl-dev`

const BUILD = `git clone ${SOURCE.nodeClone} anoncoin
cd anoncoin

# Builds every dependency into depends/, then the node itself.
# The first build takes 1-3 hours; later ones are minutes.
./zcutil/build.sh -j$(nproc)

./src/zcashd --version`

const VERIFY = `curl -LO ${RELEASE.url}
echo "${RELEASE.sha256}  anoncoin-latest-linux-x86_64.tar.gz" | sha256sum -c -`

export function DocsInstall() {
  return (
    <article className="prose">
      <div className="eyebrow">Install</div>
      <h1>Install a node</h1>
      <p className="lede">
        One program is the full node, the wallet and the miner. There is nothing else to install.
      </p>

      <h2>Option 1: prebuilt Linux binary</h2>
      <p>
        The fastest route on x86-64 Linux. The archive contains <code>zcashd</code> and{' '}
        <code>zcash-cli</code>, statically linked against their dependencies, so there is nothing
        to install around them.
      </p>
      <p>
        Grab it from the <Link to="/downloads">downloads page</Link>, which also publishes the
        SHA-256 of every file. Always check it:
      </p>
      <CodeBlock title="bash" code={VERIFY} />
      <Notice title="These builds are not reproducible yet">
        <p>
          The published binaries are compiled on the project&rsquo;s own machine, and you are
          trusting that machine when you run them. That is a real trust assumption, and the way to
          avoid it is to build from source yourself &mdash; which is the option below, and which
          anyone running meaningful value should take.
        </p>
      </Notice>

      <h2>Option 2: build from source</h2>
      <p>
        Works on Linux and macOS, and on Windows through WSL2. The build is hermetic:{' '}
        <code>zcutil/build.sh</code> compiles Boost, BerkeleyDB, libsodium, the Rust crates and
        everything else into <code>depends/</code> before touching the node. Nothing comes from
        system libraries, which is why it takes a while and why the result is predictable.
      </p>

      <h3>1. Host tooling</h3>
      <p>
        Debian or Ubuntu. These are build tools only &mdash; the libraries themselves are compiled
        by the tree. The Rust toolchain is downloaded and pinned by the build, so do not install
        one yourself.
      </p>
      <CodeBlock title="bash" code={DEPS} />

      <h3>2. Clone and build</h3>
      <p>
        Budget 8&nbsp;GB of RAM or add swap. Linking is the memory peak, and a 4&nbsp;GB machine
        needs <code>-j3</code> or lower to get through it without the OOM killer stepping in. The
        source plus build artifacts need roughly 15&nbsp;GB of disk.
      </p>
      <CodeBlock title="bash" code={BUILD} />

      <h3>3. What you get</h3>
      <p>
        Three executables land in <code>src/</code>:
      </p>
      <ul>
        <li>
          <code>zcashd</code> &mdash; the full node, wallet and miner
        </li>
        <li>
          <code>zcash-cli</code> &mdash; the JSON-RPC client you drive it with
        </li>
        <li>
          <code>zcash-tx</code> &mdash; offline transaction construction
        </li>
      </ul>
      <p>
        The names are still the upstream ones. {COIN.name} is a fork of {UPSTREAM.base} and the
        rebrand of the executables, the data directory and the ticker string has not been done, so
        the node stores its data in <code>~/.zcash</code> and reads <code>zcash.conf</code>. It runs{' '}
        {COIN.name} consensus rules regardless of what the files are called.
      </p>

      <Notice title="You do not need to fetch proving parameters">
        <p>
          Guides for older Zcash releases tell you to run <code>zcutil/fetch-params.sh</code> and
          wait for an 800&nbsp;MB download. That is obsolete here: the Sapling and Orchard
          parameters are compiled into the binary, and the script downloads nothing. If you run it,
          it will simply tell you so.
        </p>
      </Notice>

      <h2>Platform notes</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Platform</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">Linux x86-64</td>
              <td>
                <span className="badge mint">Supported</span>
              </td>
              <td style={{ whiteSpace: 'normal' }}>
                The primary target. Prebuilt binaries and source builds both tested here.
              </td>
            </tr>
            <tr>
              <td className="mono">macOS</td>
              <td>
                <span className="badge">Source only</span>
              </td>
              <td style={{ whiteSpace: 'normal' }}>
                Upstream supports Apple Silicon and Intel through the same depends system. Not
                tested on this fork.
              </td>
            </tr>
            <tr>
              <td className="mono">Windows</td>
              <td>
                <span className="badge">Via WSL2</span>
              </td>
              <td style={{ whiteSpace: 'normal' }}>
                No native build. Install WSL2 with Ubuntu and follow the Linux instructions inside
                it.
              </td>
            </tr>
            <tr>
              <td className="mono">ARM64 / Raspberry Pi</td>
              <td>
                <span className="badge rose">Untested</span>
              </td>
              <td style={{ whiteSpace: 'normal' }}>
                Should build, but mining needs about 2.5&nbsp;GB per solver instance, which rules
                out the smaller boards.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Next</h2>
      <p>
        Configure it and get it talking to the network in <Link to="/docs/node">Run a node</Link>,
        or go straight to <Link to="/docs/mining">Mining</Link>.
      </p>
    </article>
  )
}
