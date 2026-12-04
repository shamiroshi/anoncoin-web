#!/usr/bin/env bash
set -uo pipefail
LOG=/var/log/anon-build.log

if pgrep -f 'zcutil/build.sh' >/dev/null; then
  echo "STATUS: RUNNING (elapsed $(ps -o etime= -p "$(pgrep -f 'zcutil/build.sh' | head -1)" | tr -d ' '))"
else
  echo "STATUS: NOT RUNNING"
fi

echo
echo "=== load / memory ==="
uptime
free -h | sed -n '1,3p'
echo
echo "=== depends packages cached so far ==="
ls /opt/anon/depends/built/x86_64-pc-linux-gnu/ 2>/dev/null | tr '\n' ' ' || echo "(none yet)"
echo
echo "=== binaries ==="
ls -la /opt/anon/src/zcashd /opt/anon/src/zcash-cli 2>/dev/null || echo "(not built yet)"
echo
echo "=== errors in log ==="
grep -niE 'error:|fatal|No rule to make|cannot find|Killed|undefined reference' "$LOG" | tail -15 || echo "(no errors matched)"
echo
echo "=== last 25 log lines ==="
tail -25 "$LOG"
