#!/usr/bin/env bash
# Stop any running build, fast-forward /opt/anon to the uploaded bundle, and
# restart the build. Depends are cached, so a restart only costs the configure
# step; this is cheaper than letting make race a mid-flight header change.
set -u

SRC=/opt/anon
LOG=/var/log/anon-build.log
BUNDLE=/root/anon-update.bundle

echo "=== stopping any running build ==="
for pid in $(pgrep -f 'zcutil/build.sh'); do
  pgid=$(ps -o pgid= -p "$pid" 2>/dev/null | tr -d ' ')
  [ -n "$pgid" ] && kill -TERM "-$pgid" 2>/dev/null
done
sleep 3
pkill -f 'zcutil/build.sh' 2>/dev/null
pkill -f 'cc1plus' 2>/dev/null
sleep 2
pkill -9 -f 'zcutil/build.sh' 2>/dev/null
sleep 1
pgrep -af 'zcutil/build.sh|cc1plus' | grep -v '11-sync-and-build' || echo "  all stopped"

echo
echo "=== applying bundle ==="
cd "$SRC" || exit 1
git fetch -q "$BUNDLE" HEAD || { echo "FETCH FAILED"; exit 1; }
git reset -q --hard FETCH_HEAD || { echo "RESET FAILED"; exit 1; }
git log --oneline -3
git status --short

echo
echo "=== consensus parameters now in tree ==="
grep -o 'MAX_MONEY = .*'               src/amount.h
grep -o 'WEIGHT_RATIO_SCALE = .*'      src/zip317.h
grep -o 'PRE_BLOSSOM_HALVING_INTERVAL = .*' src/consensus/params.h
grep -n 'nSubsidy >> halvings'         src/consensus/params.cpp

echo
echo "=== restarting build ==="
rm -f /root/build.status "$SRC/build.status"
: > "$LOG"
setsid nohup nice -n 10 ionice -c2 -n6 \
  ./zcutil/build.sh -j3 >> "$LOG" 2>&1 < /dev/null &
sleep 10
echo "launched pid(s): $(pgrep -f 'zcutil/build.sh' | tr '\n' ' ')"
echo "BUILD_RESTARTED"
