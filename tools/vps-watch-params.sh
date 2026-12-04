#!/usr/bin/env bash
# Wait until the compile either gets past consensus/params.cpp (the file that
# was failing) or fails again there. Read-only: inspects the log, changes nothing.
set -uo pipefail
LOG=/var/log/anon-build.log

# Only look at the current run, which sync-chain marked with a restart banner.
start_line=$(grep -n 'restart after sync' "$LOG" | tail -1 | cut -d: -f1)
start_line=${start_line:-1}

for _ in $(seq 1 40); do
  run=$(tail -n "+$start_line" "$LOG")

  if printf '%s' "$run" | grep -q 'params.cpp.*error'; then
    echo "RESULT: STILL FAILING at params.cpp"
    printf '%s' "$run" | grep -A4 'params.cpp.*error' | head -12
    exit 1
  fi

  if printf '%s' "$run" | grep -qE 'libbitcoin_consensus_a-params\.o'; then
    echo "RESULT: PASSED params.cpp - the funding stream fix worked"
    exit 0
  fi

  if ! pgrep -f 'zcutil/build.sh' >/dev/null; then
    echo "RESULT: build process is gone before reaching params.cpp"
    printf '%s' "$run" | grep -iE 'error|Error [0-9]' | tail -8
    exit 1
  fi

  sleep 10
done

echo "RESULT: still compiling, params.cpp not reached yet"
printf '%s' "$(tail -3 "$LOG")"
