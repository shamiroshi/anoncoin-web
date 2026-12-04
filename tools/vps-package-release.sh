#!/usr/bin/env bash
# Package the built node as a downloadable release and publish it under /dl/.
#
#   vps-package-release.sh [version]
#
# Produces, in /var/www/anoncoin/dl:
#   anoncoin-<version>-linux-x86_64.tar.gz
#   anoncoin-<version>-linux-x86_64.tar.gz.sha256
#   SHA256SUMS            (every published file)
# and a `latest` symlink so the site can link to a stable URL.
set -euo pipefail

SRC=/opt/anon
DLDIR=/var/www/anoncoin/dl
VERSION="${1:-}"

cd "$SRC"
COMMIT=$(git rev-parse --short HEAD)
if [ -z "$VERSION" ]; then
    VERSION="0.2.0-$COMMIT"
fi

NAME="anoncoin-$VERSION-linux-x86_64"
STAGE="/tmp/$NAME"

echo "=== staging $NAME ==="
rm -rf "$STAGE"
install -d "$STAGE/bin"
install -m 0755 "$SRC/src/zcashd" "$STAGE/bin/zcashd"
install -m 0755 "$SRC/src/zcash-cli" "$STAGE/bin/zcash-cli"

# Stripping takes these from ~250 MB to something people will actually download.
strip "$STAGE/bin/zcashd" "$STAGE/bin/zcash-cli"

install -m 0644 "$SRC/COPYING" "$STAGE/COPYING" 2>/dev/null || true

cat > "$STAGE/README.txt" <<EOF
Anoncoin $VERSION (linux x86_64)
Built from commit $COMMIT on $(date -u +%Y-%m-%dT%H:%M:%SZ)

  bin/zcashd      full node, wallet and miner
  bin/zcash-cli   JSON-RPC client

Quick start:

  ./bin/zcashd -daemon
  ./bin/zcash-cli getblockchaininfo

The node needs an RPC password before it will start. There are also no DNS
seeds yet, so it needs to be told where the network is. Put both in
~/.zcash/zcash.conf:

  rpcuser=anon
  rpcpassword=<something long and random>
  addnode=104.168.79.93:9233

There are no proving parameters to download; Sapling and Orchard keys are
compiled in. Do not run fetch-params.sh, it does nothing.

Full documentation: https://anoncoin.netlify.app/docs

These binaries are not reproducible builds. If you are holding value, build
from source instead: https://anoncoin.netlify.app/docs/install
EOF

echo "=== archiving ==="
install -d "$DLDIR"
tar -czf "$DLDIR/$NAME.tar.gz" -C /tmp "$NAME"
rm -rf "$STAGE"

cd "$DLDIR"
sha256sum "$NAME.tar.gz" > "$NAME.tar.gz.sha256"
ln -sfn "$NAME.tar.gz" anoncoin-latest-linux-x86_64.tar.gz
# -type f keeps the `latest` symlink out of SHA256SUMS, which would otherwise
# list the same bytes twice under two names. The glob covers .zip as well as
# .tar.gz so that republishing Linux does not drop the Windows archive's entry
# (the Windows release ships as a .zip; see vps-package-windows.sh).
find . -maxdepth 1 -type f \( -name '*.tar.gz' -o -name '*.zip' \) -printf '%P\n' \
    | sort | xargs sha256sum > SHA256SUMS
chown -R www-data:www-data "$DLDIR"

echo
echo "=== published ==="
ls -lh --time-style=+%F "$DLDIR"
echo
cat "$NAME.tar.gz.sha256"
