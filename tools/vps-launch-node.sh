#!/usr/bin/env bash
# Install the built node as a systemd service and start it on mainnet.
#
# Idempotent: re-running updates the binaries and config and restarts.
# Credentials are generated once and kept, so the explorer's RPC settings do
# not change underneath it on every run.
set -euo pipefail

SRC=/opt/anon
PREFIX=/opt/anoncoin
DATADIR=/var/lib/anoncoin
USER_NAME=anoncoin
CONF="$DATADIR/zcash.conf"

echo "=== installing binaries ==="
install -d "$PREFIX"
install -m 0755 "$SRC/src/zcashd" "$PREFIX/zcashd"
install -m 0755 "$SRC/src/zcash-cli" "$PREFIX/zcash-cli"
"$PREFIX/zcash-cli" --version | head -1

if ! id -u "$USER_NAME" >/dev/null 2>&1; then
    useradd --system --home-dir "$DATADIR" --shell /usr/sbin/nologin "$USER_NAME"
    echo "created user $USER_NAME"
fi
install -d -o "$USER_NAME" -g "$USER_NAME" -m 0750 "$DATADIR"

# The RPC password is generated once and kept in its own file, so that the rest
# of the config can be rewritten on every run without the explorer's credentials
# changing underneath it.
SECRET="$DATADIR/rpcpassword"
if [ ! -f "$SECRET" ]; then
    echo "=== generating RPC credentials ==="
    head -c 32 /dev/urandom | base64 | tr -d '/+=' > "$SECRET"
    chown "$USER_NAME:$USER_NAME" "$SECRET"
    chmod 0600 "$SECRET"
fi
RPCPASS=$(cat "$SECRET")

# The tromp solver for Equihash (144,5) needs roughly 1.2 GiB per mining
# thread. Running one thread per core oversubscribes a small VPS and the box
# swaps, which costs far more than the extra threads gain: on this 4 GiB
# machine three threads thrashed at 0.02 solutions/s. Budget 1.5 GiB per thread
# and leave 1.5 GiB for the node itself, and never use every core.
MEM_MB=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
BY_MEM=$(( (MEM_MB - 1536) / 1536 ))
BY_CPU=$(( $(nproc) - 1 ))
GENPROCLIMIT=$BY_MEM
[ "$BY_CPU" -lt "$GENPROCLIMIT" ] && GENPROCLIMIT=$BY_CPU
[ "$GENPROCLIMIT" -lt 1 ] && GENPROCLIMIT=1
echo "=== mining threads: $GENPROCLIMIT (${MEM_MB} MiB RAM, $(nproc) cores) ==="

echo "=== writing config ==="
cat > "$CONF" <<EOF
# Anoncoin mainnet node. Managed by tools/vps-launch-node.sh.

rpcuser=anonrpc
rpcpassword=$RPCPASS
rpcport=8232
rpcbind=127.0.0.1
rpcallowip=127.0.0.1

# Peer-to-peer
listen=1
port=9233

# The explorer needs both of these:
#   txindex      -- look up any transaction, not just the wallet's
#   insightexplorer -- getaddressbalance / getaddresstxids for address pages
txindex=1
experimentalfeatures=1
insightexplorer=1

# zcashd refuses to start without this acknowledgement. Anoncoin is a fork of
# zcashd and is not affected by upstream's migration to zebrad and Zallet, but
# the check is in the inherited code.
i-am-aware-zcashd-will-be-replaced-by-zebrad-and-zallet-in-2025=1

# Bootstrap mining. This node is currently the only one on the network, so it
# mines the early chain itself. -minewithoutpeers is required because a node
# with no peers and only a genesis block is permanently "in initial block
# download" and the miner would otherwise wait forever. Leave one core free.
gen=1
genproclimit=$GENPROCLIMIT
minewithoutpeers=1

logtimestamps=1
EOF
chown "$USER_NAME:$USER_NAME" "$CONF"
chmod 0600 "$CONF"

echo "=== installing systemd unit ==="
cat > /etc/systemd/system/anoncoind.service <<EOF
[Unit]
Description=Anoncoin full node
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
User=$USER_NAME
Group=$USER_NAME
ExecStart=$PREFIX/zcashd -daemon -datadir=$DATADIR
ExecStop=$PREFIX/zcash-cli -datadir=$DATADIR stop
PIDFile=$DATADIR/zcashd.pid
Restart=on-failure
RestartSec=30
TimeoutStartSec=300
TimeoutStopSec=300

NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$DATADIR

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable anoncoind >/dev/null 2>&1 || true
systemctl restart anoncoind

echo "=== opening the P2P port ==="
ufw allow 9233/tcp comment 'Anoncoin P2P' >/dev/null 2>&1 || true

echo "=== waiting for RPC ==="
for i in $(seq 1 60); do
    if "$PREFIX/zcash-cli" -datadir="$DATADIR" getblockcount >/dev/null 2>&1; then
        echo "node is up after ${i}s"
        break
    fi
    sleep 1
done

echo
echo "=== status ==="
systemctl is-active anoncoind || true
"$PREFIX/zcash-cli" -datadir="$DATADIR" getblockchaininfo 2>&1 | head -20 || {
    echo "RPC not answering; last log lines:"
    tail -30 "$DATADIR/debug.log" 2>/dev/null || true
}
