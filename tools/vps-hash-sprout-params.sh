#!/usr/bin/env bash
# Download sprout-groth16.params once on the VPS and record its hashes.
#
# Why: zcashd enforces a BLAKE2b-512 hash of this file (src/rust/src/sprout.rs),
# but Windows PowerShell's Get-FileHash has no BLAKE2b. So we verify the file
# against the hash zcashd actually enforces here, and from that same verified
# file derive a SHA256 that fetch-params.ps1 can check with built-in tooling.
# Shipping a SHA256 we have not tied back to zcashd's own hash would be
# security theatre, hence this step.
#
# Pure I/O, so it is safe to run alongside the cross-build; still nice'd.
set -euo pipefail

URL=https://download.z.cash/downloads/sprout-groth16.params
DEST=/var/cache/anon-params/sprout-groth16.params
OUT=/var/log/anon-sprout-hashes.txt
EXPECT_B2=e9b238411bd6c0ec4791e9d04245ec350c9c5744f5610dfcce4365d5ca49dfefd5054e371842b3f88fa1b9d7e8e075249b3ebabd167fa8b0f3161292d36c180a
EXPECT_SIZE=725523612

if [ -z "${ANON_HASH_DETACHED:-}" ]; then
    echo "detaching: log -> $OUT"
    nohup setsid env ANON_HASH_DETACHED=1 nice -n 19 \
        bash "$0" > "$OUT" 2>&1 < /dev/null &
    sleep 2
    echo "detached; lock released."
    exit 0
fi

echo 1000 > /proc/self/oom_score_adj
mkdir -p "$(dirname "$DEST")"

echo "=== downloading $(date -u +%FT%TZ) ==="
# -C - resumes, so an interrupted run does not start over.
nice -n 19 curl -sS -L -C - --retry 3 -o "$DEST.part" "$URL"
mv -f "$DEST.part" "$DEST"

SIZE=$(stat -c %s "$DEST")
echo "size: $SIZE (expected $EXPECT_SIZE)"
[ "$SIZE" = "$EXPECT_SIZE" ] || { echo "SIZE MISMATCH"; exit 1; }

echo "=== hashing ==="
B2=$(b2sum -l 512 "$DEST" | cut -d' ' -f1)
S256=$(sha256sum "$DEST" | cut -d' ' -f1)

echo "blake2b-512: $B2"
echo "sha256:      $S256"

if [ "$B2" = "$EXPECT_B2" ]; then
    echo "BLAKE2B MATCHES the hash baked into src/rust/src/sprout.rs"
    echo "=> the SHA256 above is therefore trustworthy for fetch-params.ps1"
else
    echo "BLAKE2B MISMATCH - do NOT ship the sha256 above"
    echo "expected: $EXPECT_B2"
    exit 1
fi
echo "=== DONE ==="
