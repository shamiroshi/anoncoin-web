# anoncoin-web

The website, block explorer and operations tooling for
[Anoncoin (ANON)](https://github.com/CondomFun/anoncoin), a zcashd fork whose mainnet is live at
<https://anoncoin.netlify.app>.

The node itself — the C++ source that defines consensus — lives in a separate repository:
**<https://github.com/CondomFun/anoncoin>**. If you are here to verify the binaries or to read
the consensus rules, go there.

## Layout

| Path | What it is |
|---|---|
| `site/` | React 19 + Vite + TypeScript frontend, deployed to Netlify |
| `site/src/chain.ts` | Every protocol number the site displays, in one file, transcribed from the node source. Nothing else hard-codes a parameter |
| `site/netlify/functions/` | The read-only explorer API, one function per endpoint |
| `site/netlify/lib/node.ts` | JSON-RPC client and the shared response envelope |
| `tools/` | PowerShell and bash automation for the build server, the node, genesis mining and releases |

`site/README.md` has the details for the website and the explorer API, including the
environment variables the functions need.

## Running the site locally

```sh
cd site
npm install
npm run dev      # frontend only; /api/* returns 404
npx netlify dev  # frontend plus the explorer functions
```

Without the RPC environment variables the explorer endpoints return
`{"ok": false, "status": "unconfigured"}` and the UI renders a "network not live" state rather
than inventing data. Credentials are read server-side only and never reach the browser.

## The tooling

`tools/` is the automation that stands up and maintains the network's one node. It is published
because it documents exactly how the published binaries are produced and how the chain is run,
not because it is a general-purpose product — the scripts assume this project's single server and
are of most use as a reference.

| Script | Purpose |
|---|---|
| `vps.ps1`, `rexec.ps1` | Run a command on the server, serialised with `flock` so two builds cannot collide |
| `vps-build-*.sh` | Full and incremental builds of the node |
| `vps-launch-node.sh` | Install the node as a systemd service and generate its RPC credentials |
| `vps-mine-genesis.sh`, `bake-genesis.ps1` | Mine a genesis block and bake the result into `chainparams.cpp` |
| `vps-package-release.sh` | Build a release archive and publish it with its SHA-256 |
| `vps-setup-edge.sh` | nginx and Let's Encrypt in front of the node's RPC and the downloads |
| `find-b58-prefix.ps1` | Search for Base58 version bytes that yield a wanted address prefix |

No credentials are stored in this repository. The scripts take an SSH key path and read secrets
from files on the server; the RPC password is generated on the server at first launch and kept in
`/var/lib/anoncoin/rpcpassword`, and the explorer's copy is a Netlify environment variable.

## Deploying

```sh
cd site
npx netlify deploy --prod --build
```

## License

MIT, matching the node. Anoncoin is an independent project and is not affiliated with, endorsed
by, or connected to the Zcash project or the Electric Coin Company.
