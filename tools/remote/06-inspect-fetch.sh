#!/usr/bin/env bash
set -u
cd /root/anoncoin/depends
echo '=== lines mentioning fetch ==='
grep -n 'fetch_file\|_fetched\|download-stamps' funcs.mk | head -25
echo
echo '=== fetch_file definition ==='
awk '/^define fetch_file/,/^endef/' funcs.mk
echo
echo '=== existing stamps ==='
ls -la sources/download-stamps/ 2>/dev/null | head -20
echo
echo '=== boost present? ==='
ls -lh sources/boost_1_88_0.tar.bz2 2>/dev/null || echo 'boost missing'
sha256sum sources/boost_1_88_0.tar.bz2 2>/dev/null || true
