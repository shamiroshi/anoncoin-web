#!/usr/bin/env bash
# Restart the zcashd compile after the MAX_MONEY fix, and fetch the proving
# parameters at the same time. The compile is CPU-bound and the download is
# network-bound, so running both costs almost nothing and takes the ~800MB
# download off the critical path.
#
# Both halves refuse to start a second copy of themselves, so this is safe to
# run twice and safe if another agent already started one of them.
set -uo pipefail

SRC=/opt/anon
LOG=/var/log/anon-build.log
PLOG=/var/log/anon-params.log

cd "$SRC" || { echo "FATAL: $SRC missing"; exit 1; }

echo "=== source state ==="
git log --oneline -1
git status --short | head -5
echo

# --- the compile -----------------------------------------------------------
if pgrep -f 'zcutil/build.sh' >/dev/null; then
  echo "COMPILE: already running (pid $(pgrep -f 'zcutil/build.sh' | tr '\n' ' ')) - left alone"
else
  echo "--- resuming compile ---" >> "$LOG"
  # -j3, not -j4: the link steps are the memory peak on a 3.8GB box and -j4
  # invites the OOM killer even with swap.
  setsid nohup nice -n 10 ionice -c2 -n6 \
    ./zcutil/build.sh -j3 >> "$LOG" 2>&1 < /dev/null &
  sleep 6
  echo "COMPILE: launched (pid $(pgrep -f 'zcutil/build.sh' | tr '\n' ' '))"
fi

# --- the proving parameters -------------------------------------------------
if [ -f "$HOME/.zcash-params/sapling-output.params" ] && \
   [ -f "$HOME/.zcash-params/sapling-spend.params" ]; then
  echo "PARAMS: already present - skipped"
elif pgrep -f 'fetch-params' >/dev/null; then
  echo "PARAMS: already downloading - left alone"
else
  setsid nohup ./zcutil/fetch-params.sh >> "$PLOG" 2>&1 < /dev/null &
  sleep 3
  echo "PARAMS: downloading in background (log: $PLOG)"
fi

echo
echo "=== both running, nothing to babysit ==="
uptime
