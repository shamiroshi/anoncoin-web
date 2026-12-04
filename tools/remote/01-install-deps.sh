#!/usr/bin/env bash
# Installs everything needed to build anoncoind (zcashd-derived) on Ubuntu.
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

echo "=== waiting for any running apt/unattended-upgrade to finish ==="
for i in $(seq 1 60); do
  if fuser /var/lib/dpkg/lock-frontend >/dev/null 2>&1 \
     || fuser /var/lib/apt/lists/lock >/dev/null 2>&1; then
    echo "  apt busy, waiting (${i}/60)..."
    sleep 5
  else
    break
  fi
done

echo "=== apt update ==="
apt-get update -qq

echo "=== build dependencies ==="
# Package set from zcashd's Debian/Ubuntu build docs. The build compiles its
# own copies of Boost, BDB, libsodium etc., so these are only the host tools.
apt-get install -y -qq \
  build-essential pkg-config libc6-dev m4 g++-multilib \
  autoconf libtool ncurses-dev unzip git python3 python3-zmq \
  zlib1g-dev curl bsdmainutils automake cmake ca-certificates \
  libssl-dev time

echo "=== rust toolchain ==="
if ! command -v cargo >/dev/null 2>&1; then
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --no-modify-path
fi
export PATH="$HOME/.cargo/bin:$PATH"
grep -q 'cargo/bin' /root/.bashrc || echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> /root/.bashrc

echo
echo "=== versions ==="
for c in gcc g++ make autoconf libtool pkg-config git python3 rustc cargo cmake; do
  printf '%-12s ' "$c"
  if command -v "$c" >/dev/null 2>&1; then "$c" --version 2>/dev/null | head -1; else echo MISSING; fi
done

echo
echo "DEPS_INSTALL_COMPLETE"
