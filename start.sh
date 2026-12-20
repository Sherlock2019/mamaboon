#!/usr/bin/env bash
# Runs the site and the order server on this computer, with its own test data (server/data, never the live data).
#   ./start.sh         start, wait until it answers, print the addresses
#   ./start.sh stop    stop it
set -euo pipefail
cd "$(dirname "$0")"; PORT="${PORT:-8990}"; D=server/data; mkdir -p "$D/mails-locaux"; PID="$D/start.pid"; U="http://127.0.0.1:$PORT"
vivant() { [ -f "$PID" ] && grep -qa 'server/server.mjs' "/proc/$(cat "$PID")/cmdline" 2>/dev/null; }
if [ "${1:-}" = stop ]; then if vivant; then kill "$(cat "$PID")"; echo "stopped"; else echo "not running"; fi; rm -f "$PID"; exit; fi
if vivant; then echo "already running: $U"; exit; fi
curl -s -m 2 -o /dev/null "$U/" && { echo "port $PORT is used by another program: PORT=8992 ./start.sh"; exit 1; }
[ -f "$D/secret" ] || (umask 077; head -c 32 /dev/urandom | base64 > "$D/secret")
PORT=$PORT MB_DATA="$PWD/$D" MB_STATIC="$PWD/gourmet" MB_BASE="$U" MB_ZELTY=0 MB_MAIL_DIR="$PWD/$D/mails-locaux" MB_SECRET="$(cat "$D/secret")" setsid nohup node server/server.mjs < /dev/null > "$D/start.log" 2>&1 &
echo $! > "$PID"
for _ in $(seq 1 40); do curl -fs -m 2 "$U/api/health" > /dev/null && break; sleep .25; done
curl -fs -m 2 "$U/api/health" > /dev/null || { echo "did not start:"; tail -20 "$D/start.log"; exit 1; }
echo "Site     $U/"; echo "Admin    $U/admin.html"; echo "Counter  $U/caisse.html"; echo "Kitchen  $U/cuisine.html"; echo "Apps     $U/applis.html"; echo "Stop     ./start.sh stop"
