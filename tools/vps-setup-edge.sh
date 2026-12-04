#!/usr/bin/env bash
# Put nginx + TLS in front of the node, so the explorer can reach it and so
# release binaries have somewhere to live.
#
# The box has no domain name, so it uses sslip.io, which resolves
# <dashed-ip>.sslip.io to that IP. That is a real public hostname, which means
# Let's Encrypt will issue for it and the RPC credentials never cross the
# network in the clear. Swapping in a real domain later is a one-line change.
#
# Exposes exactly two things:
#   /rpc   -> 127.0.0.1:8232, the node's JSON-RPC (still password protected)
#   /dl/   -> release binaries
set -euo pipefail

HOSTNAME_PUBLIC="${1:-104-168-79-93.sslip.io}"
EMAIL="${2:-admin@${HOSTNAME_PUBLIC}}"
WEBROOT=/var/www/anoncoin
DLDIR="$WEBROOT/dl"

echo "=== installing nginx and certbot ==="
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx certbot python3-certbot-nginx >/dev/null

install -d "$DLDIR"
chown -R www-data:www-data "$WEBROOT"

echo "=== opening 80/443 ==="
ufw allow 80/tcp comment 'http (acme)' >/dev/null 2>&1 || true
ufw allow 443/tcp comment 'https' >/dev/null 2>&1 || true

echo "=== writing nginx site ==="
cat > /etc/nginx/sites-available/anoncoin <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $HOSTNAME_PUBLIC;
    root $WEBROOT;

    location /.well-known/acme-challenge/ { allow all; }

    location / { return 301 https://\$host\$request_uri; }
}
EOF

ln -sf /etc/nginx/sites-available/anoncoin /etc/nginx/sites-enabled/anoncoin
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "=== requesting certificate for $HOSTNAME_PUBLIC ==="
if [ ! -d "/etc/letsencrypt/live/$HOSTNAME_PUBLIC" ]; then
    certbot certonly --webroot -w "$WEBROOT" \
        -d "$HOSTNAME_PUBLIC" --agree-tos -m "$EMAIL" \
        --non-interactive --no-eff-email
else
    echo "certificate already present"
fi

echo "=== writing TLS site ==="
cat > /etc/nginx/sites-available/anoncoin <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $HOSTNAME_PUBLIC;
    root $WEBROOT;
    location /.well-known/acme-challenge/ { allow all; }
    location / { return 301 https://\$host\$request_uri; }
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name $HOSTNAME_PUBLIC;
    root $WEBROOT;

    ssl_certificate     /etc/letsencrypt/live/$HOSTNAME_PUBLIC/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$HOSTNAME_PUBLIC/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;

    # Node JSON-RPC. The node still demands its own credentials; this only
    # carries them over TLS and keeps the port itself off the public internet.
    location = /rpc {
        proxy_pass http://127.0.0.1:8232/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_read_timeout 30s;
        client_max_body_size 1m;

        limit_except POST { deny all; }
    }

    # Release binaries.
    location /dl/ {
        autoindex on;
        add_header Access-Control-Allow-Origin "*" always;
        add_header Cache-Control "public, max-age=300";
    }

    location = / { return 302 https://anoncoin.netlify.app/; }
}
EOF

nginx -t && systemctl reload nginx
systemctl enable nginx >/dev/null 2>&1 || true

echo
echo "=== done ==="
echo "RPC endpoint:  https://$HOSTNAME_PUBLIC/rpc"
echo "Downloads:     https://$HOSTNAME_PUBLIC/dl/"
