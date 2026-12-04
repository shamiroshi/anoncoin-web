# Anoncoin website

Marketing site plus block explorer for the Anoncoin (ANON) chain, deployed to Netlify at
<https://anoncoin.netlify.app>.

- `src/` — Vite + React + TypeScript frontend
- `src/chain.ts` — **every** protocol number shown on the site. These are read out of the
  `fork/` source tree; nothing else in the site hard-codes a parameter.
- `netlify/functions/` — the read-only explorer API, one function per endpoint
- `netlify/lib/node.ts` — JSON-RPC client and the shared response envelope

## Local development

```bash
npm install
npm run dev            # frontend only; /api/* will 404
npx netlify dev        # frontend + functions
```

## Connecting the explorer to a node

The site ships with the explorer wired up but pointed at nothing. Until the environment
variables below are set, every `/api/*` endpoint returns
`{"ok": false, "status": "unconfigured"}` and the UI renders a "network not live" state rather
than placeholder data.

Set these on the Netlify project (Site configuration → Environment variables), then redeploy:

| Variable | Required | Meaning |
| --- | --- | --- |
| `ANON_RPC_URL` | yes | Full URL of the node's JSON-RPC endpoint, e.g. `http://10.0.0.5:8232` |
| `ANON_RPC_USER` | yes | Matches `rpcuser` in `zcash.conf` |
| `ANON_RPC_PASSWORD` | yes | Matches `rpcpassword` in `zcash.conf` |
| `ANON_RPC_TIMEOUT_MS` | no | Per-call timeout, default `8000` |

```bash
npx netlify env:set ANON_RPC_URL "http://NODE_IP:8232"
npx netlify env:set ANON_RPC_USER "anon"
npx netlify env:set ANON_RPC_PASSWORD "..." --secret
npx netlify deploy --prod
```

The credentials are read server-side only and never reach the browser. Expose the node's RPC
port to Netlify's egress alone — anything that can reach it can spend the node's wallet.

Transparent address lookups (`/api/address`) additionally need the node to run with
`experimentalfeatures=1` and `insightexplorer=1`, which builds an address index. Without it that
endpoint reports the capability as unavailable and the rest of the explorer keeps working.

## Endpoints

| Path | Node RPCs used |
| --- | --- |
| `/api/status` | `getblockchaininfo`, `getmininginfo`, `getnetworkinfo`, `getblock` |
| `/api/blocks?limit=&before=` | `getblockcount`, `getblockhash`, `getblock` |
| `/api/block?id=<height\|hash>` | `getblockhash`, `getblock` |
| `/api/tx?id=<txid>` | `getrawtransaction` |
| `/api/address?id=<a1…>` | `getaddressbalance`, `getaddresstxids` |
| `/api/mempool` | `getrawmempool` |
| `/api/search?q=` | `getblockcount`, `getblockheader`, `getrawtransaction` |

## Deploying

```bash
npx netlify deploy --prod
```
