#!/usr/bin/env bash
set -uo pipefail
cd /opt/anon

echo "=== where is the conf filename defined? ==="
grep -rn 'CONF_FILENAME' src/ --include=*.cpp --include=*.h | head
echo
echo "=== default datadir ==="
grep -rn 'GetDefaultDataDir' src/ --include=*.cpp | head
echo
echo "=== .zcash / Zcash literals ==="
grep -rn '"\.zcash"\|"Zcash"\|ZcashParams' src/ --include=*.cpp --include=*.h | head -20
echo
echo "=== fetch-params target dir ==="
sed -n '1,30p' zcutil/fetch-params.sh
