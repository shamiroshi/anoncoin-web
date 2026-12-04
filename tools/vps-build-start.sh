#!/usr/bin/env bash
# Launch the ANON build detached. depends/ downloads prebuilt Clang 22 + Rust 1.96
# first, then configure + make. -j3 on a 4 GB box: the link steps are the memory
# peak, and -j4 risks the OOM killer even with swap.
set -euo pipefail

SRC=/opt/anon
LOG=/var/log/anon-build.log

cd "$SRC"

if pgrep -f 'zcutil/build.sh' >/dev/null; then
  echo "BUILD ALREADY RUNNING (pid $(pgrep -f 'zcutil/build.sh' | tr '\n' ' '))"
  exit 0
fi

: > "$LOG"
setsid nohup nice -n 10 ionice -c2 -n6 \
  ./zcutil/build.sh -j3 >> "$LOG" 2>&1 < /dev/null &

sleep 8
echo "=== launched, pid(s): $(pgrep -f 'zcutil/build.sh' | tr '\n' ' ') ==="
echo "=== first lines of $LOG ==="
head -40 "$LOG"
