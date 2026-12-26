#!/usr/bin/env bash
# Refresh the STOPPED MamaBoon backup on the old EC2 100-31 from the live 54-211 (owner, 8 Dec 2026).
# It copies the live site (web files, order server, data, settings, service + nginx files) into
# /opt/mamaboon-backup on 100-31 (root only). It NEVER starts anything there: no service, no nginx site.
# To switch the backup ON (emergency, owner's decision):  ~/sshaws.sh 'sudo bash /opt/mamaboon-backup/start-backup.sh'
#
# Videos have no weight limit (owner, 26 Dec 2026): each one is sent once, alone, and kept from one copy to the next.
#
#   bash backup-100.sh            (also run at the end of every deploy-gourmet.sh)
set -euo pipefail
ICI=$(cd "$(dirname "$0")" && pwd)
LIVE="${MB_SSH:-$HOME/mamaboon.sh}"; BK="${BK_SSH:-$HOME/sshaws.sh}"
rel=$($LIVE 'basename "$(readlink -f /var/www/mamaboon-gourmet/current)"')
port=$($LIVE "grep -oP 'server 127\.0\.0\.1:\K899[34]' /etc/nginx/sites-available/mamaboon-gourmet | head -1")
app=$($LIVE "readlink -f /opt/mamaboon/slot-$port")
[[ -n "$rel" && -n "$app" ]] || { echo "backup: could not read the live layout"; exit 1; }
echo "backup: live site $rel, server $(basename "$app") (:$port)"
T=$(mktemp); trap 'rm -f "$T"' EXIT
$LIVE "sudo tar -C / --exclude=var/lib/mamaboon/videos -czf - var/www/mamaboon-gourmet/releases/$rel ${app#/} var/lib/mamaboon etc/mamaboon.env etc/systemd/system/mamaboon@.service etc/nginx/sites-available/mamaboon-gourmet usr/local/sbin/mamaboon-lien" > "$T"
[[ -s "$T" ]] || { echo "backup: empty archive"; exit 1; }
$BK 'umask 077; cat > /tmp/mb-backup.tgz' < "$T"
$BK 'umask 077; cat > /tmp/mb-start-backup.sh' < "$ICI/backup-100-start.sh"
$BK "sudo bash -s -- '$rel' '$app'" <<'EOF'
set -euo pipefail
REL=$1 APP=$2 B=/opt/mamaboon-backup S=/opt/mamaboon-backup.new
rm -rf $S; mkdir -m 700 -p $S/x $S/etc
tar -C $S/x -xzf /tmp/mb-backup.tgz
mv $S/x/var/www/mamaboon-gourmet/releases/$REL $S/www
mv $S/x$APP $S/app
mv $S/x/var/lib/mamaboon $S/data
mkdir -m 700 -p $S/data/videos; if [ -d $B/data/videos ]; then cp -al $B/data/videos/. $S/data/videos/; fi  # already received
mv $S/x/etc/mamaboon.env $S/x/etc/systemd/system/mamaboon@.service $S/x/usr/local/sbin/mamaboon-lien $S/etc/
mv $S/x/etc/nginx/sites-available/mamaboon-gourmet $S/etc/nginx-mamaboon-gourmet
mv /tmp/mb-start-backup.sh $S/start-backup.sh
rm -rf $S/x /tmp/mb-backup.tgz
echo "release=$REL server=$(basename $APP) copied=$(date -u +%FT%TZ)" > $S/VERSION
chown -R root:root $S; chmod -R go-rwx $S
# one folder, same as live (owner: no backup history): the new copy replaces the old one
rm -rf $B; mv $S $B
echo "backup on 100-31: $(cat $B/VERSION), $(du -sh $B | cut -f1)"
# proof it is NOT running
systemctl list-units --all --no-legend 'mamaboon*' | grep -q . && echo "WARNING: a mamaboon unit exists" || echo "not started: no mamaboon service"
ss -ltn | grep -qE ':899[0-9] ' && echo "WARNING: something listens on 899x" || echo "not started: nothing on ports 899x"
EOF
# the videos the second server does not have yet; a cut transfer leaves nothing half done and is tried again next time
LISTE='-maxdepth 1 -type f -regextype posix-extended -regex ".*/[0-9a-f]{24}\.(mp4|m4a|mp3)" -printf "%f %s\n"'
la=$($BK "sudo find /opt/mamaboon-backup/data/videos $LISTE" < /dev/null)
while read -r f n; do
  [[ -n "$f" ]] || continue; grep -qxF "$f $n" <<< "$la" && continue
  libre=$($BK 'df --output=avail -B1 /opt | tail -1' < /dev/null); [ "$libre" -gt $((n + 5000000000)) ] || { echo "WARNING: no room on 100-31 for video $f"; continue; }
  V=/opt/mamaboon-backup/data/videos
  if $LIVE "sudo cat /var/lib/mamaboon/videos/$f" < /dev/null | $BK "sudo sh -c 'umask 077; cat > $V/$f.tmp && [ \$(stat -c %s $V/$f.tmp) = $n ] && mv $V/$f.tmp $V/$f || { rm -f $V/$f.tmp; exit 1; }'"; then echo "video copied: $f, $((n / 1000000)) MB"; else echo "WARNING: video $f not copied, tried again next time"; fi
done <<< "$($LIVE "sudo find /var/lib/mamaboon/videos $LISTE" < /dev/null)"
