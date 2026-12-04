#!/usr/bin/env bash
# Rebuild only what changed, keeping existing object files.
#
#   vps-build-incremental.sh [jobs]
#
# zcutil/build.sh runs zcutil/clean.sh first, which deletes every .o in the
# tree and turns any source change into a multi-hour rebuild. For a change that
# touches a handful of files that is pure waste, so this re-runs autogen and
# configure (needed whenever Makefile.am changes) and then builds just the two
# binaries we ship, leaving the test and benchmark targets alone.
#
# Runs detached; follow /var/log/anon-build.log.
set -euo pipefail

SRC=/opt/anon
LOG=/var/log/anon-build.log
HOST=x86_64-pc-linux-gnu
JOBS="${1:-3}"

cd "$SRC"

if pgrep -f 'zcutil/build.sh' >/dev/null || pgrep -x cc1plus >/dev/null; then
    echo "BUILD ALREADY RUNNING -- not starting another"
    exit 0
fi

HEAD_SHORT=$(git rev-parse --short HEAD)
echo "--- incremental rebuild at $HEAD_SHORT, $(date -Is) ---" >> "$LOG"

# Re-running autogen + configure costs about four minutes, and is only needed
# when the build system itself changed. For a source-only change, skip it.
RECONF=no
if [ ! -f src/Makefile ] || [ src/Makefile.am -nt src/Makefile ] || [ configure.ac -nt configure ]; then
    RECONF=yes
fi
echo "reconfigure: $RECONF" | tee -a "$LOG"

setsid nohup nice -n 10 ionice -c2 -n6 bash -c '
    set -o pipefail
    cd '"$SRC"'
    if [ "'"$RECONF"'" = yes ]; then
        ./autogen.sh || exit 1
        CONFIG_SITE='"$SRC"'/depends/'"$HOST"'/share/config.site ./configure || exit 1
    fi
    # -C src, not the top-level src/zcashd target: that one recurses once per
    # binary, so two sub-makes race over the same objects.
    make -C src -j'"$JOBS"' zcashd zcash-cli
    echo "--- incremental rebuild finished rc=$? at $(date -Is) ---"
' >> "$LOG" 2>&1 < /dev/null &

sleep 5
echo "started at $HEAD_SHORT (pid $!); follow with: tail -f $LOG"
