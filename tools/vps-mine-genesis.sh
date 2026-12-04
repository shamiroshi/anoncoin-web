#!/usr/bin/env bash
# Mine the genesis block for one network and leave the result in a log.
#
#   vps-mine-genesis.sh mainnet|testnet|regtest [workers]
#
# At the minimum difficulty only ~1 solution in 2^13 clears the mainnet target,
# so `workers` processes split the nonce space between them (worker i starts at
# nonce i and strides by `workers`). Each one holds its own ~2.5 GB solver, so
# more than one or two will swap on a small box.
#
# zcashd mines genesis inside chainparams construction, during startup, and
# then carries on booting. We only want the printed parameters, so the node is
# started in the foreground against a throwaway datadir and killed once the
# "genesis found" banner appears.
set -euo pipefail

NET="${1:?usage: vps-mine-genesis.sh mainnet|testnet|regtest [workers]}"
WORKERS="${2:-1}"
BIN=/opt/anon/src/zcashd

case "$NET" in
    mainnet) NETFLAG="" ;;
    testnet) NETFLAG="-testnet" ;;
    regtest) NETFLAG="-regtest" ;;
    *) echo "unknown network: $NET" >&2; exit 2 ;;
esac

for i in $(seq 0 $((WORKERS - 1))); do
    DATADIR="/tmp/genmine-$NET-$i"
    LOG="/var/log/anon-genesis-$NET-$i.log"

    rm -rf "$DATADIR"
    mkdir -p "$DATADIR"
    cat > "$DATADIR/zcash.conf" <<EOF
rpcuser=genesis
rpcpassword=$(head -c 32 /dev/urandom | base64 | tr -d '/+=')
rpcport=$((18990 + i))
port=$((18970 + i))
listen=0
dnsseed=0
EOF

    : > "$LOG"

    # shellcheck disable=SC2086
    ANON_MINE_GENESIS=1 \
    ANON_GENESIS_NONCE_START="$i" \
    ANON_GENESIS_NONCE_STRIDE="$WORKERS" \
    setsid nohup nice -n 5 "$BIN" $NETFLAG \
        -datadir="$DATADIR" -printtoconsole \
        >> "$LOG" 2>&1 < /dev/null &

    echo "worker $i: pid $!, start $i stride $WORKERS, log $LOG"
done

echo "started $WORKERS worker(s) for $NET at $(date -Is)"
