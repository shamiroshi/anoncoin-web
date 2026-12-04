#!/usr/bin/env bash
# Kicks off the anoncoind build detached, so it survives SSH disconnects.
set -euo pipefail

cd /root/anoncoin
export PATH="$HOME/.cargo/bin:$PATH"

# 4 cores but only ~4GB RAM; -j3 keeps the linker from being OOM-killed even
# with swap available.
JOBS=3

rm -f /root/build.log /root/build.status
cat > /root/run-build.sh <<'EOF'
#!/usr/bin/env bash
cd /root/anoncoin
export PATH="$HOME/.cargo/bin:$PATH"
./zcutil/build.sh -j3
echo "$?" > /root/build.status
EOF
chmod +x /root/run-build.sh

setsid nohup /root/run-build.sh > /root/build.log 2>&1 < /dev/null &
echo "build started, pid $!"
sleep 20
echo "=== first 30 lines ==="
head -30 /root/build.log 2>/dev/null || echo "(no output yet)"
