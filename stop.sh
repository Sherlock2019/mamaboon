#!/usr/bin/env bash
# Maintenance switch for MamaBoon Gourmet, on BOTH live servers (owner, 3 Dec 2026).
#   bash stop.sh            maintenance ON: visitors see a "back soon" page (HTTP 503), the admin keeps working,
#                           online orders pause. Asks for confirmation (add -y to skip).
#   bash stop.sh off        back online at once
#   bash stop.sh status     state of each server
#   MB_SERVEURS=1 or 2      only the first (100-31-100-157) or second (54-211-207-177) server
# The first run installs a small nginx rule (config backed up, checked with nginx -t, restored if the check fails).
# After that, on/off only creates or removes a flag file: no restart, nothing else on the site changes.
set -uo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
SERVEURS=("$HOME/sshaws.sh|https://mamaboon-gourmet.100-31-100-157.sslip.io" "$HOME/boonaws.sh|https://mamaboon-gourmet.54-211-207-177.sslip.io")
[ -n "${MB_SERVEURS:-}" ] && SERVEURS=("${SERVEURS[$((MB_SERVEURS - 1))]}")
ACTION="${1:-on}"; [ "$ACTION" = "-y" ] && ACTION=on
case "$ACTION" in on|off|status) ;; *) echo "usage: bash stop.sh [on|off|status] [-y]"; exit 2;; esac
if [ "$ACTION" = on ] && [[ " $* " != *" -y "* ]]; then
  read -r -p "Mettre MamaBoon Gourmet en maintenance sur ${#SERVEURS[@]} serveur(s) ? Les visiteurs verront la page « De retour très vite ». [o/N] " r
  [[ "$r" =~ ^[oOyY]$ ]] || { echo "Annulé."; exit 1; }
fi
for s in "${SERVEURS[@]}"; do
  SSH="${s%%|*} -o BatchMode=yes -o ConnectTimeout=15"; URL="${s##*|}"
  echo "=== $URL"
  if [ "$ACTION" != status ]; then $SSH "cat > /tmp/mb-maintenance.html" < "$ICI/maintenance.html" || { echo "server unreachable"; continue; }; fi
  $SSH "sudo ACTION=$ACTION bash -s" <<'EOF'
set -e
S=/etc/nginx/sites-available/mamaboon-gourmet; W=/var/www/mamaboon-gourmet; FLAG=$W/maintenance.on
if [ "$ACTION" != status ]; then install -m 644 /tmp/mb-maintenance.html $W/maintenance.html; rm -f /tmp/mb-maintenance.html; fi
if [ "$ACTION" != status ] && ! grep -q 'mb_maint' $S; then
  B=/etc/nginx/mamaboon-gourmet.bak-maint-$(date +%Y%m%d-%H%M%S); cp $S $B
  # insert the rule in the public HTTPS block, right after its "root .../current;" line
  python3 - "$S" <<'PY'
import sys, re
p = sys.argv[1]; t = open(p).read()
regle = """
    # maintenance switch (stop.sh): visitors get a 503 page, the owner's admin keeps working
    set $mb_maint 0;
    if (-f /var/www/mamaboon-gourmet/maintenance.on) { set $mb_maint 1; }
    if ($request_uri ~ "^/(admin\\.html|api/admin|js/|css/|assets/|maintenance\\.html|manifest\\.json|favicon)") { set $mb_maint 0; }
    if ($mb_maint) { return 503; }
    error_page 503 /maintenance.html;
    location = /maintenance.html { root /var/www/mamaboon-gourmet; add_header Retry-After 1800 always; add_header Cache-Control "no-store" always; }
"""
i = t.find("root /var/www/mamaboon-gourmet/current;")
if i < 0: sys.exit("root line not found")
j = t.find("\n", i)
open(p, "w").write(t[:j + 1] + regle + t[j + 1:])
PY
  if nginx -t 2>/dev/null; then systemctl reload nginx; echo "nginx rule installed (backup $B)"; else cp $B $S; nginx -t 2>/dev/null && systemctl reload nginx; echo "NGINX CHECK FAILED: config restored, nothing changed"; exit 1; fi
fi
[ "$ACTION" = on ] && touch $FLAG
[ "$ACTION" = off ] && rm -f $FLAG
if [ -f $FLAG ]; then echo "state: MAINTENANCE (since $(date -r $FLAG '+%d/%m %H:%M'))"; else echo "state: online"; fi
EOF
  echo "public page: $(curl -s -o /dev/null -w '%{http_code}' "$URL/") · admin: $(curl -s -o /dev/null -w '%{http_code}' "$URL/admin.html")"
done
