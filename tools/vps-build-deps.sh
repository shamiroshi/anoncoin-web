#!/usr/bin/env bash
# Install host build dependencies for zcashd/ANON on Ubuntu.
# depends/ supplies its own Clang + Rust, so the host toolchain only has to
# bootstrap autotools and fetch the prebuilt packages.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

PKGS=(
  build-essential automake autoconf libtool pkg-config m4
  curl wget unzip xz-utils ca-certificates
  git python3 python3-venv
  zlib1g-dev libncurses-dev
  tmux nano jq
)

echo "=== installing host build deps ==="
apt-get update -qq
apt-get install -y -qq "${PKGS[@]}"

# bsdmainutils was split in newer Ubuntu; hexdump now lives in bsdextrautils.
if ! command -v hexdump >/dev/null; then
  apt-get install -y -qq bsdextrautils || apt-get install -y -qq bsdmainutils || true
fi

echo
echo "=== versions ==="
gcc --version | head -1
g++ --version | head -1
make --version | head -1
autoconf --version | head -1
python3 --version
git --version
command -v hexdump >/dev/null && echo "hexdump: ok" || echo "hexdump: MISSING"
echo
echo "DEPS_INSTALLED"
