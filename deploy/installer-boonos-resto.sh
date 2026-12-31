#!/bin/bash
# Once on the server, as root: what « Créer le BoonOS » needs. Adds files only; MamaBoon's own services and addresses are not changed.
set -eu; ICI=$(cd "$(dirname "$0")" && pwd)
DOM=${1:?domain, e.g. mamaboon.15-237-116-247.sslip.io}
id boonos > /dev/null 2>&1 || useradd --system --home-dir /var/lib/boonos --shell /usr/sbin/nologin boonos
install -d -m 711 /var/lib/boonos /var/lib/boonos/data; install -d -m 755 /var/lib/boonos/etat /var/www/boonos /opt/boonos; install -d -m 700 /etc/boonos
install -m 755 "$ICI/boonos-resto.sh" /usr/local/sbin/boonos-resto.sh
cat > /etc/systemd/system/boonos@.service <<'EOF'
[Unit]
Description=BoonOS of the restaurant %i
After=network-online.target
[Service]
User=boonos
EnvironmentFile=/etc/boonos/%i.env
WorkingDirectory=/var/lib/boonos/data/%i
ExecStart=/usr/bin/node --max-old-space-size=128 /opt/boonos/%i/server.mjs
Restart=on-failure
RestartSec=2
UMask=0077
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
# a restaurant sees its own data and nobody else's
TemporaryFileSystem=/var/lib/boonos/data:ro
BindPaths=/var/lib/boonos/data/%i
ReadWritePaths=/var/lib/boonos/data/%i
InaccessiblePaths=-/var/lib/mamaboon -/etc/mamaboon.env -/root
MemoryMax=300M
CPUQuota=60%
[Install]
WantedBy=multi-user.target
EOF
cat > /etc/systemd/system/boonos-resto.service <<'EOF'
[Unit]
Description=Makes the BoonOS asked in Boon OS Factory
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/boonos-resto.sh
Nice=10
EOF
cat > /etc/systemd/system/boonos-resto.path <<'EOF'
[Unit]
Description=Watches the restaurants asked in Boon OS Factory
[Path]
DirectoryNotEmpty=/var/lib/mamaboon/restos/demandes
[Install]
WantedBy=multi-user.target
EOF
install -d -o mamaboon -g mamaboon -m 700 /var/lib/mamaboon/restos /var/lib/mamaboon/restos/demandes /var/lib/mamaboon/restos/prets
grep -q '^MB_RESTOS_DOMAINE=' /etc/mamaboon.env || printf 'MB_RESTOS_DOMAINE=%s\nMB_RESTOS_ETAT=/var/lib/boonos/etat\n' "$DOM" >> /etc/mamaboon.env
systemctl daemon-reload; systemctl enable -q --now boonos-resto.path; systemctl is-active boonos-resto.path
