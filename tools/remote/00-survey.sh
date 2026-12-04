#!/usr/bin/env bash
# Read-only survey of the VPS so we know what the other agent already did.
set -u

echo '=== OS / ARCH ==='
. /etc/os-release; echo "$PRETTY_NAME"; uname -m

echo
echo '=== CPU / RAM / DISK / SWAP ==='
echo "cores: $(nproc)"
free -h | head -3
df -h / | tail -1

echo
echo '=== package manager busy? ==='
pgrep -a 'apt|dpkg|unattended-upgr' || echo 'apt idle'

echo
echo '=== who else is logged in ==='
who

echo
echo '=== toolchain ==='
for c in git curl gcc g++ make autoconf libtool pkg-config rustc cargo; do
  printf '%-12s ' "$c"
  if command -v "$c" >/dev/null 2>&1; then
    "$c" --version 2>/dev/null | head -1
  else
    echo MISSING
  fi
done

echo
echo '=== /root ==='
ls -la /root 2>/dev/null | head -30

echo
echo '=== any anoncoin/zcash work already present ==='
find / -maxdepth 4 \( -iname '*anoncoin*' -o -iname '*zcash*' \) -not -path '/proc/*' -not -path '/sys/*' 2>/dev/null | head -20 || true

echo
echo '=== recent root history (what the other agent ran) ==='
tail -40 /root/.bash_history 2>/dev/null || echo 'no bash history'
