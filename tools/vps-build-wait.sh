#!/usr/bin/env bash
# Block until the build exits or ~9 minutes pass, then report.
set -uo pipefail
LOG=/var/log/anon-build.log

for _ in $(seq 1 108); do
  pgrep -f 'zcutil/build.sh' >/dev/null || break
  sleep 5
done

if pgrep -f 'zcutil/build.sh' >/dev/null; then
  echo "STATUS: STILL RUNNING (elapsed $(ps -o etime= -p "$(pgrep -f 'zcutil/build.sh' | head -1)" | tr -d ' '))"
else
  echo "STATUS: FINISHED"
fi

echo
echo "=== memory ==="
free -h | sed -n '2,3p'
echo
echo "=== depends staged ==="
ls /opt/anon/depends/built/x86_64-pc-linux-gnu/ 2>/dev/null | tr '\n' ' '
echo
echo "=== binaries ==="
ls -la /opt/anon/src/zcashd /opt/anon/src/zcash-cli 2>/dev/null || echo "(not built yet)"
echo
echo "=== real errors ==="
grep -nE 'Error [0-9]+|error:|fatal error|Killed|undefined reference|No rule to make' "$LOG" | tail -12 || echo "(none)"
echo
echo "=== tail (stripped of curl progress) ==="
grep -vE '^\s*[0-9 ]+\s+[0-9.]+[MGk]' "$LOG" | tail -20
