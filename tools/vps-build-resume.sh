#!/usr/bin/env bash
# Clear the failed bdb work/staging trees so depends retries it, then resume.
set -euo pipefail

SRC=/opt/anon
LOG=/var/log/anon-build.log
cd "$SRC"

if pgrep -f 'zcutil/build.sh' >/dev/null; then
  echo "BUILD ALREADY RUNNING"; exit 0
fi

echo "=== bdb.mk stage step ==="
grep -n -A2 'define $(package)_stage_cmds' depends/packages/bdb.mk | tail -6

rm -rf depends/work/build/x86_64-pc-linux-gnu/bdb \
       depends/work/staging/x86_64-pc-linux-gnu/bdb \
       depends/work/extract/x86_64-pc-linux-gnu/bdb

echo
echo "=== already cached (will be skipped) ==="
find depends/built -name '*.tar.gz' -printf '%f\n' 2>/dev/null | sort | tr '\n' ' '
echo
echo

setsid nohup nice -n 10 ionice -c2 -n6 \
  ./zcutil/build.sh -j3 >> "$LOG" 2>&1 < /dev/null &

sleep 6
echo "=== resumed, pid: $(pgrep -f 'zcutil/build.sh' | tr '\n' ' ') ==="
