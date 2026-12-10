#!/usr/bin/env bash
# MamaBoon: WhatsApp alert for each new customer feedback (owner, 10 Dec 2026).
# Runs on the owner's PC (WSL), where OpenClaw is linked to WhatsApp, every 2 minutes (systemd user timer
# mamaboon-avis-alerte.timer). It asks the shop's server for the feedback newer than the last one it sent,
# sends one WhatsApp per feedback, and remembers the last one sent; if the PC was off, the alerts follow when it is on.
#   Settings: ~/.config/mamaboon-alertes.env  MB_URL=https://… MB_ALERTES_JETON=<same key as MB_ALERTES_JETON on the server>
#   Target:   ALERTE_CHANNEL / ALERTE_TARGET there, else NOTIFY_CHANNEL / NOTIFY_TARGET from ~/.config/notify-done.env
#   --test    send one test message and exit
set -u
export PATH="$HOME/.npm-global/bin:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
CONF=${MB_ALERTES_CONF:-~/.config/mamaboon-alertes.env}; [ -f "$CONF" ] || { echo "missing $CONF"; exit 1; }
. "$CONF"; [ -f ~/.config/notify-done.env ] && . ~/.config/notify-done.env
CH="${ALERTE_CHANNEL:-${NOTIFY_CHANNEL:-whatsapp}}"; TGT="${ALERTE_TARGET:-${NOTIFY_TARGET:-${NOTIFY_WHATSAPP:-}}}"
[ -n "$TGT" ] || { echo "no WhatsApp target"; exit 1; }
ETAT=${MB_ALERTES_ETAT:-~/.local/state/mamaboon-avis-dernier}; LOG=~/.local/state/mamaboon-avis-alerte.log; mkdir -p ~/.local/state
PREFIXE=${MB_ALERTES_PREFIXE:-}   # e.g. "TEST · " for an end-to-end check against a test server
log() { echo "$(date -Is) $*" >> "$LOG"; }
envoyer() { openclaw message send --channel "$CH" --target "$TGT" -m "$1" >/dev/null 2>&1; }

if [ "${1:-}" = "--test" ]; then envoyer "🔔 MamaBoon : test de l’alerte avis clients. Chaque nouvel avis arrivera ici." && echo "test sent" || { echo "test failed"; exit 1; }; exit 0; fi
exec 9>/tmp/mamaboon-avis-alerte.lock; flock -n 9 || exit 0
# first run: start from now (never flood the phone with old feedback)
[ -s "$ETAT" ] || { date -u +%Y-%m-%dT%H:%M:%S.000Z > "$ETAT"; log "started, alerts from $(cat "$ETAT")"; exit 0; }

T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
if ! curl -fsS -m 25 -H "Authorization: Bearer $MB_ALERTES_JETON" "$MB_URL/api/alertes/avis?apres=$(cat "$ETAT")" -o "$T/l.json"; then log "server not reachable, retry next run"; exit 0; fi
# one text file per feedback, oldest first, named by its time
node -e '
const fs = require("fs"), [f, dir, url] = process.argv.slice(1), l = JSON.parse(fs.readFileSync(f, "utf8"));
const BQ = { antibes: "Antibes", sophia: "Sophia Antipolis", site: "site internet" };
l.forEach((a, i) => {
  const t = [`🔔 Nouvel avis MamaBoon (${BQ[a.boutique] || a.boutique})` + (a.note ? ` ${"★".repeat(a.note)}${"☆".repeat(5 - a.note)}` : "")];
  if (a.message) t.push(`💬 ${a.message}`);
  if (a.plats) t.push(`🍜 Plat souhaité : ${a.plats}`);
  if (a.idees) t.push(`💡 Idée : ${a.idees}`);
  t.push(`👤 ${a.prenom || "Anonyme"}${a.rappel ? " · souhaite une réponse (e-mail dans l’admin)" : a.email ? " · a laissé son e-mail" : ""}`);
  t.push(`👉 ${url}/admin.html (Avis clients)`);
  fs.writeFileSync(`${dir}/${String(i).padStart(3, "0")}.txt`, t.join("\n"));
  fs.writeFileSync(`${dir}/${String(i).padStart(3, "0")}.le`, a.le);
});' "$T/l.json" "$T" "$MB_URL" || { log "unreadable answer"; exit 0; }
n=0
for m in "$T"/*.txt; do
  [ -e "$m" ] || break
  if envoyer "$PREFIXE$(cat "$m")"; then cp "${m%.txt}.le" "$ETAT"; n=$((n + 1)); else log "WhatsApp send failed, retry next run"; break; fi
done
[ $n -gt 0 ] && log "$n alert(s) sent"
exit 0
