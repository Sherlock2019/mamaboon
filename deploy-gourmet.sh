#!/usr/bin/env bash
# A/B deploy of the site and the order server to EC2. The live copy keeps serving until the new one passes its checks.
#   bash deploy-gourmet.sh            tests, upload, check the new copy, switch
#   bash deploy-gourmet.sh rollback   put the previous copy back (site + server)
# Target: the MamaBoon EC2 15.237.116.247 (~/boonaws.sh). Since 6 Dec 2026 MamaBoon no longer runs on the shared
# EC2 100-31-100-157 (owner asked to remove it); do not point MB_SSH at ~/sshaws.sh. Each deploy also copies the
# new version, STOPPED, to /opt/mamaboon-backup on 100-31 (backup-100.sh; never started there).
# Orders and settings live in /var/lib/mamaboon and are backed up, never touched, by a deploy.
set -euo pipefail
SSH="${MB_SSH:-$HOME/boonaws.sh} -o BatchMode=yes -o ConnectTimeout=15"
ICI="$(cd "$(dirname "$0")" && pwd)"

if [ "${1:-}" = rollback ]; then
  $SSH 'sudo bash -s' <<'EOF'
set -e
R=/var/www/mamaboon-gourmet; S=/etc/nginx/sites-available/mamaboon-gourmet
P=$(readlink -f $R/previous); [ -f "$P/index.html" ] || { echo "no previous copy"; exit 1; }
C=$(readlink -f $R/current); NOW=$(grep -oP 'server 127\.0\.0\.1:\K899[34]' $S | head -1); OLD=$([ "$NOW" = 8993 ] && echo 8994 || echo 8993)
if curl -fs -m 5 http://127.0.0.1:$OLD/api/health >/dev/null; then sed -i "s/server 127.0.0.1:$NOW;/server 127.0.0.1:$OLD;/" $S; nginx -t 2>/dev/null && systemctl reload nginx; fi
ln -sfn "$P" $R/current.new; mv -T $R/current.new $R/current; ln -sfn "$C" $R/previous
echo "live: $P, server port $OLD"
EOF
  bash "$ICI/backup-100.sh" || echo "note: the 100-31 copy was not updated"
  exit
fi

# every suite, side by side (own ports and data folders); one failure stops the deploy
TL=$(mktemp -d); PIDS=(); KO=0
lancer() { MB_PARTIE="${2:-}" timeout 290 node "$1" > "$TL/$(basename "$1")${2:+-$2}.log" 2>&1 & PIDS+=($!); }
# this one measures a speed (150,000 sales in under 3 s): alone, before the others, or it measures the 28 suites around it (31 Dec 2026)
lancer "$ICI/server/test-classement.mjs"; wait "${PIDS[0]}" || KO=1
for f in "$ICI"/server/test*.mjs; do case "$f" in *accueil-video*|*bande-page*|*test-plats*|*test-entete*|*test-luge*|*test-budget*|*test-calendrier*|*test-classement*) ;; *) while [ "$(jobs -rp | wc -l)" -ge 6 ]; do sleep .3; done; lancer "$f";; esac; done  # six at a time: all 30 at the same second, some servers were not up in 4 s on a busy PC (2 Jan 2027)
# the suites that open a browser start once most of the others are over: all at once, its pages time out on a busy PC (29 Dec 2026)
# (31 Dec 2026: 60 s was too short, three browsers were still open and the budget pages stayed empty: now all the others are over first, and these two before the video parts)
for i in $(seq 1 175); do [ "$(jobs -rp | wc -l)" -eq 0 ] && break; sleep 1; done; lancer "$ICI/server/test-budget.mjs"; lancer "$ICI/server/test-calendrier.mjs"; wait "${PIDS[-1]}" || KO=1; wait "${PIDS[-2]}" || KO=1; lancer "$ICI/server/test-bande-page.mjs"; lancer "$ICI/server/test-plats.mjs"; wait "${PIDS[-1]}" || KO=1; wait "${PIDS[-2]}" || KO=1; lancer "$ICI/server/test-entete.mjs"; wait "${PIDS[-1]}" || KO=1; lancer "$ICI/server/test-luge.mjs"; wait "${PIDS[-1]}" || KO=1
# its six parts, two at a time; 290 s each: part 6 alone takes 153 s and was cut at 170 s (1 Jan 2027)
for p in 1 2 3 4 5 6; do lancer "$ICI/server/test-accueil-video.mjs" $p; case $p in 2|4) true;; *) false;; esac && { wait "${PIDS[-1]}" || KO=1; wait "${PIDS[-2]}" || KO=1; }; done
for p in "${PIDS[@]}"; do wait "$p" || KO=1; done
tail -n 1 "$TL"/*.log; [ "$KO" = 0 ] || { grep -h '^FAIL' "$TL"/*.log || true; echo "TESTS FAILED, nothing deployed ($TL)"; exit 1; }
STAMP=$(date +%Y%m%d-%H%M%S)
# only the files that differ from the live copy are sent (deploy-assembler.sh): the server's list, ours, and the difference
P=$(mktemp -d); mkdir "$P/gourmet"
(cd "$ICI/gourmet" && find . -type f ! -path ./README.md ! -path ./assets/logo-source-en.png -print0 | sort -z | xargs -0 sha256sum) > "$P/liste.sha256"
$SSH 'cd "$(readlink -f /var/www/mamaboon-gourmet/current)" && find . -type f -print0 | xargs -0 nice -n 10 sha256sum' > "$P/vif.txt" || { echo "the live copy cannot be read, nothing deployed"; exit 1; }
sort "$P/liste.sha256" > "$P/a"; sort "$P/vif.txt" > "$P/b"; comm -23 "$P/a" "$P/b" | sed -E 's/^[0-9a-f]{64} [ *]//' > "$P/change.txt"
tar -C "$ICI/gourmet" -c --verbatim-files-from -T "$P/change.txt" | tar -C "$P/gourmet" -x; echo "$(wc -l < "$P/change.txt") files changed of $(wc -l < "$P/liste.sha256"), $(du -sh "$P/gourmet" | cut -f1)"
tar -C "$ICI" --exclude=server/test.mjs --exclude=server/test-solution.mjs --exclude=server/test-entete.mjs --exclude=server/test-luge.mjs --exclude=server/test-resto.mjs --exclude=server/essai-resto.mjs --exclude=server/test-canaux-previsions.mjs --exclude=server/test-objectif.mjs --exclude=server/test-entreprises-partenaires.mjs --exclude=server/parcours.mjs --exclude=server/test-v2.mjs --exclude=server/test-enseigne.mjs --exclude=server/test-tarifs.mjs --exclude=server/test-livraison.mjs --exclude=server/test-groupes.mjs --exclude=server/test-promos.mjs --exclude=server/test-cuisine.mjs --exclude=server/test-bonus.mjs --exclude=server/test-sante.mjs --exclude=server/test-routines.mjs --exclude=server/test-quotidien.mjs --exclude=server/test-themes.mjs --exclude=server/test-carrousel.mjs --exclude=server/test-chanson.mjs --exclude=server/test-accueil-video.mjs --exclude=server/test-dernieres.mjs --exclude=server/test-budget.mjs --exclude=server/data --exclude=server/test-remise.mjs --exclude=server/test-campagnes.mjs --exclude=server/test-suivi-equipe.mjs --exclude=server/test-calendrier.mjs --exclude=server/test-postes.mjs --exclude=server/test-classement.mjs --exclude=server/test-points.mjs --exclude=server/test-aisight-studio.mjs --exclude=server/test-bande.mjs --exclude=server/test-bande-page.mjs --exclude=server/test-plats.mjs -cz server db -C "$P" gourmet liste.sha256 | $SSH "cat > /tmp/mamaboon-$STAMP.tgz"
rm -rf "$P"
{ cat "$ICI/deploy-assembler.sh"; cat <<'EOF'
set -e; trap 'echo "STOPPED (code $?), live copy untouched unless a live: line is above, at: $BASH_COMMAND"' ERR
R=/var/www/mamaboon-gourmet; S=/etc/nginx/sites-available/mamaboon-gourmet; N=$R/releases/$STAMP; A=/opt/mamaboon/releases/$STAMP; T=$(mktemp -d)
tar -xzf /tmp/mamaboon-$STAMP.tgz -C $T --no-same-owner; rm /tmp/mamaboon-$STAMP.tgz
assembler "$(readlink -f $R/current)" $N $T || exit 1
mkdir -p $A; cp $T/server/*.mjs $T/server/tz-pays.json $A/; cp $N/js/catalogue.js $N/js/gestion.js $N/js/code128.js $N/js/fiches.js $A/; cp $T/db/sync-pg.mjs $T/db/schema.sql $A/ 2>/dev/null || true; rm -rf $T
for k in $(grep -m1 'const MENU' $N/js/admin.js | grep -oP "\['\K[a-z0-9]+(?=', )"); do cp $N/admin.html $N/admin.$k.html; done  # one address per admin section: admin.ventes.html (owner, 20 Dec 2026)
chown -R root:root $N $A; chmod -R a+rX $N $A
# videos have no weight limit (owner, 26 Dec 2026): one copy of each (hard link, no extra space), not one in every archive
if [ -d /var/lib/mamaboon ]; then
  mkdir -p /root/mamaboon-backups/videos; c=0; tar -C /var/lib --exclude=mamaboon/videos -czf /root/mamaboon-backups/data-$STAMP.tgz mamaboon || c=$?; [ $c -le 1 ]; gzip -t /root/mamaboon-backups/data-$STAMP.tgz  # code 1 = a file changed while being read (the site is live), the archive is good
  if [ -d /var/lib/mamaboon/videos ]; then find /var/lib/mamaboon/videos -maxdepth 1 -type f ! -name '*.part' -exec cp -al --update=none -t /root/mamaboon-backups/videos {} + || cp -aln /var/lib/mamaboon/videos/*.m* /root/mamaboon-backups/videos/ || echo "note: videos not all copied"; fi
  ls -1t /root/mamaboon-backups/*.tgz | tail -n +31 | xargs -r rm --
fi
NOW=$(grep -oP 'server 127\.0\.0\.1:\K899[34]' $S | head -1 || true); NEW=$([ "$NOW" = 8993 ] && echo 8994 || echo 8993)
ln -sfn $A /opt/mamaboon/slot-$NEW; systemctl restart mamaboon@$NEW; systemctl enable -q mamaboon@$NEW
for i in $(seq 1 40); do curl -fs -m 2 http://127.0.0.1:$NEW/api/health >/dev/null && break; sleep .5; done
curl -fs -m 3 http://127.0.0.1:$NEW/api/health || { echo "SERVER CHECK FAILED, live copy untouched"; exit 1; }; echo
ln -sfn $N $R/next
for f in js/classement.js js/addition.js js/calendrier.js js/retrouver.js applis.html applis/MamaBoon-Caisse.apk applis/MamaBoon-Cuisine.apk applis/MamaBoon-Borne.apk applis/MamaBoon-Retrait.apk applis/MamaBoon-Tickets.apk tickets.html js/tickets.js js/ticket.js css/tickets.css css/ticket.css manifest-tickets.json assets/tickets-192.png assets/tickets-512.png assets/ticket/logo.webp assets/borne-192.png assets/retrait-192.png cuisine.html caisse.html js/a-jour.js js/chanson.js js/tablette.js js/routines.js js/cuisine.js js/caisse.js css/tablette.css manifest-cuisine.json manifest-caisse.json assets/cuisine-512.png assets/caisse-512.png index.html business.html rejoindre.html croisiere.html market.html inscription.html epicerie.html produit.html trattoria.html panier.html boutiques.html culture.html commande.html recettes.html js/recettes.js assets/recettes/banh-xeo.webp credits-photos.html assets/produits/badiane.webp admin.html menu.html franchise.html cgv.html 404.html manifest.json sw.js assets/app-512.png css/site.css css/polices.css js/catalogue.js js/en.js js/site.js js/v2.js js/groupe.js js/promos.js js/promos-staff.js css/promos.css js/qr.js js/lien-groupe.js js/groupes-staff.js css/lien-groupe.css js/compte.js css/v2.css js/admin-v2.js js/admin-objectif.js js/admin-themes.js js/admin-carrousel.js js/admin-dernieres.js js/admin-applis.js js/admin-codes.js js/admin-flux.js js/code128.js js/scan-ticket.js js/jsqr.js js/qr.js js/admin-langue.js js/admin-en-mots.js js/dernieres.js js/neige.js js/bonshommes.js js/luge.js js/projecteur.js assets/projecteur.webp assets/interrupteur.webp js/horloge.js js/ciel.js js/theme.js css/theme.css js/chanson.js css/chanson.css assets/chanson/mamaboon.m4a assets/chanson/video.webp assets/chanson/semaine.webp assets/themes/noel-1280.mp4 assets/themes/noel-854.mp4 assets/themes/noel-musique.mp3 assets/themes/luge-photos.webp assets/themes/noel-gauche.webp assets/themes/nouvelan-gauche.webp assets/themes/tet-gauche.webp js/admin.js js/architecture.js css/architecture.css js/gestion.js js/ventes.js js/frequentation.js assets/logo-fr.webp; do
  c=$(curl -s -o /dev/null -m 10 -w '%{http_code}' http://127.0.0.1:8991/$f); [ "$c" = 200 ] || { echo "CHECK FAILED $f $c, live copy untouched"; exit 1; }
done
if [ -n "$NOW" ]; then sed -i "s/server 127.0.0.1:$NOW;/server 127.0.0.1:$NEW;/" $S; nginx -t 2>/dev/null || { sed -i "s/server 127.0.0.1:$NEW;/server 127.0.0.1:$NOW;/" $S; echo "nginx refused, live copy untouched"; exit 1; }; systemctl reload nginx; fi
[ -e $R/current ] && ln -sfn "$(readlink -f $R/current)" $R/previous
ln -sfn $N $R/current.new; mv -T $R/current.new $R/current
echo "live: $N, server port $NEW (previous copy still running for rollback)"
EOF
} | $SSH "sudo STAMP=$STAMP bash -s"
# push the same version to the stopped copy on 100-31, /opt/mamaboon-backup (owner, 8 Dec 2026); never fails the deploy
bash "$ICI/backup-100.sh" || echo "note: the 100-31 copy was not updated (the live deploy is fine)"
