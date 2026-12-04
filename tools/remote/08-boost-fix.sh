#!/usr/bin/env bash
# Place boost in depends/sources and write a valid fetch stamp.
#
# Two things defeat the stock build here:
#  1. archives.boost.io intermittently kills the transfer with an HTTP/2
#     PROTOCOL_ERROR, and depends' curl does not force HTTP/1.1.
#  2. The fallback mirror download.z.cash now 403s, because Zcash retired it
#     after zcashd reached end-of-life.
# So we fetch over HTTP/1.1 ourselves and hand depends a verified file plus the
# stamp it writes on a successful fetch ("<sha256>  <filename>").
set -euo pipefail

VER_D=1.88.0
VER_U=1_88_0
HASH=46d9d2c06637b219270877c9e16155cbd015b6dc84349af064c088e9b5b12f7b
FILE=boost_${VER_U}.tar.bz2
SRC=/root/anoncoin/depends/sources
STAMPS=$SRC/download-stamps

mkdir -p "$SRC" "$STAMPS"

need_download=1
if [ -f "$SRC/$FILE" ]; then
  if [ "$(sha256sum "$SRC/$FILE" | cut -d' ' -f1)" = "$HASH" ]; then
    echo "boost already present and verified"
    need_download=0
  else
    echo "boost present but corrupt, refetching"
    rm -f "$SRC/$FILE"
  fi
fi

if [ "$need_download" = "1" ]; then
  for attempt in 1 2 3 4 5; do
    echo "--- attempt $attempt"
    if curl -fL --http1.1 --retry 5 --retry-delay 5 --retry-all-errors \
            --connect-timeout 20 --max-time 1200 --speed-time 60 --speed-limit 10240 \
            -o "$SRC/$FILE.part" \
            "https://archives.boost.io/release/${VER_D}/source/${FILE}"; then
      GOT=$(sha256sum "$SRC/$FILE.part" | cut -d' ' -f1)
      if [ "$GOT" = "$HASH" ]; then
        mv "$SRC/$FILE.part" "$SRC/$FILE"
        echo "verified"
        break
      fi
      echo "hash mismatch: $GOT"
    fi
    rm -f "$SRC/$FILE.part"
    sleep 5
  done
fi

if [ ! -f "$SRC/$FILE" ]; then
  echo "BOOST_FAILED"
  exit 1
fi

# Write the stamps exactly as a successful depends fetch would.
for pkg in native_b2 boost; do
  ( cd "$SRC" && sha256sum "$FILE" > "$STAMPS/.stamp_fetched-${pkg}-${FILE}.hash" )
  echo "stamped $pkg: $(cat "$STAMPS/.stamp_fetched-${pkg}-${FILE}.hash")"
done

ls -lh "$SRC/$FILE"
echo BOOST_READY
