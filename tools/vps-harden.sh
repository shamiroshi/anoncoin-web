#!/usr/bin/env bash
# Hardening + base setup for the ANON seed node host.
# Ports: 9233 mainnet p2p, 19233 testnet p2p (see fork/src/chainparams.cpp).
set -euo pipefail

echo "=== 1. SSH: key-only auth ==="
install -d -m 755 /etc/ssh/sshd_config.d
cat > /etc/ssh/sshd_config.d/99-hardening.conf <<'EOF'
PermitRootLogin prohibit-password
PasswordAuthentication no
KbdInteractiveAuthentication no
ChallengeResponseAuthentication no
PubkeyAuthentication yes
X11Forwarding no
MaxAuthTries 3
ClientAliveInterval 120
EOF
sshd -t
systemctl reload ssh || systemctl reload sshd

echo "=== 2. Firewall ==="
export DEBIAN_FRONTEND=noninteractive
apt-get install -y -qq ufw >/dev/null
ufw --force reset >/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp    comment 'ssh'
ufw allow 9233/tcp  comment 'anon mainnet p2p'
ufw allow 19233/tcp comment 'anon testnet p2p'
ufw --force enable
ufw status verbose

echo "=== 3. Swap headroom for the build ==="
if [ ! -f /swapfile ]; then
  fallocate -l 6G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -qxF '/swapfile none swap sw 0 0' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
sysctl -w vm.swappiness=10 >/dev/null
grep -q '^vm.swappiness' /etc/sysctl.conf || echo 'vm.swappiness=10' >> /etc/sysctl.conf
free -h

echo "=== 4. fail2ban for ssh ==="
apt-get install -y -qq fail2ban >/dev/null
cat > /etc/fail2ban/jail.d/sshd.local <<'EOF'
[sshd]
enabled = true
maxretry = 4
bantime = 1h
EOF
systemctl enable --now fail2ban >/dev/null
systemctl is-active fail2ban

echo "=== 5. Unattended security upgrades ==="
apt-get install -y -qq unattended-upgrades >/dev/null
systemctl enable --now unattended-upgrades >/dev/null
echo "HARDENING COMPLETE"
