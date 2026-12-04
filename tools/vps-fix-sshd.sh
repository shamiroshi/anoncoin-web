#!/usr/bin/env bash
# sshd applies the FIRST value it sees for a keyword, and the Include sits at the
# top of sshd_config, so this drop-in must sort ahead of RackNerd's 99-ctrl.conf
# and 99-template.conf, which both re-enable password auth.
set -euo pipefail

rm -f /etc/ssh/sshd_config.d/99-hardening.conf
cat > /etc/ssh/sshd_config.d/00-hardening.conf <<'EOF'
PermitRootLogin prohibit-password
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
X11Forwarding no
MaxAuthTries 3
ClientAliveInterval 120
ClientAliveCountMax 3
EOF
chmod 644 /etc/ssh/sshd_config.d/00-hardening.conf

sshd -t
systemctl reload ssh 2>/dev/null || systemctl reload sshd

echo "=== effective after reload ==="
sshd -T | grep -iE '^(passwordauthentication|permitrootlogin|pubkeyauthentication|kbdinteractive)'
