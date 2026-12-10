#!/usr/bin/env bash
# Install the WhatsApp feedback alert on the owner's PC (WSL), and its key on the shop server (once).
#   bash ops/install-avis-alerte.sh            key in /etc/mamaboon.env (backup first) + ~/.config/mamaboon-alertes.env + timer
# The server reads the key when a slot starts: run deploy-gourmet.sh afterwards (A/B, no downtime).
set -euo pipefail
ICI=$(cd "$(dirname "$0")/.." && pwd); SSH=${SSH:-$HOME/mamaboon.sh}
URL=${MB_URL:-https://new-mamaboon.fr.com.54-211-207-177.sslip.io}
CONF=~/.config/mamaboon-alertes.env
if [ -f "$CONF" ] && grep -q '^MB_ALERTES_JETON=' "$CONF"; then . "$CONF"; J=$MB_ALERTES_JETON; else J=$(openssl rand -hex 32); fi
# server: back up the env, then set the key (replace or add); the value travels on stdin, never on a command line
printf '%s' "$J" | $SSH 'set -e; K=$(cat); S=$(date +%Y%m%d-%H%M%S); sudo cp -a /etc/mamaboon.env /root/mamaboon.env.bak-$S; echo "env backup: /root/mamaboon.env.bak-$S"
  if sudo grep -q "^MB_ALERTES_JETON=" /etc/mamaboon.env; then sudo sed -i "s#^MB_ALERTES_JETON=.*#MB_ALERTES_JETON=$K#" /etc/mamaboon.env; else echo "MB_ALERTES_JETON=$K" | sudo tee -a /etc/mamaboon.env >/dev/null; fi
  echo "server key set ($(sudo grep -c "^MB_ALERTES_JETON=" /etc/mamaboon.env) line)"'
# PC: settings (mode 600), script, systemd user timer
umask 077; mkdir -p ~/.config; printf 'MB_URL=%s\nMB_ALERTES_JETON=%s\n' "$URL" "$J" > "$CONF"; chmod 600 "$CONF"
install -m 755 "$ICI/ops/avis-alerte-whatsapp.sh" ~/bin/mamaboon-avis-alerte.sh
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/mamaboon-avis-alerte.service <<EOF
[Unit]
Description=MamaBoon: WhatsApp alert for new customer feedback
[Service]
Type=oneshot
ExecStart=%h/bin/mamaboon-avis-alerte.sh
EOF
cat > ~/.config/systemd/user/mamaboon-avis-alerte.timer <<EOF
[Unit]
Description=MamaBoon feedback alert every 2 minutes
[Timer]
OnBootSec=1min
OnUnitActiveSec=2min
Persistent=true
[Install]
WantedBy=timers.target
EOF
systemctl --user daemon-reload; systemctl --user enable --now mamaboon-avis-alerte.timer
echo "timer: $(systemctl --user is-active mamaboon-avis-alerte.timer)"
