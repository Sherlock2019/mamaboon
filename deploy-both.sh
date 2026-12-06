#!/usr/bin/env bash
# Deploy (or roll back) MamaBoon Gourmet on BOTH live servers, one after the other (owner, 3 Dec 2026).
#   bash deploy-both.sh            A/B deploy on 100-31-100-157, then on 54-211-207-177
#   bash deploy-both.sh rollback   put the previous copy back on both
# Each server keeps serving until its new copy passes the checks; if the first fails, the second is not touched.
set -uo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
ok=0
# 6 Dec 2026: MamaBoon removed from 100-31-100-157 (owner); 54-211-207-177 is the only server now.
for cible in "$HOME/boonaws.sh|https://mamaboon-gourmet.54-211-207-177.sslip.io"; do
  ssh_="${cible%%|*}"; url="${cible##*|}"
  echo "=== $url"
  if ! MB_SSH="$ssh_" bash "$ICI/deploy-gourmet.sh" "$@" 2>&1 | tail -1 | tee /tmp/mb-deploy-last.log | grep -q '^live:'; then echo "FAILED on $url, stopping"; exit 1; fi
  echo "$url/ $(curl -s -o /dev/null -w '%{http_code}' "$url/") · api $(curl -s "$url/api/health")"
  ok=$((ok + 1))
done
echo "deployed on $ok server(s)"
