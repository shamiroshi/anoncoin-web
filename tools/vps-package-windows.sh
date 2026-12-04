#!/usr/bin/env bash
# Package the Windows cross-build as a downloadable release under /dl/.
#
#   vps-package-windows.sh [version]
#
# Produces, in /var/www/anoncoin/dl:
#   anoncoin-<version>-windows-x86_64.zip
#   anoncoin-<version>-windows-x86_64.zip.sha256
#   anoncoin-latest-windows-x86_64.zip   (symlink)
# and refreshes SHA256SUMS.
#
# Deliberately disjoint from vps-package-release.sh: different source tree
# (/opt/anon-win), different filenames, different `latest` symlink. It never
# touches the Linux archives, so the agent publishing those cannot be clobbered
# and cannot clobber this. A .zip rather than a .tar.gz because that is what a
# Windows user can open without installing anything.
set -euo pipefail

SRC=/opt/anon-win
DLDIR=/var/www/anoncoin/dl
STAGE_ROOT=/var/tmp/anon-win-pkg          # real disk; /tmp here is a RAM tmpfs
TOOLBIN=$SRC/depends/x86_64-w64-mingw32/native/bin
STRIP=$TOOLBIN/x86_64-w64-mingw32-strip
OBJDUMP=$TOOLBIN/x86_64-w64-mingw32-objdump

cd "$SRC"
COMMIT=$(git rev-parse --short HEAD)
VERSION="${1:-0.2.0-$COMMIT}"

NAME="anoncoin-$VERSION-windows-x86_64"
STAGE="$STAGE_ROOT/$NAME"

# All three binaries, so the archive is a complete toolset rather than just a
# daemon: zcash-tx is how you build a raw transaction offline.
BINARIES="zcashd.exe zcash-cli.exe zcash-tx.exe"

for f in $BINARIES; do
    [ -f "$SRC/src/$f" ] || { echo "MISSING $SRC/src/$f - build did not finish"; exit 1; }
done

echo "=== staging $NAME ==="
rm -rf "$STAGE"
install -d "$STAGE/bin"
for f in $BINARIES; do
    install -m 0755 "$SRC/src/$f" "$STAGE/bin/$f"
done

echo "=== sizes before strip ==="
ls -l "$STAGE/bin"
"$STRIP" $(for f in $BINARIES; do echo "$STAGE/bin/$f"; done)
echo "=== sizes after strip ==="
ls -l "$STAGE/bin"

echo "=== PE format check ==="
for f in $BINARIES; do file "$STAGE/bin/$f"; done

# Anything listed here that is not a Windows system DLL has to ship alongside
# the exe, or it will not start on a clean machine.
echo "=== DLL imports ==="
for f in $BINARIES; do
    echo "-- $f"
    "$OBJDUMP" -p "$STAGE/bin/$f" | sed -n 's/^\s*DLL Name:\s*//p' | sort -u
done

# The Windows helper scripts live in the repo (zcutil/) and are copied in here
# so the archive is self-contained.
install -m 0644 "$SRC/zcutil/fetch-params.ps1"       "$STAGE/fetch-params.ps1"
install -m 0644 "$SRC/zcutil/init-anoncoin-conf.ps1" "$STAGE/init-anoncoin-conf.ps1"
install -m 0644 "$SRC/COPYING" "$STAGE/COPYING" 2>/dev/null || true

cat > "$STAGE/README.txt" <<EOF
Anoncoin $VERSION (Windows x86_64)
Built from commit $COMMIT on $(date -u +%Y-%m-%dT%H:%M:%SZ)

  bin\\zcashd.exe             full node, wallet and miner
  bin\\zcash-cli.exe          JSON-RPC client
  bin\\zcash-tx.exe           offline transaction construction
  init-anoncoin-conf.ps1     creates a working config (run this first)
  fetch-params.ps1           optional; see "Proving parameters" below

Requirements: 64-bit Windows 7 or later (the build targets _WIN32_WINNT=0x0601).
No runtime installer, no Visual C++ redistributable and no DLLs to copy: these
are statically linked and import only DLLs that ship with Windows.

THIS BUILD IS UNSIGNED. It carries no code-signing certificate, so SmartScreen
and antivirus software will warn about it. Verify the SHA256 of the archive
against the published SHA256SUMS before you run anything from it, and treat an
Anoncoin executable from any other source as malware.

QUICK START

1. Create the config. The node will not start without one.

     powershell -ExecutionPolicy Bypass -File .\\init-anoncoin-conf.ps1

   That writes %APPDATA%\\Zcash\\zcash.conf with a freshly generated random RPC
   password, the seed node, and the acknowledgement zcashd requires before it
   will start. Add -Mine to turn the miner on as well.

2. Start the node. It runs in the foreground; leave the window open.

     bin\\zcashd.exe

3. In a second window, talk to it.

     bin\\zcash-cli.exe getblockchaininfo
     bin\\zcash-cli.exe getnewaddress
     bin\\zcash-cli.exe getbalance

   Stop it cleanly with:

     bin\\zcash-cli.exe stop

Note that -daemon is a Unix feature and does nothing on Windows, so zcashd
always stays in the foreground. Logs go to %APPDATA%\\Zcash\\debug.log.

WHERE THINGS LIVE

  data directory, wallet, logs   %APPDATA%\\Zcash
  configuration file             %APPDATA%\\Zcash\\zcash.conf
  proving parameters (optional)  %APPDATA%\\ZcashParams

PROVING PARAMETERS

You almost certainly do not need to download anything. The Sapling parameters
are compiled into zcashd.exe and the Orchard parameters are generated when it
starts, so the node syncs, mines and handles shielded funds with nothing
downloaded. The old 'fetch-params' step does not apply to this version.

The single exception is sprout-groth16.params (~692 MiB), which is read only
when creating a proof that spends funds from the legacy Sprout pool. No Sprout
funds exist on this chain, so nothing here can need it. fetch-params.ps1 will
fetch and verify it if you ever do.

MINING

Mining is Equihash (144,5) and each solver thread needs roughly 2.5 GB of RAM.
Size genproclimit by memory, not by core count; two threads on an 8 GB machine
is already most of it. Use:

     powershell -ExecutionPolicy Bypass -File .\\init-anoncoin-conf.ps1 -Mine

NETWORK

There are no DNS seeds yet, so the config pins a seed node:

     addnode=104.168.79.93:9233

Mainnet P2P is port 9233 and RPC is 8232. Genesis is
07c2bff14d7b39b18fb9cedd6dc278505f8e29fac01a0e56a2e0bf8b1fbfc976.

Full documentation: https://anoncoin.netlify.app/docs

These are not reproducible builds. If you are holding value, build from source:
https://anoncoin.netlify.app/docs/install
EOF

echo "=== archiving ==="
install -d "$DLDIR"
rm -f "$DLDIR/$NAME.zip"
# python3's zipfile rather than `zip`, which is not installed on this box, so
# that packaging needs no apt run (another agent may be mid-apt at any time).
# Executable bits are meaningless on Windows, so nothing is lost by it.
( cd "$STAGE_ROOT" && python3 - "$DLDIR/$NAME.zip" "$NAME" <<'PY'
import os, sys, zipfile
out, root = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for dirpath, _, files in os.walk(root):
        for name in sorted(files):
            p = os.path.join(dirpath, name)
            z.write(p, p)
PY
)
rm -rf "$STAGE"

cd "$DLDIR"
sha256sum "$NAME.zip" > "$NAME.zip.sha256"
ln -sfn "$NAME.zip" anoncoin-latest-windows-x86_64.zip

# Regenerate SHA256SUMS over both archive types. -type f is what keeps the
# `latest` symlinks out; a plain glob would list the same bytes a second time
# under the symlink's name, which has happened here before.
find . -maxdepth 1 -type f \( -name '*.tar.gz' -o -name '*.zip' \) -printf '%P\n' \
    | sort | xargs sha256sum > SHA256SUMS
chown -R www-data:www-data "$DLDIR"

echo
echo "=== published ==="
ls -lh --time-style=+%F "$DLDIR"
echo
echo "=== SHA256SUMS ==="
cat SHA256SUMS
echo
echo "bytes: $(stat -c %s "$NAME.zip")"
echo "name:  $NAME.zip"
