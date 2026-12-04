#!/usr/bin/env bash
# Waits for the detached build to finish, printing periodic progress.
set -u

DEADLINE=$((SECONDS + 900))

while [ $SECONDS -lt $DEADLINE ]; do
  if [ -f /root/build.status ]; then
    echo "BUILD_FINISHED exit=$(cat /root/build.status)"
    break
  fi
  # Show the most recent meaningful line, ignoring curl progress spam.
  LAST=$(grep -aoE '(Building|Staging|Postprocessing|Caching|Extracting|Configuring) [a-z0-9_+-]+' /root/build.log 2>/dev/null | tail -1)
  CC=$(grep -acE '^\s*(CXX|CC|GEN|AR|CXXLD)\s' /root/build.log 2>/dev/null || echo 0)
  printf '[%4ss] %-40s compiled_lines=%s load=%s\n' \
    "$SECONDS" "${LAST:-starting}" "$CC" "$(cut -d' ' -f1 /proc/loadavg)"
  sleep 45
done

echo
echo "=== status ==="
if [ -f /root/build.status ]; then
  echo "exit code: $(cat /root/build.status)"
else
  echo "still running after $SECONDS s"
fi

echo
echo "=== last 25 log lines ==="
tail -25 /root/build.log | tr -d '\r'

echo
echo "=== binaries ==="
ls -lh /root/anoncoin/src/zcashd /root/anoncoin/src/zcash-cli 2>/dev/null || echo "not built yet"
