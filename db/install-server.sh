#!/usr/bin/env bash
# One-time (safe to re-run) setup of the AI-ready database on the MamaBoon server (owner, 8 Dec 2026):
# PostgreSQL + pgvector, local only (no network port opened), database "mamaboon" owned by the OS user mamaboon
# (peer login, no password), and a systemd timer that mirrors the site's files into it every 5 minutes.
# The site itself is not touched: it keeps reading and writing its JSON files.
#   ~/mamaboon.sh 'sudo bash -s' < db/install-server.sh
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
V=$(apt-cache policy postgresql | grep -oP 'Candidate: \K[0-9]+' || true); V=${V:-18}
dpkg -s postgresql-$V >/dev/null 2>&1 && dpkg -s postgresql-$V-pgvector >/dev/null 2>&1 \
  || nice -n 15 apt-get install -y -q postgresql-$V postgresql-$V-pgvector >/dev/null
echo "postgresql $V + pgvector installed"
C=/etc/postgresql/$V/main/conf.d; mkdir -p $C
# small box (2 CPU, 4 GB, the shop site runs here too): modest memory, local socket only
cat > $C/mamaboon.conf <<'EOF'
listen_addresses = 'localhost'
shared_buffers = 128MB
work_mem = 8MB
maintenance_work_mem = 64MB
max_connections = 20
EOF
systemctl enable -q postgresql; systemctl restart postgresql
sudo -u postgres psql -X -q -tc "SELECT 1 FROM pg_roles WHERE rolname='mamaboon'" | grep -q 1 || sudo -u postgres createuser mamaboon
sudo -u postgres psql -X -q -tc "SELECT 1 FROM pg_database WHERE datname='mamaboon'" | grep -q 1 || sudo -u postgres createdb -O mamaboon mamaboon
sudo -u postgres psql -X -q -d mamaboon -c 'CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS unaccent;'
# the sync, run from the LIVE slot (the one nginx serves), as the mamaboon user
cat > /usr/local/sbin/mamaboon-pg-sync <<'EOF'
#!/bin/bash
set -e
P=$(grep -oP 'server 127\.0\.0\.1:\K899[34]' /etc/nginx/sites-available/mamaboon-gourmet | head -1); S=/opt/mamaboon/slot-$P
[ -f $S/sync-pg.mjs ] || { echo "no sync script in $S yet"; exit 0; }
export PGDATABASE=mamaboon PGHOST=/var/run/postgresql
H=$(md5sum < $S/schema.sql | cut -c1-32)
if [ "$(cat /var/lib/mamaboon-pg/schema.md5 2>/dev/null)" != "$H" ]; then psql -X -q -v ON_ERROR_STOP=1 -f $S/schema.sql 2>&1 | grep -v NOTICE || true; echo "$H" > /var/lib/mamaboon-pg/schema.md5; fi
MB_DATA=/var/lib/mamaboon MB_CATALOGUE=$S/catalogue.js exec /usr/bin/node $S/sync-pg.mjs
EOF
chmod 755 /usr/local/sbin/mamaboon-pg-sync
mkdir -p /var/lib/mamaboon-pg; chown mamaboon:mamaboon /var/lib/mamaboon-pg; chmod 700 /var/lib/mamaboon-pg
cat > /etc/systemd/system/mamaboon-pg-sync.service <<'EOF'
[Unit]
Description=MamaBoon: mirror the site data into PostgreSQL (AI-ready, RAG passages)
After=postgresql.service
[Service]
Type=oneshot
User=mamaboon
Nice=15
ExecStart=/usr/local/sbin/mamaboon-pg-sync
TimeoutStartSec=300
MemoryMax=400M
EOF
cat > /etc/systemd/system/mamaboon-pg-sync.timer <<'EOF'
[Unit]
Description=MamaBoon PostgreSQL sync every 5 minutes
[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload; systemctl enable -q --now mamaboon-pg-sync.timer
echo "timer: $(systemctl is-active mamaboon-pg-sync.timer)"
