#!/usr/bin/env bash
# Poll the /opt/anon build until it finishes or the deadline passes.
# Prints a compact progress line so a stalled build is visible.
set -u

SRC=/opt/anon
LOG=/var/log/anon-build.log
DEADLINE=${1:-900}

start=$SECONDS
while [ $((SECONDS - start)) -lt "$DEADLINE" ]; do
  if ! pgrep -f 'zcutil/build.sh' >/dev/null; then
    echo "BUILD_EXITED after $((SECONDS - start))s"
    break
  fi
  objs=$(grep -acE '^  (CXX|CC|GEN|AR|CXXLD|RANLIB)' "$LOG" 2>/dev/null || echo 0)
  errs=$(grep -acE 'error:|Error [0-9]+' "$LOG" 2>/dev/null || echo 0)
  last=$(grep -aoE '^  (CXX|CC|GEN|AR|CXXLD|RANLIB) +[A-Za-z0-9_./-]+' "$LOG" 2>/dev/null | tail -1 | tr -s ' ')
  printf '[%5ss] objs=%-5s errs=%-3s load=%-5s mem_avail=%-6s %s\n' \
    "$((SECONDS - start))" "$objs" "$errs" \
    "$(cut -d' ' -f1 /proc/loadavg)" \
    "$(awk '/MemAvailable/{printf "%.1fG", $2/1048576}' /proc/meminfo)" \
    "${last:-configuring}"
  sleep 60
done

echo
echo "=== binaries ==="
ls -lh "$SRC/src/zcashd" "$SRC/src/zcash-cli" 2>/dev/null || echo "  not built yet"

echo
echo "=== errors (if any) ==="
grep -anE 'error:|Error [0-9]+' "$LOG" 2>/dev/null | tail -15 | tr -d '\r' | cut -c1-240 || echo "  none"

echo
echo "=== last meaningful lines ==="
grep -avE '^\s*$|%|curl' "$LOG" 2>/dev/null | tail -8 | tr -d '\r' | cut -c1-160
