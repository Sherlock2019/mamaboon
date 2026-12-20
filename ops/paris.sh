#!/usr/bin/env bash
# MamaBoon standby server in Paris (eu-west-3): an exact clone of the live server, normally switched OFF (owner, 20 Dec 2026).
#   ops/paris.sh etat          state, address, open ports
#   ops/paris.sh copier        start it, copy everything from the live server, switch it off again (daily, Windows task « MamaBoon Paris »)
#   ops/paris.sh essai         copy, create every address with its certificate, start every app, open to THIS computer only
#   ops/paris.sh golive --oui  Paris becomes the shop: last copy, open to everyone, the old addresses redirect to Paris
#   ops/paris.sh adresses      every link
#   ops/paris.sh eteindre      close the network and switch it off
#   ops/paris.sh ssh 'cmd'     run a command on it
# Until golive its network stays closed, so it can neither send a customer e-mail nor take an order in place of the live shop.
# Since 20 Dec 2026 (22:20, owner) Paris IS the live shop and the US server is stopped: never stop Paris, its address would change.
#   ops/paris.sh acces         this computer's address changed: let its SSH in again
# The address changes at each start (no Elastic IP): the script renames every link and makes new certificates each time.
set -euo pipefail
export AWS_PAGER=""; R="--region eu-west-3"; VM=i-0c5491b2272d70ace; SG=sg-02aa4a747717a97bd
LIVE="$HOME/mamaboon-us.sh"; VIP=54.211.207.177; VD=${VIP//./-}
O=(-i "$HOME/.ssh/awsssh.pem" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o HostKeyAlias=mamaboon-paris -o "UserKnownHostsFile=$HOME/.ssh/known_hosts_paris" -o ConnectTimeout=6 -o ServerAliveInterval=30)
dit() { echo "$(date +%H:%M:%S) $*"; }
champ() { aws ec2 describe-instances $R --instance-ids $VM --query "Reservations[0].Instances[0].$1" --output text; }
moi() { local i; i=$(curl -s -m 10 https://checkip.amazonaws.com); [[ $i =~ ^[0-9.]+$ ]] || { echo "this computer's address was not found" >&2; exit 1; }; echo "$i"; }
regles() { aws ec2 describe-security-group-rules $R --filters Name=group-id,Values=$SG --query "SecurityGroupRules[?IsEgress==\`$1\`].SecurityGroupRuleId" --output text; }
# entree "80=0.0.0.0/0" ... : exactly these doors, plus SSH from this computer
entree() { local r x; r=$(regles false); [ -z "$r" ] || aws ec2 revoke-security-group-ingress $R --group-id $SG --security-group-rule-ids $r > /dev/null
  for x in "22=$(moi)/32" "$@"; do aws ec2 authorize-security-group-ingress $R --group-id $SG --protocol tcp --port "${x%%=*}" --cidr "${x#*=}" > /dev/null; done; }
# sortie tout | rien | <ip> (only to that address)
sortie() { local r; r=$(regles true); [ -z "$r" ] || aws ec2 revoke-security-group-egress $R --group-id $SG --security-group-rule-ids $r > /dev/null
  case "$1" in rien) ;; tout) aws ec2 authorize-security-group-egress $R --group-id $SG --ip-permissions 'IpProtocol=-1,IpRanges=[{CidrIp=0.0.0.0/0}]' > /dev/null ;;
    *) aws ec2 authorize-security-group-egress $R --group-id $SG --ip-permissions "IpProtocol=tcp,FromPort=443,ToPort=443,IpRanges=[{CidrIp=$1/32}]" > /dev/null ;; esac; }
paris() { ssh "${O[@]}" "ubuntu@$IP" "$@"; }
root() { paris 'sudo bash -s' -- "$@"; }

demarrer() {
  [ "$(champ State.Name)" = running ] || { sortie rien; aws ec2 start-instances $R --instance-ids $VM > /dev/null; aws ec2 wait instance-running $R --instance-ids $VM; }
  entree; IP=$(champ PublicIpAddress); D=${IP//./-}
  for _ in $(seq 1 40); do paris true 2> /dev/null && break; sleep 3; done; paris true; dit "Paris is on: $IP"
}
pas_actif() { if paris 'test -e /etc/mamaboon-paris-actif'; then echo "Paris IS the live shop: nothing copied over it"; exit 1; fi; }
arreter_apps() { root <<'E'
systemctl stop mamaboon@8993 mamaboon@8994 mamaboon-team mamaboon-pg-sync.timer mamaboon-pg-sync nginx 2>/dev/null; rm -f /etc/cron.d/mamaboon-domaines; true
E
}
installer() {
  paris 'command -v nginx certbot psql rsync dig > /dev/null && id mamaboon > /dev/null 2>&1 && test -d /usr/share/postgresql/18' && return
  sortie tout; root <<'E'
set -e; export DEBIAN_FRONTEND=noninteractive; apt-get update -qq
apt-get install -y -qq nginx nodejs certbot python3-certbot-nginx postgresql-18 postgresql-18-pgvector rsync dnsutils > /dev/null 2>&1
id mamaboon > /dev/null 2>&1 || { groupadd -r -g 999 mamaboon 2>/dev/null || groupadd -r mamaboon; useradd -r -g mamaboon $(getent passwd 999 > /dev/null || echo "-u 999") -d /var/lib/mamaboon -s /usr/sbin/nologin mamaboon; }
echo "installed: $(nginx -v 2>&1) | node $(node -v) | $(psql --version)"
E
  sortie rien
}
# everything the live server runs, read only there. Goes straight from server to server (this computer only lends its SSH key
# for that minute) and sends only what changed; the previous copy stays until the new one is complete
copier() {
  dit "copying from the live server"; entree "22=$VIP/32" ${OUV:-}
  eval "$(ssh-agent -s)" > /dev/null; trap 'ssh-agent -k > /dev/null 2>&1 || true' EXIT; ssh-add -q "$HOME/.ssh/awsssh.pem"
  local cle; cle=$(ssh-keygen -F mamaboon-paris -f "$HOME/.ssh/known_hosts_paris" | grep -v '^#' | base64 -w0)
  root <<< 'rm -rf /srv/clone.new; mkdir -m 700 -p /srv/clone.new /srv/clone'
  { echo "IP=$IP CLE=$cle"; cat <<'E'
cd /; W=var/www/mamaboon-gourmet; K=$(mktemp); trap 'rm -f $K $K.sql' EXIT; echo $CLE | base64 -d > $K
L=$(ls -d etc/mamaboon.env etc/mamaboon-team.env etc/systemd/system/mamaboon* etc/systemd/system/*.wants/mamaboon* etc/cron.d/mamaboon* usr/local/bin/mamaboon* usr/local/sbin/mamaboon* etc/nginx/sites-available etc/nginx/sites-enabled etc/nginx/conf.d etc/nginx/snippets etc/nginx/mamaboon-team.htpasswd etc/letsencrypt etc/postgresql/18/main/conf.d opt/mamaboon opt/mamaboon-team var/www/html var/lib/mamaboon var/lib/mamaboon-pg $W/acme $W/current $W/next $W/previous home/ubuntu/.claude home/ubuntu/.claude.json home/ubuntu/.local root/mamaboon-backups 2>/dev/null)
for l in current next previous; do L="$L $(readlink -f $W/$l | cut -c2-)"; done; L=$(echo $L | tr ' ' '\n' | sort -u)
S="ssh -o StrictHostKeyChecking=yes -o HostKeyAlias=mamaboon-paris -o UserKnownHostsFile=$K -o ConnectTimeout=10"
rsync -aHAXRz --numeric-ids --link-dest=/srv/clone --rsync-path='sudo rsync' -e "$S" $L ubuntu@$IP:/srv/clone.new/; r=$?; [ $r = 0 ] || [ $r = 24 ] || { echo "copy failed ($r)"; exit 1; }
(cd /tmp; sudo -u postgres pg_dump -Fc mamaboon) > $K.sql && $S ubuntu@$IP 'sudo tee /srv/clone.new/mamaboon.pgdump > /dev/null' < $K.sql
E
  } | $LIVE -A 'sudo --preserve-env=SSH_AUTH_SOCK bash -c "$(cat)" < /dev/null' # read whole first: a command inside must not eat the rest
  ssh-agent -k > /dev/null; trap - EXIT; entree ${OUV:-}
  root <<'E'
set -e; N=/srv/clone.new; [ -s $N/mamaboon.pgdump ] && [ -s $N/var/lib/mamaboon/settings.json ] && [ -s $N/etc/mamaboon.env ] && [ -s "$N$(readlink $N/var/www/mamaboon-gourmet/current)/index.html" ]
rm -rf /srv/clone.old; mv /srv/clone /srv/clone.old; mv $N /srv/clone; rm -rf /srv/clone.old; date -Is > /srv/clone/COPIE-DU
echo "copy complete: $(du -sh /srv/clone | cut -f1), $(ls /srv/clone/var/lib/mamaboon/orders | grep -c '^MB-') orders"
E
  $LIVE 'printf "{\"le\":\"%s\"}" "$(date -u +%FT%TZ)" | sudo -u mamaboon tee /var/lib/mamaboon/copie-paris.json > /dev/null' # the health diagram shows the age of the copy
}
# puts the copy in place, then gives every link the Paris address: same names, only the IP part changes
poser() { root "$VIP" "$VD" "$IP" "$D" <<'E'
set -e; C=/srv/clone; VIP=$1 VD=$2 IP=$3 D=$4
U=$(id -u mamaboon) G=$(id -g mamaboon); VU=$(stat -c %u $C/var/lib/mamaboon) VG=$(stat -c %g $C/var/lib/mamaboon)
for d in etc/nginx/sites-available etc/nginx/sites-enabled etc/nginx/conf.d etc/nginx/snippets etc/letsencrypt opt/mamaboon opt/mamaboon-team var/www/html var/www/mamaboon-gourmet var/lib/mamaboon var/lib/mamaboon-pg root/mamaboon-backups home/ubuntu/.claude home/ubuntu/.local etc/postgresql/18/main/conf.d; do
  [ -d $C/$d ] && { mkdir -p /$d; rsync -aHAX --numeric-ids --delete $C/$d/ /$d/; }; done
for f in etc/mamaboon.env etc/mamaboon-team.env etc/nginx/mamaboon-team.htpasswd home/ubuntu/.claude.json; do [ -e $C/$f ] && cp -a $C/$f /$f; done
cp -a $C/etc/systemd/system/. /etc/systemd/system/; cp -a $C/usr/local/. /usr/local/
[ "$U:$G" = "$VU:$VG" ] || chown -R mamaboon:mamaboon /var/lib/mamaboon /var/lib/mamaboon-pg
{ find /etc/nginx/sites-available /etc/nginx/snippets /etc/nginx/conf.d /etc/mamaboon.env /etc/mamaboon-team.env /usr/local/bin /usr/local/sbin /opt/mamaboon-team -type f -print0; find /etc/systemd/system -maxdepth 1 -name 'mamaboon*' -type f -print0
  for l in /var/www/mamaboon-gourmet/current /var/www/mamaboon-gourmet/previous /opt/mamaboon/slot-8993 /opt/mamaboon/slot-8994; do find "$(readlink -f $l)" -type f -print0; done; } | { xargs -0 grep -IlZE "${VIP//./\\.}|$VD" || true; } | xargs -0 -r sed -i "s/${VIP//./\\.}/$IP/g; s/$VD/$D/g"
rm -rf /etc/letsencrypt/{live,archive,renewal}; mkdir -p /etc/letsencrypt/{live,archive,renewal}; chmod 700 /etc/letsencrypt/{live,archive}
[ -d /srv/certs-$D ] && rsync -a /srv/certs-$D/ /etc/letsencrypt/
python3 - $D <<'PY'
# clear addresses, next to the production names: website. admin. pos. kitchen. pickup. kiosk. team. + mamaboon.<ip>.sslip.io
import re,sys,os
D=sys.argv[1]; S='.'+D+'.sslip.io'; A='/etc/nginx/sites-available/'; C='.mamaboon'+S
M={'new-mamaboon.fr.com':'website','new-mamaboon-v2.fr.com':'website-v2','new-mamaboon-v3.fr.com':'website-v3','new-mamaboon-pos.fr.com':'pos','new-mamaboon-kitchenapp-v3.fr.com':'kitchen','new-mamaboon-v3.fr.kiosk.com':'kiosk'}
lire=lambda f:open(A+f).read()
def ecrire(f,t): open(A+f,'w').write(t)
v3=lire('mamaboon-v3'); certs=[]
for f in sorted({os.path.basename(os.path.realpath('/etc/nginx/sites-enabled/'+x)) for x in os.listdir('/etc/nginx/sites-enabled')}):
    t=lire(f)
    if f=='mamaboon-team':
        old='team.new-mamaboon-v3.fr.com'+S; t=t.replace(old,'team'+C)
        t+=f"""
# production-style name: same page on the clear one
server {{
    listen 443 ssl; listen [::]:443 ssl;
    server_name {old};
    ssl_certificate /etc/letsencrypt/live/{old}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/{old}/privkey.pem;
    return 307 https://team{C}$request_uri;
}}
"""
    else:
        for a,n in M.items(): t=re.sub(r'(listen 443 ssl;[^\n]*\n\s*server_name '+re.escape(a+S)+r');',r'\1 '+n+C+';',t)
    ecrire(f,t)
bloc=re.search(r'server \{\s*listen 443.*',v3,re.S)[0]
def copie(n,page): return bloc.replace('new-mamaboon-v3.fr.com'+S,n+C).replace('    index index.html;',f'    index index.html;\n    location = / {{ return 302 /{page}; }}',1)
noms=[n+C for n in list(M.values())+['admin','pickup','team']]
ecrire('mamaboon-noms-clairs','# made by ops/paris.sh\nserver {\n    listen 80; listen [::]:80;\n    server_name '+' '.join(x for x in noms if not x.startswith('team.'))+';\n    location ^~ /.well-known/acme-challenge/ { root /var/www/mamaboon-gourmet/acme; }\n    location / { return 301 https://$host$request_uri; }\n}\n'+copie('admin','admin.html')+'\n'+copie('pickup','retrait.html')+'\n')
L='/etc/nginx/sites-enabled/mamaboon-noms-clairs'
if not os.path.lexists(L): os.symlink(A+'mamaboon-noms-clairs',L)
g=lire('mamaboon-gourmet').replace('https://team.new-mamaboon-v3.fr.com'+S,'https://team'+C); ecrire('mamaboon-gourmet',g)
# which names each certificate covers
out={}
for x in os.listdir('/etc/nginx/sites-enabled'):
    for b in re.split(r'(?m)^server ',open('/etc/nginx/sites-enabled/'+x).read()):
        c=re.search(r'ssl_certificate /etc/letsencrypt/live/([^/]+)/',b); n=re.search(r'server_name ([^;]+);',b)
        if c and n and D in c[1]: out[c[1]]=n[1].split()
open('/root/certificats.txt','w').write(''.join(k+' '+' '.join(v)+'\n' for k,v in sorted(out.items())))
e=open('/etc/mamaboon.env').read(); e=re.sub(r'(?m)^MB_BASE=.*','MB_BASE=https://website'+C,e); e=re.sub(r'(?m)^(MB_ORIGINS=.*)$',lambda m:m[1]+''.join(',https://'+x for x in noms if not x.startswith('team.')),e); open('/etc/mamaboon.env','w').write(e)
u='/etc/systemd/system/mamaboon-team.service'; t=open(u).read(); t=re.sub(r'MBM_HOTE=\S+','MBM_HOTE=team'+C,t); open(u,'w').write(t)
t=open('/etc/mamaboon-team.env').read().rstrip('\n')+'\nMBM_ADMIN_URL=https://admin'+C+'\n'; open('/etc/mamaboon-team.env','w').write(t)
PY
systemctl daemon-reload; systemctl restart postgresql; sleep 2; cd /tmp
sudo -u postgres psql -Atqc "select 1 from pg_roles where rolname='mamaboon'" | grep -q 1 || sudo -u postgres createuser mamaboon
sudo -u postgres dropdb --if-exists mamaboon; sudo -u postgres createdb -O mamaboon mamaboon; sudo -u postgres pg_restore -d mamaboon < $C/mamaboon.pgdump
echo "in place, data of $(cat $C/COPIE-DU)"
E
}
noms() { paris "sudo cut -d' ' -f2- /root/certificats.txt | tr ' ' '\n' | sort -u"; }
# one certificate per address, as on the live server. Only the proof page answers on port 80 during that minute, the apps are stopped.
certificats() {
  entree 80=0.0.0.0/0; sortie tout; dit "certificates"
  root "$D" <<'E'
set -e; D=$1; A=/var/www/mamaboon-gourmet/acme; mkdir -p $A; systemctl stop nginx
printf 'user www-data;\npid /run/acme.pid;\nevents{}\nhttp{ server{ listen 80 default_server; location ^~ /.well-known/acme-challenge/ { root %s; } location / { return 404; } } }\n' $A > /root/acme.conf
nginx -c /root/acme.conf; trap 'nginx -c /root/acme.conf -s stop' EXIT; sleep 1
while read -r c l; do certbot certonly --webroot -w $A --cert-name $c $(printf -- '-d %s ' $l) --non-interactive --agree-tos --keep-until-expiring --deploy-hook "systemctl is-active -q nginx && systemctl reload nginx || true" > /tmp/certbot.log 2>&1 < /dev/null || { echo "$c:"; tail -5 /tmp/certbot.log; exit 1; }; done < /root/certificats.txt
rm -rf /srv/certs-*; cp -a /etc/letsencrypt /srv/certs-$D
echo "certificates: $(wc -l < /root/certificats.txt), names: $(cut -d' ' -f2- /root/certificats.txt | wc -w)"
E
  entree; sortie rien
}
lancer() { root <<'E'
set -e; nginx -t 2>&1 | grep -vE 'syntax is ok|test is successful' || true; nginx -t 2> /dev/null
systemctl enable -q --now mamaboon@8993 mamaboon@8994 mamaboon-team nginx; systemctl restart nginx
for p in 8993 8994; do for _ in $(seq 1 40); do curl -fs -m 2 http://127.0.0.1:$p/api/health > /dev/null && break; sleep .5; done; echo "port $p: $(curl -s -m 3 http://127.0.0.1:$p/api/health)"; done
systemctl start mamaboon-pg-sync; systemctl enable -q --now mamaboon-pg-sync.timer
echo "services: $(systemctl is-active mamaboon@8993 mamaboon@8994 mamaboon-team nginx postgresql mamaboon-pg-sync.timer | tr '\n' ' ')"
E
}
# same answer as the live server on every production-style address, and the clear ones open the right app
comparer() { local n v a b k=0 t=0 p; for n in $(noms | grep -vE '^team\.|\.mamaboon\.'); do v=${n/$D/$VD}; for p in / /admin.html /caisse.html /api/health /api/cuisine/retrait?b=antibes; do t=$((t+1))
    a=$(curl -s -m 15 -w '%{http_code} %{redirect_url}' "https://$v$p" | sed "s/$VD/X/g;s/$VIP/X/g" | md5sum); b=$(curl -s -m 15 -w '%{http_code} %{redirect_url}' "https://$n$p" | sed "s/$D/X/g;s/$IP/X/g" | md5sum)
    [ "$a" = "$b" ] && k=$((k+1)) || echo "DIFFERENT $n$p"; done; done; echo "same content as the live server: $k of $t"
  for v in kiosk=new-mamaboon-v3.fr.kiosk.com website-v2=new-mamaboon-v2.fr.com website-v3=new-mamaboon-v3.fr.com; do [ "$(curl -s -m 15 "https://${v%%=*}.mamaboon.$D.sslip.io/api/ui.js" | md5sum)" = "$(curl -s -m 15 "https://${v#*=}.$D.sslip.io/api/ui.js" | md5sum)" ] && echo "${v%%=*}: right version" || echo "DIFFERENT version on ${v%%=*}"; done
  for n in $(noms | grep -E '\.mamaboon\.'); do echo "$(curl -sL -m 15 -o /tmp/p.html -w '%{http_code}' "https://$n/") $n $(grep -oiE '<title>[^<]*' /tmp/p.html | head -1 | cut -c8-70)"; done; }
liens() { local x; for x in website admin pos kitchen pickup kiosk team website-v2 website-v3; do printf '%-11s https://%s.mamaboon.%s.sslip.io\n' $x $x "$D"; done; }
# nginx file that sends every old address to the same page in Paris: redirection <letsencrypt folder> <paris dashes>
redirection() { cat <<'E'
#!/bin/bash
L=$1 D=$2 V=$3 H=${4:-80} S=${5:-443}
echo "map \$host \$mb_paris { ~^(?<nom>.+)\\.$V\\.sslip\\.io\$ https://\$nom.$D.sslip.io; default https://website.mamaboon.$D.sslip.io; }"
echo "server { listen $H default_server; return 307 \$mb_paris\$request_uri; }"
for c in $L/live/*/; do n=$(basename $c); echo "server { listen $S ssl; server_name $n; ssl_certificate $c/fullchain.pem; ssl_certificate_key $c/privkey.pem; return 307 \$mb_paris\$request_uri; }"; done
E
}
essai_redirection() { redirection | paris 'sudo tee /root/redirection.sh > /dev/null'; root "$D" "$VD" <<'E'
cd /root; { echo 'user www-data; pid /run/red.pid; events{} http{ server_names_hash_bucket_size 128;'; bash redirection.sh /srv/clone/etc/letsencrypt $1 $2 8980 8943; echo '}'; } > red.conf
nginx -c /root/red.conf && sleep 1; n=new-mamaboon-v3.fr.com.$2.sslip.io; curl -sk -m 5 -o /dev/null -w 'old address would go to: %{redirect_url}\n' --resolve $n:8943:127.0.0.1 "https://$n:8943/caisse.html?a=1"; nginx -c /root/red.conf -s stop
E
}
eteindre() { pas_actif; arreter_apps; entree; sortie rien; aws ec2 stop-instances $R --instance-ids $VM > /dev/null; aws ec2 wait instance-stopped $R --instance-ids $VM; dit "Paris is $(champ State.Name), network closed"; }

case "${1:-}" in
  etat) echo "$(champ InstanceType) $(champ State.Name) $(champ PublicIpAddress)"; aws ec2 describe-security-group-rules $R --filters Name=group-id,Values=$SG --query 'SecurityGroupRules[].[IsEgress,FromPort,CidrIpv4]' --output text ;;
  ssh) IP=$(champ PublicIpAddress); shift; paris "$@" ;;
  adresses) IP=$(champ PublicIpAddress); D=${IP//./-}; liens ;;
  copier) # daily. Already on (the owner is testing): only the stored copy is refreshed, the running apps and the server stay as they are
    if [ "$(champ State.Name)" = running ] && { IP=$(champ PublicIpAddress); paris 'test -e /etc/mamaboon-paris-actif'; }; then dit "Paris is the live shop: nothing to copy"; exit 0; fi
    if [ "$(champ State.Name)" = running ]; then IP=$(champ PublicIpAddress); D=${IP//./-}; pas_actif; OUV="443=$(moi)/32 80=$(moi)/32 443=$IP/32"; copier; dit "Paris was already on: copy refreshed, left on"
    else demarrer; pas_actif; installer; arreter_apps; copier; eteindre; fi ;;
  essai) # already on: the apps keep answering during the copy and stop only while the new files are put in place
    if [ "$(champ State.Name)" = running ]; then IP=$(champ PublicIpAddress); D=${IP//./-}; pas_actif; installer; OUV="443=$(moi)/32 80=$(moi)/32 443=$IP/32"; copier; arreter_apps
    else demarrer; pas_actif; installer; arreter_apps; sortie rien; copier; fi
    poser; certificats
    entree "443=$(moi)/32" "80=$(moi)/32" "443=$IP/32"; sortie "$IP"; lancer; essai_redirection; comparer || true; echo "open to this computer only:"; liens; echo "switch off: ops/paris.sh eteindre" ;;
  golive) [ "${2:-}" = --oui ] || { echo "This makes Paris the live shop. Run: ops/paris.sh golive --oui"; exit 1; }
    demarrer; pas_actif; installer; arreter_apps; sortie rien; V=oui; $LIVE true 2> /dev/null || V=non
    if [ $V = oui ]; then copier; else dit "live server unreachable: using the copy of $(paris 'sudo cat /srv/clone/COPIE-DU')"; fi
    poser; certificats; entree
    if [ $V = oui ]; then # last seconds: no new order on the old server while the data is copied one last time
      dit "freezing the old server"; trap '$LIVE "sudo systemctl start mamaboon@8993 mamaboon@8994 mamaboon-team"; echo "STOPPED: the old server is serving again"' ERR
      $LIVE 'sudo systemctl stop mamaboon@8993 mamaboon@8994 mamaboon-team'
      $LIVE 'sudo tar -C / -czf - --numeric-owner var/lib/mamaboon opt/mamaboon-team/data opt/mamaboon-team/outbox opt/mamaboon-team/plans' | paris 'sudo tar -C / -xzpf - --numeric-owner; sudo chown -R mamaboon:mamaboon /var/lib/mamaboon'
    fi
    sortie tout; entree 80=0.0.0.0/0 443=0.0.0.0/0; lancer
    curl -fs -m 15 "https://website.mamaboon.$D.sslip.io/api/health" > /dev/null; paris 'sudo touch /etc/mamaboon-paris-actif; test ! -e /srv/clone/etc/cron.d/mamaboon-domaines || sudo cp -a /srv/clone/etc/cron.d/mamaboon-domaines /etc/cron.d/; printf "* * * * * nobody curl -s -m 20 -o /dev/null https://website.mamaboon.$(curl -s -m 10 https://checkip.amazonaws.com | tr . -).sslip.io/api/cuisine/retrait?b=antibes\n" | sudo tee /etc/cron.d/mamaboon-minute > /dev/null'
    trap - ERR
    if [ $V = oui ]; then redirection | $LIVE "cat > /tmp/r.sh; sudo bash -c 'set -e; mkdir -p /root/avant-paris; cp -a /etc/nginx/sites-enabled /root/avant-paris/; bash /tmp/r.sh /etc/letsencrypt $D $VD > /etc/nginx/sites-available/vers-paris; rm -f /etc/nginx/sites-enabled/*; ln -s /etc/nginx/sites-available/vers-paris /etc/nginx/sites-enabled/; if nginx -t; then systemctl reload nginx; systemctl disable -q mamaboon@8993 mamaboon@8994 mamaboon-team; else rm /etc/nginx/sites-enabled/*; cp -a /root/avant-paris/sites-enabled/. /etc/nginx/sites-enabled/; echo \"old addresses NOT redirected\"; fi'"; fi
    dit "Paris is the live shop"; liens
    echo "Back to the old server (orders taken in Paris stay in Paris, merge them first): ops/paris.sh retour --oui" ;;
  retour) [ "${2:-}" = --oui ] || { echo "Run: ops/paris.sh retour --oui"; exit 1; }
    IP=$(champ PublicIpAddress); $LIVE "sudo bash -c 'set -e; rm -f /etc/nginx/sites-enabled/*; cp -a /root/avant-paris/sites-enabled/. /etc/nginx/sites-enabled/; nginx -t; systemctl enable -q --now mamaboon@8993 mamaboon@8994 mamaboon-team; systemctl reload nginx'"
    paris 'sudo rm -f /etc/mamaboon-paris-actif; sudo systemctl stop mamaboon@8993 mamaboon@8994 mamaboon-team'; entree; sortie rien; dit "the old server serves again; Paris is closed, its data untouched" ;;
  acces) aws ec2 authorize-security-group-ingress $R --group-id $SG --protocol tcp --port 22 --cidr "$(moi)/32" > /dev/null && dit "SSH open to this computer" ;;
  eteindre) IP=$(champ PublicIpAddress); eteindre ;;
  *) sed -n 2,12p "$0" ;;
esac
