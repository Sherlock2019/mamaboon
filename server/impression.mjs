// Order tickets on a network receipt printer, by IP address (owner, 19 Dec 2026).
// This server is on the internet and cannot reach 192.168.x.x. A small « pont » file runs on a PC in the shop: it asks here for the next ticket
// (key per shop) and sends the bytes to the printer (ESC/POS, port 9100). The ticket is built here; the pont only carries it.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const PRIVEE = /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/, PERIME = 6 * 36e5;
export const ipOk = ip => PRIVEE.test(ip) && ip.split('.').every(x => +x < 256);

/* PC858 characters; Vietnamese and other letters lose their accents, the rest becomes « ? » */
const CP = Object.fromEntries(Object.entries({ é: 0x82, è: 0x8a, ê: 0x88, ë: 0x89, à: 0x85, â: 0x83, ä: 0x84, ç: 0x87, ù: 0x97, û: 0x96, ü: 0x81, î: 0x8c, ï: 0x8b, ô: 0x93, ö: 0x94, É: 0x90, È: 0xd4, Ê: 0xd2, À: 0xb7, Ç: 0x80, '°': 0xf8, '€': 0xd5, '«': 0xae, '»': 0xaf, '×': 0x9e }));
const NET = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '·': '-', œ: 'oe', Œ: 'OE', đ: 'd', Đ: 'D', '\u00a0': ' ', '\u202f': ' ' };
const net = t => [...String(t)].map(c => NET[c] ?? c).join('');
const octets = t => [...net(t)].flatMap(c => { if (c === '\n') return [10]; if (CP[c]) return [CP[c]]; const k = c.charCodeAt(0); if (k >= 32 && k < 127) return [k]; const s = c.normalize('NFD').replace(/[^\x20-\x7e]/g, ''); return s ? [...s].map(x => x.charCodeAt(0)) : [63]; });
const couper = (t, l) => { const out = []; for (const p of net(t).split('\n')) { let c = ''; for (let m of p.split(' ')) { while (m.length > l) { if (c) { out.push(c); c = ''; } out.push(m.slice(0, l)); m = m.slice(l); } if (c && (c + ' ' + m).length > l) { out.push(c); c = m; } else c = c ? c + ' ' + m : m; } out.push(c); } return out; };

/** Lines [text, { g: big, c: centred, b: bold }] -> ESC/POS bytes, ending with a cut. */
export function escpos(lignes, large) {
  const b = [27, 64, 27, 116, 19];
  for (const [t, f = {}] of lignes) { b.push(27, 97, f.c ? 1 : 0, 27, 69, f.b || f.g ? 1 : 0, 29, 33, f.g ? 0x11 : 0); if (t === '-') b.push(...octets('-'.repeat(large)), 10); else for (const x of couper(t, f.g ? large >> 1 : large)) b.push(...octets(x), 10); }
  b.push(27, 97, 0, 27, 69, 0, 29, 33, 0, 10, 10, 10, 29, 86, 66, 0); return Buffer.from(b);
}

export function creerImpression(C) {
  const { Err, DATA, BASE, BOUTIQUES, reglages, sauver, ecrire, texte, limite, lireJson } = C;
  const F = path.join(DATA, 'impressions.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return { jobs: [], vu: {} }; } };
  const euros = c => (c / 100).toFixed(2).replace('.', ',') + ' €', conf = (s, b) => ({ actif: false, ip: '', port: 9100, large: 48, copies: 1, ...(s.imprimantes?.[b] || {}) });

  const ticket = (v, type, large) => { const c = v.client, quand = new Date(v.date + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    return escpos([...(v.test ? [['*** ESSAI ***', { c: 1, b: 1 }]] : []), ...(type === 'annule' ? [['ANNULÉE', { g: 1, c: 1 }]] : []), ...(type === 'recue' ? [['PRIX DE LIVRAISON À CONFIRMER', { c: 1, b: 1 }]] : []),
      [v.livraison ? 'LIVRAISON' : v.service === 'place' ? 'SUR PLACE' : v.pos ? 'À EMPORTER' : 'RETRAIT', { g: 1, c: 1 }], [v.heure || '--:--', { g: 1, c: 1 }], [`${quand} - ${v.boutiqueNom}`, { c: 1 }], [v.id, { c: 1 }], ['-'],
      ...v.lignes.flatMap(l => [[`${l.q} x ${l.nom}`, { g: 1 }]]), ['-'], ...(v.note ? [['NOTE : ' + v.note, { b: 1 }], ['-']] : []), ...(v.etiquettes.length ? [['Étiquettes : ' + v.etiquettes.join(', ')]] : []),
      [c.nom + (c.societe ? ', ' + c.societe : ''), { b: 1 }], ...(c.tel ? [['Tél. ' + c.tel]] : []), ...(c.adresse ? [[c.adresse]] : []), ...(v.acces ? [['Accès : ' + v.acces]] : []), ['-'], ...(v.remise ? [['Bonus membre ' + String(v.remise.pct).replace('.', ',') + ' % : -' + euros(v.remise.cents)]] : []), ['TOTAL ' + euros(v.total), { b: 1 }], [v.paiement.texte, { b: 1 }], ['Ceci n’est pas un ticket de caisse', { c: 1 }]], large); };

  const ajouter = (b, cle, commande, data, s) => { const d = lire(); if (cle && d.jobs.some(j => j.cle === cle)) return false; const copies = conf(s, b).copies;
    d.jobs.push({ id: crypto.randomBytes(8).toString('hex'), cle, commande, boutique: b, le: new Date().toISOString(), etat: 'attente', data: Buffer.concat(Array(copies).fill(data)).toString('base64') }); d.jobs = d.jobs.slice(-400); ecrire(F, d); return true; };
  /** Queue a ticket for an order, once per type (new, to confirm, cancelled). forcer = printed again on request. */
  const imprimer = (v, type, s, forcer = false) => { const p = conf(s, v.boutique); if (!p.actif || !p.ip) { if (forcer) throw new Err(400, 'Aucune imprimante active pour cette boutique (administration, « Caisse & plateformes »).'); return false; } return ajouter(v.boutique, forcer ? '' : v.id + ':' + type, v.id, ticket(v, type, p.large), s); };
  const etat = (b, s) => { const p = conf(s, b), d = lire(), j = d.jobs.filter(x => x.boutique === b), att = j.filter(x => x.etat === 'attente' && Date.now() - Date.parse(x.le) < PERIME), vu = d.vu[b] || null; return { actif: p.actif, vu, enLigne: !!vu && Date.now() - Date.parse(vu) < 6e4, attente: att.length, erreur: att.find(x => x.erreur)?.erreur || '', dernier: j.filter(x => x.etat === 'ok').at(-1)?.fin || null }; };

  /* ── the pont in the shop ── */
  const hache = t => crypto.createHash('sha256').update(t).digest('hex');
  async function route(req, u, s, ip, envoyer) {
    limite('imp' + ip, 1200, 6e5); const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim(), h = /^mbp_[A-Za-z0-9_-]{30,60}$/.test(t) ? Buffer.from(hache(t), 'hex') : null;
    const b = h && Object.keys(BOUTIQUES).find(k => { const x = s.imprimantes?.[k]?.cle; return /^[0-9a-f]{64}$/.test(x || '') && crypto.timingSafeEqual(Buffer.from(x, 'hex'), h); }); if (!b) throw new Err(401, 'Clé d’imprimante inconnue : téléchargez un nouveau pont.');
    const d = lire(), maintenant = Date.now();
    if (req.method === 'GET' && u.pathname === '/api/imprimante/suivant') {
      const p = conf(s, b), j = p.actif && p.ip ? d.jobs.find(x => x.boutique === b && x.etat === 'attente' && maintenant - Date.parse(x.le) < PERIME && !(x.apres > maintenant)) : null;
      if (j) j.apres = maintenant + 45e3; if (j || !d.vu[b] || maintenant - Date.parse(d.vu[b]) > 2e4) { d.vu[b] = new Date().toISOString(); ecrire(F, d); }
      return envoyer(j ? { id: j.id, ip: p.ip, port: p.port, data: j.data } : { id: '' });
    }
    if (req.method === 'POST' && u.pathname === '/api/imprimante/fait') { const r = await lireJson(req), e = lire(), j = e.jobs.find(x => x.id === r.id && x.boutique === b); if (!j) throw new Err(404, 'Ticket introuvable');
      if (r.ok === true) { j.etat = 'ok'; j.fin = new Date().toISOString(); delete j.erreur; delete j.data; } else { j.erreur = texte(String(r.erreur || 'injoignable').slice(0, 160), 160, 'Erreur', false); j.apres = Date.now() + 15e3; } ecrire(F, e); return envoyer({ ok: true }); }
    throw new Err(404, 'Introuvable');
  }

  const pontWindows = (k, nom) => `@echo off
title MamaBoon imprimante ${nom}
powershell -NoProfile -ExecutionPolicy Bypass -Command "iex ((Get-Content -Raw -LiteralPath '%~f0') -split ('#P'+'S#'),2)[1]"
pause
exit /b
#PS#
$u='${BASE}/api/imprimante'; $h=@{Authorization='Bearer ${k}'}
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
Write-Host 'MamaBoon : pont imprimante en marche. Laissez cette fenetre ouverte.'
while($true){ try {
  $t=Invoke-RestMethod -Uri "$u/suivant" -Headers $h -TimeoutSec 20
  if(-not $t.id){ Start-Sleep -Seconds 3; continue }
  $ok=$true; $err=''
  try { $c=New-Object Net.Sockets.TcpClient; if(-not $c.ConnectAsync($t.ip,[int]$t.port).Wait(5000)){ throw 'imprimante injoignable' }
    $d=[Convert]::FromBase64String($t.data); $s=$c.GetStream(); $s.Write($d,0,$d.Length); $s.Flush(); Start-Sleep -Milliseconds 500 } catch { $ok=$false; $err="$($t.ip):$($t.port) injoignable" } finally { if($c){ $c.Close() } }
  Invoke-RestMethod -Uri "$u/fait" -Method Post -Headers $h -ContentType 'application/json' -Body (@{id=$t.id;ok=$ok;erreur=$err}|ConvertTo-Json) -TimeoutSec 20 | Out-Null
  Write-Host ((Get-Date -Format 'HH:mm:ss')+' '+$(if($ok){'ticket imprime'}else{$err}))
} catch { Write-Host ((Get-Date -Format 'HH:mm:ss')+' connexion au site impossible, nouvel essai'); Start-Sleep -Seconds 10 } }
`.replace(/\n/g, '\r\n');
  const pontPython = k => `#!/usr/bin/env python3
# MamaBoon : pont imprimante (Mac, Linux, Raspberry Pi). Lancer : python3 pont-mamaboon.py
import base64, json, socket, time, urllib.request
U = '${BASE}/api/imprimante'; K = '${k}'
def api(p, b=None):
    r = urllib.request.Request(U + p, json.dumps(b).encode() if b else None, {'Authorization': 'Bearer ' + K, 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r, timeout=20))
print('MamaBoon : pont imprimante en marche.', flush=True)
while True:
    try:
        t = api('/suivant')
        if not t['id']: time.sleep(3); continue
        ok, err = True, ''
        try:
            with socket.create_connection((t['ip'], t['port']), 5) as c: c.sendall(base64.b64decode(t['data'])); time.sleep(.5)
        except OSError: ok, err = False, '%s:%s injoignable' % (t['ip'], t['port'])
        api('/fait', {'id': t['id'], 'ok': ok, 'erreur': err}); print('ticket imprime' if ok else err, flush=True)
    except Exception as e: print('connexion au site impossible, nouvel essai', flush=True); time.sleep(10)
`;

  /* ── admin ── */
  const vueAdmin = s => Object.fromEntries(Object.keys(BOUTIQUES).map(b => { const { cle, ...p } = conf(s, b); return [b, { nom: BOUTIQUES[b].nom, ...p, pont: !!cle, etat: etat(b, s) }]; }));
  async function admin(b, s) {
    const bt = b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
    if (b.action === 'regler') {
      const ip = String(b.ip || '').trim(), port = Number(b.port); if (!ipOk(ip)) throw new Err(400, 'Adresse IP de l’imprimante : une adresse du réseau de la boutique, par exemple 192.168.1.50.');
      if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Err(400, 'Port : 9100 pour presque toutes les imprimantes.'); if (![32, 48].includes(b.large) || ![1, 2, 3].includes(b.copies)) throw new Err(400, 'Choix inconnu.');
      return { s: sauver(x => { (x.imprimantes ||= {})[bt] = { ...(x.imprimantes[bt] || {}), ip, port, large: b.large, copies: b.copies, actif: b.actif === true }; }) };
    }
    if (b.action === 'pont') { const k = 'mbp_' + crypto.randomBytes(30).toString('base64url'), py = b.systeme === 'python'; s = sauver(x => { (x.imprimantes ||= {})[bt] = { ...conf(x, bt), cle: hache(k) }; }); return { s, fichier: { nom: py ? 'pont-mamaboon.py' : `pont-mamaboon-${bt}.cmd`, contenu: py ? pontPython(k) : pontWindows(k, bt) } }; }
    if (b.action === 'essai') { const p = conf(s, bt); if (!p.actif || !p.ip) throw new Err(400, 'Enregistrez d’abord l’adresse IP, avec « Imprimer les commandes » coché.');
      ajouter(bt, '', '', escpos([['MamaBoon', { g: 1, c: 1 }], ['Essai d’imprimante réussi', { c: 1, b: 1 }], [BOUTIQUES[bt].nom, { c: 1 }], ['-'], ['Accents : é è ê à ç ù €'], ['Cơm Saïgon, Bánh mì Hội An'], [new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })]], p.large), { ...s, imprimantes: { [bt]: { ...p, copies: 1 } } }); return { s }; }
    throw new Err(400, 'Action inconnue.');
  }
  return { imprimer, etat, route, admin, vueAdmin };
}
