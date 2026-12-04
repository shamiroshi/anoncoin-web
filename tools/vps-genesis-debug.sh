#!/usr/bin/env bash
# Run the genesis miner under gdb and dump a backtrace when it dies.
set -uo pipefail

DATADIR=/tmp/genmine-debug
rm -rf "$DATADIR"; mkdir -p "$DATADIR"
cat > "$DATADIR/zcash.conf" <<EOF
rpcuser=genesis
rpcpassword=debugonly
rpcport=18989
port=18969
listen=0
dnsseed=0
EOF

cd /opt/anon
ANON_MINE_GENESIS=1 timeout 300 gdb -q -batch \
    -ex 'set confirm off' \
    -ex 'run' \
    -ex 'bt 25' \
    -ex 'info registers rdi rsi rax' \
    --args ./src/zcashd -datadir="$DATADIR" -printtoconsole 2>&1 | tail -60
