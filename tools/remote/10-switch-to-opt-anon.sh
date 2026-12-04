#!/usr/bin/env bash
# Stop the /root/anoncoin build (wrong tree: MAX_MONEY=90e9 fails the
# static_assert in main.cpp, and only 10/21 depends are cached) and start the
# build in /opt/anon, which has the fixed source and a complete depends cache.
set -u

SRC=/opt/anon
LOG=/var/log/anon-build.log

echo "=== stopping builds in /root/anoncoin ==="
for pid in $(pgrep -f 'zcutil/build.sh'); do
  pgid=$(ps -o pgid= -p "$pid" 2>/dev/null | tr -d ' ')
  if [ -n "$pgid" ]; then
    echo "  killing process group $pgid (pid $pid)"
    kill -TERM "-$pgid" 2>/dev/null
  fi
done
sleep 3
pkill -f 'zcutil/build.sh' 2>/dev/null
pkill -f 'depends/work' 2>/dev/null
sleep 2
pkill -9 -f 'zcutil/build.sh' 2>/dev/null
sleep 1

echo "=== remaining build processes ==="
pgrep -af 'zcutil/build.sh|cc1plus|clang\+\+|b2 ' | grep -v 'remote/10-switch' || echo "  none"

cat > /root/anoncoin/DO-NOT-BUILD-SEE-OPT-ANON.txt <<'EOF'
This tree is stale. It still has MAX_MONEY = 90000000000LL * COIN, which fails
the static_assert in src/main.cpp:

  MAX_MONEY <= std::numeric_limits<CAmount>::max() / 5

The live build is /opt/anon: fixed source, all 21 depends cached. Build there.
EOF

echo
echo "=== starting build in $SRC ==="
cd "$SRC" || exit 1
rm -f /root/build.status /opt/anon/build.status
: > "$LOG"
setsid nohup nice -n 10 ionice -c2 -n6 \
  ./zcutil/build.sh -j3 >> "$LOG" 2>&1 < /dev/null &

sleep 10
echo "launched pid(s): $(pgrep -f 'zcutil/build.sh' | tr '\n' ' ')"
echo
echo "=== first lines of $LOG ==="
head -25 "$LOG" | tr -d '\r' | cut -c1-160
echo
echo "=== tree being built ==="
git -C "$SRC" log --oneline -1
grep -o 'MAX_MONEY = .*' "$SRC/src/amount.h"
