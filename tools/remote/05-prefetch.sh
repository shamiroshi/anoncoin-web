#!/usr/bin/env bash
# Fetch every dependency source up front. zcashd's fallback mirror
# (download.z.cash) is dead post-EOL, so it is better to discover all broken
# downloads in one pass than to have the build die on each in turn.
set -u

cd /root/anoncoin
export PATH="$HOME/.cargo/bin:$PATH"

echo "=== fetching all depends sources ==="
make -C depends download -j4 > /root/prefetch.log 2>&1
RC=$?

echo "exit: $RC"
echo
echo "=== failures ==="
grep -aiE 'error|403|404|failed|could not' /root/prefetch.log | grep -av 'retry-all-errors' | head -25 || echo none

echo
echo "=== sources present ==="
ls -1 depends/sources/*.tar.* depends/sources/*.deb 2>/dev/null | wc -l
du -sh depends/sources 2>/dev/null

echo
if [ $RC -eq 0 ]; then echo PREFETCH_OK; else echo PREFETCH_FAILED; fi
