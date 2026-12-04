#!/usr/bin/env bash
# Cross-build the node for Windows (x86_64-w64-mingw32) on the Linux VPS.
#
#   vps-build-windows.sh [commit]
#
# This is the tree's own documented cross-build, the same one CI runs for its
# "Windows (64-bit MinGW)" target: HOST=x86_64-w64-mingw32 ./zcutil/build.sh.
# The whole Windows toolchain comes from depends/ via native_llvm_mingw, so no
# system mingw-w64 package and no rustup target are needed.
#
# Three properties of this box shape the script:
#
#   * It is mining the live mainnet and the miner holds ~2.5 GB resident. The
#     build runs at nice 19 with oom_score_adj=1000, so that if memory does run
#     out the kernel kills this build and never the node.
#   * /tmp is a RAM-backed tmpfs. TMPDIR points at real disk instead, or
#     unpacking depends tarballs would eat the memory the miner needs.
#   * /opt/anon is the live Linux build tree and another agent publishes from
#     it. We never touch it: the Windows build gets its own clone, and the
#     depends source cache is reused through hardlinks, which only ever read.
set -euo pipefail

SRC=/opt/anon
WIN=/opt/anon-win
CACHE=/var/cache/anon-depends-sources
TMP=/var/tmp/anon-win-tmp
HOST=x86_64-w64-mingw32
LOG=/var/log/anon-win-build.log
PIDFILE=/var/run/anon-win-build.pid

COMMIT="${1:-}"
[ -n "$COMMIT" ] || COMMIT=$(git -C "$SRC" rev-parse HEAD)

# This build takes hours and is invoked through vps.ps1, which holds the server
# flock for as long as the command runs. So on first entry we re-exec ourselves
# detached and return immediately, freeing the lock for other agents. Poll $LOG
# with `vps.ps1 -ReadOnly` to follow it.
if [ -z "${ANON_WIN_DETACHED:-}" ]; then
    if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
        echo "ALREADY RUNNING as pid $(cat "$PIDFILE"); not starting a second build."
        tail -5 "$LOG" 2>/dev/null || true
        exit 0
    fi
    echo "detaching: log -> $LOG"
    nohup setsid env ANON_WIN_DETACHED=1 nice -n 19 \
        bash "$0" "$COMMIT" > "$LOG" 2>&1 < /dev/null &
    sleep 2
    echo "detached pid $(cat "$PIDFILE" 2>/dev/null || echo '?'); lock released."
    exit 0
fi

echo $$ > "$PIDFILE"
trap 'rm -f "$PIDFILE"' EXIT

echo "=== Windows cross-build starting $(date -u +%FT%TZ) ==="
echo "commit: $COMMIT"
echo "host:   $HOST"

# Lose to the OOM killer before the node ever does.
echo 1000 > /proc/self/oom_score_adj
echo "build oom_score_adj: $(cat /proc/self/oom_score_adj)"
NODE_PID=$(pgrep -x anoncoind | head -1 || true)
echo "node pid ${NODE_PID:-none} oom_score_adj: $(cat "/proc/$NODE_PID/oom_score_adj" 2>/dev/null || echo '?')"
free -m

# A clone, so the live Linux tree keeps its object files and configure state.
# zcutil/build.sh calls clean.sh, which would otherwise wipe them.
if [ ! -d "$WIN/.git" ]; then
    echo "=== cloning $SRC -> $WIN ==="
    git clone --quiet "$SRC" "$WIN"
fi
cd "$WIN"
git fetch --quiet origin
git checkout --quiet --force "$COMMIT"
echo "built tree at: $(git rev-parse --short HEAD)"

# Reuse the tarballs already downloaded for the Linux build. cp -aln hardlinks
# and never clobbers, so this costs no disk and cannot write into /opt/anon.
mkdir -p "$CACHE" "$TMP"
cp -aln "$SRC/depends/sources/." "$CACHE/" 2>/dev/null || true
echo "sources cache: $(du -sh "$CACHE" | cut -f1), $(ls -1 "$CACHE" | wc -l) files"

export SOURCES_PATH="$CACHE"
export TMPDIR="$TMP"
export HOST

df -h / | tail -1

echo "=== depends + zcashd (-j2, nice 19) ==="
nice -n 19 ./zcutil/build.sh -j2

echo "=== build finished $(date -u +%FT%TZ) ==="
ls -la "$WIN"/src/zcashd.exe "$WIN"/src/zcash-cli.exe 2>&1 || true
file "$WIN"/src/zcashd.exe "$WIN"/src/zcash-cli.exe 2>&1 || true
free -m
echo "=== ALL DONE ==="
