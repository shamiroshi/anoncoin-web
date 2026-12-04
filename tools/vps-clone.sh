#!/usr/bin/env bash
# Restore the fork from an uploaded .git archive. The source repo is a shallow
# clone with core.autocrlf=true, so the checkout must force LF or every shell
# script in zcutil/ fails on Linux.
set -euo pipefail

SRC=/opt/anon
ARCHIVE=/root/anon-git.tar.gz

mkdir -p "$SRC"
tar -xzf "$ARCHIVE" -C "$SRC"

git config --global --add safe.directory "$SRC"
cd "$SRC"
git config core.autocrlf false
git config core.eol lf
git reset --hard main

echo
echo "=== HEAD ==="
git log --oneline -8
echo
echo "=== line ending sanity ==="
if grep -qU $'\r' zcutil/build.sh; then echo "build.sh: STILL HAS CRLF"; else echo "build.sh: LF ok"; fi
if grep -qU $'\r' configure.ac; then echo "configure.ac: STILL HAS CRLF"; else echo "configure.ac: LF ok"; fi
echo
echo "=== tree sanity ==="
ls -d zcutil depends src configure.ac
echo
echo "=== network identity ==="
grep -nE 'nDefaultPort|pchMessageStart\[0\]' src/chainparams.cpp | head -12
echo
echo CLONE_OK
