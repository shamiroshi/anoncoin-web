#!/usr/bin/env bash
set -u
cd /root/anoncoin/depends
echo '=== a known-good stamp ==='
cat sources/download-stamps/.stamp_fetched-native_cmake-cmake-4.3.3.tar.gz.hash
echo '--- end ---'
echo
echo '=== the bad boost stamp (size) ==='
wc -c sources/download-stamps/.stamp_fetched-native_b2-boost_1_88_0.tar.bz2.hash
echo
echo '=== SOURCES_PATH / source_dir ==='
grep -n 'SOURCES_PATH\s*?*=\|_source_dir' funcs.mk Makefile 2>/dev/null | head -10
echo
echo '=== what is in sources/ ==='
ls -lh sources/ | head -20
echo
echo '=== download_and_check_file ==='
awk '/^define download_and_check_file/,/^endef/' funcs.mk
