#!/usr/bin/env bash
# EMERGENCY ONLY (owner's decision): switch the stopped MamaBoon backup ON, on the old EC2 100-31.
# Installs the copy from /opt/mamaboon-backup, starts the order server on 8993 and serves
# https://mamaboon-gourmet.100-31-100-157.sslip.io (replaces the "a déménagé" redirect page).
# Data = the copy made at the last refresh (see VERSION): orders taken on 54-211 after that are not in it.
#   sudo bash /opt/mamaboon-backup/start-backup.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "run with sudo"; exit 1; }
B=/opt/mamaboon-backup; OLD=54-211-207-177; NEW=100-31-100-157; H=mamaboon-gourmet.$NEW.sslip.io
STAMP=$(date +%Y%m%d-%H%M%S)
cat $B/VERSION
rel=$(grep -oP 'release=\K\S+' $B/VERSION); srv=$(grep -oP 'server=\K\S+' $B/VERSION)
id mamaboon >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin mamaboon
mkdir -p /var/www/mamaboon-gourmet/releases /opt/mamaboon/releases /root/mamaboon-backups
cp -a $B/www /var/www/mamaboon-gourmet/releases/$rel; chmod -R a+rX /var/www/mamaboon-gourmet/releases/$rel
ln -sfn releases/$rel /var/www/mamaboon-gourmet/current
cp -a $B/app /opt/mamaboon/releases/$srv; chmod -R a+rX /opt/mamaboon/releases/$srv
ln -sfn /opt/mamaboon/releases/$srv /opt/mamaboon/slot-8993
[ -e /var/lib/mamaboon ] && mv /var/lib/mamaboon /var/lib/mamaboon.before-$STAMP
cp -a $B/data /var/lib/mamaboon; chown -R mamaboon:mamaboon /var/lib/mamaboon
sed "s/$OLD/$NEW/g" $B/etc/mamaboon.env > /etc/mamaboon.env; chmod 600 /etc/mamaboon.env
cp $B/etc/mamaboon@.service /etc/systemd/system/; cp $B/etc/mamaboon-lien /usr/local/sbin/; chmod 700 /usr/local/sbin/mamaboon-lien
systemctl daemon-reload; systemctl start mamaboon@8993
for i in $(seq 1 40); do curl -fs -m 2 http://127.0.0.1:8993/api/health >/dev/null && break; sleep .5; done
curl -fs -m 3 http://127.0.0.1:8993/api/health || { echo "order server did not answer, nginx NOT changed"; exit 1; }; echo
# nginx: the live config adapted to this server (no preview server, no mamaboon.<ip> alias, acme = the stub's webroot)
cp -a /etc/nginx /root/mamaboon-backups/nginx-before-start-$STAMP
awk -v old="$OLD" '
  /^server \{/ { buf = $0 "\n"; inblk = 1; next }
  inblk { buf = buf $0 "\n"; if ($0 ~ /^\}/) { inblk = 0; if (buf !~ /listen 127\.0\.0\.1:8991/ && buf !~ ("server_name mamaboon\\." old)) printf "%s", buf } next }
  { print }' $B/etc/nginx-mamaboon-gourmet \
| sed -e "s/ mamaboon\.$OLD\.sslip\.io;/;/" -e "s/$OLD/$NEW/g" -e "s/server 127\.0\.0\.1:899[34];/server 127.0.0.1:8993;/" \
      -e "s#/var/www/mamaboon-gourmet/acme#/var/www/mamaboon-retire#" > /etc/nginx/sites-available/mamaboon-gourmet
rm -f /etc/nginx/sites-enabled/mamaboon-retire
ln -sf /etc/nginx/sites-available/mamaboon-gourmet /etc/nginx/sites-enabled/mamaboon-gourmet
if ! nginx -t 2>/dev/null; then
  rm -f /etc/nginx/sites-enabled/mamaboon-gourmet; ln -sf /etc/nginx/sites-available/mamaboon-retire /etc/nginx/sites-enabled/mamaboon-retire
  nginx -t && systemctl reload nginx; echo "nginx refused the config: redirect page restored, order server left running on 8993"; exit 1
fi
systemctl reload nginx; sleep 1
curl -s -o /dev/null -w "public https://$H/ -> %{http_code}\n" https://$H/
echo "Backup is ON. To stop it again: rm /etc/nginx/sites-enabled/mamaboon-gourmet; ln -sf /etc/nginx/sites-available/mamaboon-retire /etc/nginx/sites-enabled/; nginx -t && systemctl reload nginx; systemctl stop mamaboon@8993"
