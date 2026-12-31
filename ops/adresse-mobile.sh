#!/bin/bash
# The customers' mobile app on its own address (owner, 31 Dec 2026: « rename this https://simpleMobile.mamaboon.<ip>.sslip.io/?mini=1 »).
# Run ON the Paris server, with sudo. Safe to run again. Undo: rm /etc/nginx/sites-enabled/mamaboon-mobile; nginx -t && systemctl reload nginx
set -eu
N=simplemobile.mamaboon.15-237-116-247.sslip.io; A=/etc/nginx/sites-available; F=$A/mamaboon-mobile; E=/etc/mamaboon.env; R=/var/www/mamaboon-gourmet
verifier() { nginx -t 2>/tmp/nginx-mobile.txt || { cat /tmp/nginx-mobile.txt; rm -f /etc/nginx/sites-enabled/mamaboon-mobile; echo "nginx refused: new address removed, live sites untouched"; exit 1; }; systemctl reload nginx; }
http() { cat <<X
# made by ops/adresse-mobile.sh
server {
    listen 80; listen [::]:80;
    server_name $N;
    location ^~ /.well-known/acme-challenge/ { root $R/acme; }
    location / { return 301 https://\$host\$request_uri; }
}
X
}
if [ ! -f /etc/letsencrypt/live/$N/fullchain.pem ]; then
  http > $F; ln -sfn $F /etc/nginx/sites-enabled/mamaboon-mobile; verifier; sleep 1
  certbot certonly --webroot -w $R/acme -d $N -n 2>&1 | tail -4
fi
[ -f /etc/letsencrypt/live/$N/fullchain.pem ] || { echo "no certificate"; exit 1; }
# same files, headers and API as website-v3: its https block, with this name and certificate
{ http; awk '/^server \{/{b="";d=1} d{b=b $0 "\n"} d&&/^\}/{ if (b ~ /listen 443/) {printf "%s", b; exit} d=0 }' $A/mamaboon-v3 | sed -E "s/^( *server_name ).*/\1$N;/; s#/etc/letsencrypt/live/[^/]+/#/etc/letsencrypt/live/$N/#"; } > $F.neuf
grep -q "listen 443" $F.neuf && mv $F.neuf $F
ln -sfn $F /etc/nginx/sites-enabled/mamaboon-mobile; verifier
# the API accepts orders from this address (read by the next release when it starts)
grep -q "https://$N" $E || { cp -p $E $E.avant-mobile; sed -i "s#^MB_ORIGINS=.*#&,https://$N#" $E; }
grep -c "https://$N" $E; grep -E "server_name|ssl_certificate |listen" $F
