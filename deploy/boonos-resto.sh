#!/bin/bash
# Root side of Boon OS Factory (owner, 31 Dec 2026: a whole BoonOS per restaurant, at <name>.mamaboon.<ip>.sslip.io).
# MamaBoon's server prepares /var/lib/mamaboon/restos/prets/<name>/{site,data,fiche.json} and drops a file in restos/demandes/<name>.
# This script copies it, starts boonos@<name> on its own port, user space and data folder, opens the address with its own certificate, and answers in /var/lib/boonos/etat/<name>.json.
# It never touches MamaBoon's own files, never overwrites a restaurant that is already there, and refuses when the disk is nearly full.
# Installed by deploy/installer-boonos-resto.sh. By hand: boonos-resto.sh (treats what is waiting)
set -u; umask 022; export LC_ALL=C.UTF-8
IN=/var/lib/mamaboon/restos ET=/var/lib/boonos/etat DATA=/var/lib/boonos/data SITE=/var/www/boonos CONF=/etc/boonos OPT=/opt/boonos MINI_MO=250
DOM=$(grep -oP '^MB_RESTOS_DOMAINE=\K[a-z0-9.-]+$' /etc/mamaboon.env) || { echo "MB_RESTOS_DOMAINE missing"; exit 1; }
exec 9>/run/boonos-resto.lock; flock 9
dire() { printf '{"etat":"%s","texte":"%s","le":"%s"}\n' "$2" "$3" "$(date -u +%Y-%m-%dT%H:%M:%S.999Z)" > "$ET/$1.tmp"; chmod 644 "$ET/$1.tmp"; mv "$ET/$1.tmp" "$ET/$1.json"; echo "$1: $2 $3"; }
port_libre() { local p; for p in $(seq 4600 4699); do grep -qs "^PORT=$p$" $CONF/*.env && continue; ss -ltnH "sport = :$p" | grep -q . && continue; echo $p; return 0; done; return 1; }
vhost() { # name, port, release, with certificate or not
  local h="$1.$DOM"; cat <<EOF
# BoonOS of the restaurant « $1 » (boonos-resto.sh)
server { listen 80; listen [::]:80; server_name $h; location ^~ /.well-known/acme-challenge/ { root /var/www/mamaboon-gourmet/acme; } location / { return 301 https://$h\$request_uri; } }
EOF
  [ "$4" = tls ] || return 0; cat <<EOF
server {
    listen 443 ssl; listen [::]:443 ssl; server_name $h;
    ssl_certificate /etc/letsencrypt/live/$h/fullchain.pem; ssl_certificate_key /etc/letsencrypt/live/$h/privkey.pem; include /etc/letsencrypt/options-ssl-nginx.conf;
    root $SITE/$1; server_tokens off; index index.html; error_page 404 /404.html;
    add_header X-Content-Type-Options nosniff always; add_header X-Frame-Options SAMEORIGIN always; add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Permissions-Policy "camera=(self), microphone=(), geolocation=()" always; add_header Strict-Transport-Security "max-age=31536000" always; add_header Content-Security-Policy \$mb_csp always; add_header Cache-Control no-cache always;
    gzip on; gzip_types text/css text/javascript application/javascript application/xml image/svg+xml;
    # its own pages first, then the shared website of the release it was made with
    location / { try_files \$uri \$uri/index.html @commun; }
    location @commun { root $3; try_files \$uri \$uri/index.html =404; }
    location ~ ^/(api|g|offres)/ { proxy_pass http://127.0.0.1:$2; proxy_http_version 1.1; proxy_set_header Host \$host; proxy_set_header X-Real-IP \$remote_addr; proxy_read_timeout 40s; client_max_body_size 4m; }
}
EOF
}
activer() { nginx -t 2>/dev/null && systemctl reload nginx; }
retirer() { rm -f "/etc/nginx/sites-enabled/boonos-$1"; activer; systemctl disable -q --now "boonos@$1" 2>/dev/null; }
un() {
  local n=$1 S="$IN/prets/$1" P REL API T h="$1.$DOM"
  [ -e "$CONF/$n.env" ] && { dire "$n" erreur "Ce nom est déjà utilisé."; return; }
  [ "$(df --output=avail -BM /var | tail -1 | tr -dc 0-9)" -ge $MINI_MO ] || { dire "$n" erreur "Le serveur n’a plus assez de place."; return; }
  [ "$(free -m | awk 'NR==2{print $7}')" -ge 700 ] || { dire "$n" erreur "Le serveur n’a plus assez de mémoire."; return; }
  [ -d "$S" ] && [ ! -L "$S" ] && [ -z "$(find "$S" ! -type f ! -type d -print -quit)" ] || { dire "$n" erreur "Dossier du restaurant illisible."; return; }
  P=$(port_libre) || { dire "$n" erreur "Plus de port libre."; return; }
  REL=$(readlink -f /var/www/mamaboon-gourmet/current); API=$(readlink -f /opt/mamaboon/slot-"$(grep -oP 'server 127\.0\.0\.1:\K899[34]' /etc/nginx/sites-available/mamaboon-gourmet | head -1)"); [ -f "$API/server.mjs" ] && [ -f "$REL/index.html" ] || { dire "$n" erreur "Version du programme introuvable."; return; }
  # read with the rights of MamaBoon's server, written as root: a link in that folder can never reach another file
  T=$(mktemp -d /var/lib/boonos/prep.XXXXXX); runuser -u mamaboon -- tar -C "$S" -cf - site data fiche.json | tar -C "$T" -xf - --no-same-owner --no-same-permissions || { rm -rf "$T"; dire "$n" erreur "Copie impossible."; return; }
  mkdir -p "$SITE" "$DATA" "$OPT"; mv "$T/site" "$SITE/$n"; mv "$T/data" "$DATA/$n"; ln -sfn "$API" "$OPT/$n"; chmod -R a+rX,go-w "$SITE/$n"; chown -R boonos:boonos "$DATA/$n"; chmod -R go-rwx "$DATA/$n"
  ( umask 077; { echo "PORT=$P"; echo "MB_SECRET=$(openssl rand -hex 32)"; echo "MB_DATA=$DATA/$n"; echo "MB_CATALOGUE=$SITE/$n/js/catalogue.js"; echo "MB_BASE=https://$h"; echo "MB_LOGO=/assets/logo-resto.svg"; echo "NODE_ENV=production"
    node -e 'const f=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")),p=(s,n)=>String(s||"").normalize("NFC").replace(/[^\p{L}\p{N} \u2019&.\-]/gu," ").replace(/\s+/g," ").trim().slice(0,n);console.log(`MB_NOM="${p(f.nom,60)||"Restaurant"}"`);console.log(`MB_VILLE="${p(f.ville,60)}"`);console.log(`MB_ECOLES=${f.ecoles?1:""}`);if(/^[\w.+-]{1,60}@[\w.-]{3,60}$/.test(f.email||""))console.log(`MB_MAIL_BOUTIQUE=${f.email}`)' "$T/fiche.json"; } > "$CONF/$n.env" ) || { dire "$n" erreur "Réglages illisibles."; return; }
  rm -rf "$T"; systemctl enable -q --now "boonos@$n"; local i; for i in $(seq 1 40); do curl -fs -m 2 "http://127.0.0.1:$P/api/health" > /dev/null && break; sleep .5; done
  curl -fs -m 3 "http://127.0.0.1:$P/api/health" > /dev/null || { retirer "$n"; mv "$CONF/$n.env" "$CONF/$n.echec"; dire "$n" erreur "Le programme du restaurant ne démarre pas."; return; }
  vhost "$n" "$P" "$REL" non > "/etc/nginx/sites-available/boonos-$n"; ln -sfn "/etc/nginx/sites-available/boonos-$n" "/etc/nginx/sites-enabled/boonos-$n"; activer || { retirer "$n"; mv "$CONF/$n.env" "$CONF/$n.echec"; dire "$n" erreur "Le serveur web a refusé l’adresse."; return; }
  certbot certonly --webroot -w /var/www/mamaboon-gourmet/acme -d "$h" --non-interactive --quiet || { retirer "$n"; mv "$CONF/$n.env" "$CONF/$n.echec"; dire "$n" erreur "Le certificat de sécurité n’a pas été délivré."; return; }
  vhost "$n" "$P" "$REL" tls > "/etc/nginx/sites-available/boonos-$n"; activer || { retirer "$n"; mv "$CONF/$n.env" "$CONF/$n.echec"; dire "$n" erreur "Le serveur web a refusé l’adresse."; return; }
  [ "$(curl -s -m 8 -o /dev/null -w '%{http_code}' --resolve "$h:443:127.0.0.1" "https://$h/")" = 200 ] || { dire "$n" erreur "L’adresse ne répond pas."; return; }
  dire "$n" pret ""
}
for f in "$IN"/demandes/*; do [ -e "$f" ] || continue; n=$(basename "$f"); rm -f -- "$f"
  [[ "$n" =~ ^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$ ]] && [[ ! "$n" =~ ^(www|admin|api|apps?|boonos|boon|mamaboon|pos|caisse|kiosk|borne|kitchen|cuisine|kitchenapp|pickup|retrait|team|tickets|mini|mail)$|^(new|website|admin)- ]] || { echo "refused name"; continue; }
  un "$n"; done
