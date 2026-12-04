#!/usr/bin/env bash
echo "=== sshd_config.d listing ==="
ls -la /etc/ssh/sshd_config.d/
echo
echo "=== drop-in contents ==="
for f in /etc/ssh/sshd_config.d/*.conf; do
  echo "--- $f ---"
  cat "$f"
done
echo
echo "=== main config relevant lines ==="
grep -n -iE '^[[:space:]]*(include|passwordauthentication|permitrootlogin)' /etc/ssh/sshd_config || true
echo
echo "=== effective ==="
sshd -T | grep -iE '^(passwordauthentication|permitrootlogin|pubkeyauthentication)'
