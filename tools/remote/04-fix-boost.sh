#!/usr/bin/env bash
# zcashd's depends system fetches boost from archives.boost.io and falls back to
# download.z.cash, which now 403s because Zcash retired the mirror after EOL.
# The first attempt died mid-transfer on an HTTP/2 PROTOCOL_ERROR, so fetch it
# ourselves over HTTP/1.1, verify against the hash in packages/boost.mk, and
# drop it where depends expects it.
set -euo pipefail

VER_U=1_88_0
VER_D=1.88.0
HASH=46d9d2c06637b219270877c9e16155cbd015b6dc84349af064c088e9b5b12f7b
FILE=boost_${VER_U}.tar.bz2
DEST=/root/anoncoin/depends/sources/${FILE}

mkdir -p /root/anoncoin/depends/sources

if [ -f "$DEST" ] && echo "${HASH}  ${DEST}" | sha256sum -c - >/dev/null 2>&1; then
  echo "boost already present and verified"
else
  rm -f "$DEST"
  for URL in \
    "https://archives.boost.io/release/${VER_D}/source/${FILE}" \
    "https://downloads.sourceforge.net/project/boost/boost/${VER_D}/${FILE}" \
    "https://github.com/boostorg/boost/releases/download/boost-${VER_D}/${FILE}"
  do
    echo "--- trying ${URL}"
    if curl -fL --http1.1 --retry 6 --retry-delay 4 --retry-all-errors \
            --connect-timeout 20 --max-time 900 -s -o "${DEST}.tmp" "${URL}"; then
      GOT=$(sha256sum "${DEST}.tmp" | cut -d' ' -f1)
      if [ "$GOT" = "$HASH" ]; then
        mv "${DEST}.tmp" "${DEST}"
        echo "downloaded and hash verified"
        break
      fi
      echo "hash mismatch (got ${GOT}), discarding"
      rm -f "${DEST}.tmp"
    else
      echo "download failed"
      rm -f "${DEST}.tmp"
    fi
  done
fi

if [ ! -f "$DEST" ]; then
  echo "FAILED_TO_OBTAIN_BOOST"
  exit 1
fi

ls -lh "$DEST"
echo "BOOST_READY"
