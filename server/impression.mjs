// Order tickets on a network receipt printer, by IP address (owner, 19 Dec 2026).
// This server is on the internet and cannot reach 192.168.x.x. A small « pont » file runs on a PC in the shop: it asks here for the next ticket
// (key per shop) and sends the bytes to the printer (ESC/POS, port 9100). The ticket is built here; the pont only carries it.
// The Android apps (android/, 20 Dec 2026) do the same from the tablet, each with its own key: imprimantes[shop].appareils.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { marque } from './enseigne.mjs';
import { RECEPTIONS, STATUTS } from './codes.mjs';
/* the same barcode as on the screen: beside this file on the server, in gourmet/js here */
await import(fs.existsSync(new URL('./code128.js', import.meta.url)) ? './code128.js' : '../gourmet/js/code128.js');

const PRIVEE = /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/, PERIME = 6 * 36e5, JOUR = 24 * 36e5, GARDES = 1500, ATTENTE_COPIE = Number(process.env.MB_COPIE_MS) || 6e4;
export const ipOk = ip => PRIVEE.test(ip) && ip.split('.').every(x => +x < 256);

/* PC858 characters; Vietnamese and other letters lose their accents, the rest becomes « ? » */
const CP = Object.fromEntries(Object.entries({ é: 0x82, è: 0x8a, ê: 0x88, ë: 0x89, à: 0x85, â: 0x83, ä: 0x84, ç: 0x87, ù: 0x97, û: 0x96, ü: 0x81, î: 0x8c, ï: 0x8b, ô: 0x93, ö: 0x94, É: 0x90, È: 0xd4, Ê: 0xd2, À: 0xb7, Ç: 0x80, '°': 0xf8, '€': 0xd5, '«': 0xae, '»': 0xaf, '×': 0x9e }));
const NET = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '·': '-', œ: 'oe', Œ: 'OE', đ: 'd', Đ: 'D', '\u00a0': ' ', '\u202f': ' ' };
const net = t => [...String(t)].map(c => NET[c] ?? c).join('');
const octets = t => [...net(t)].flatMap(c => { if (c === '\n') return [10]; if (CP[c]) return [CP[c]]; const k = c.charCodeAt(0); if (k >= 32 && k < 127) return [k]; const s = c.normalize('NFD').replace(/[^\x20-\x7e]/g, ''); return s ? [...s].map(x => x.charCodeAt(0)) : [63]; });
const couper = (t, l) => { const out = []; for (const p of net(t).split('\n')) { let c = ''; for (let m of p.split(' ')) { while (m.length > l) { if (c) { out.push(c); c = ''; } out.push(m.slice(0, l)); m = m.slice(l); } if (c && (c + ' ' + m).length > l) { out.push(c); c = m; } else c = c ? c + ' ' + m : m; } out.push(c); } return out; };

/* QR code (model 2, level M) and Code 128, drawn by the printer itself. 58 mm paper is too narrow for the barcode: the QR code does the same there */
const octetsQR = (t, large) => { const d = [...Buffer.from(t, 'latin1')], n = d.length + 3; return [29, 40, 107, 4, 0, 49, 65, 50, 0, 29, 40, 107, 3, 0, 49, 67, large >= 42 ? 6 : 5, 29, 40, 107, 3, 0, 49, 69, 49, 29, 40, 107, n & 255, n >> 8, 49, 80, 48, ...d, 29, 40, 107, 3, 0, 49, 81, 48, 10]; };
const octetsBarre = t => { const d = globalThis.MBCode128.epson(t); return [29, 104, 64, 29, 119, 2, 29, 72, 0, 29, 107, 73, d.length, ...d, 10]; };
/** Lines [text, { g: big, c: centred, b: bold, d: text on the right, qr, barre }] -> ESC/POS bytes, ending with a cut. */
export function escpos(lignes, large) {
  const b = [27, 64, 27, 116, 19];
  for (const [t, f = {}] of lignes) { b.push(27, 97, f.c ? 1 : 0, 27, 69, f.b || f.g ? 1 : 0, 29, 33, f.g ? 0x11 : 0); if (f.qr) b.push(...octetsQR(t, large)); else if (f.barre) { if (large >= 42) b.push(...octetsBarre(t)); } else if (f.d) { const g = net(t), d = net(f.d); if (g.length + d.length < large) b.push(...octets(g + ' '.repeat(large - g.length - d.length) + d), 10); else b.push(...octets(g), 10, ...octets(d.padStart(large)), 10); } else if (t === '-') b.push(...octets('-'.repeat(large)), 10); else for (const x of couper(t, f.g ? large >> 1 : large)) b.push(...octets(x), 10); }
  b.push(27, 97, 0, 27, 69, 0, 29, 33, 0, 10, 10, 10, 29, 86, 66, 0); return Buffer.from(b);
}

export function creerImpression(C) {
  const { Err, DATA, BASE, BOUTIQUES, reglages, sauver, ecrire, texte, limite, lireJson } = C;
  const F = path.join(DATA, 'impressions.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return { jobs: [], vu: {} }; } };
  const euros = c => (c / 100).toFixed(2).replace('.', ',') + ' €', conf = (s, b) => ({ actif: false, ip: '', port: 9100, large: 48, copies: 1, ...(s.imprimantes?.[b] || {}) });

  /* a copy says so, with its time: the kitchen does not cook twice, the customer does not pay twice (owner, 30 Dec 2026) */
  const copie = (v, cuisine = false) => v.duplicata ? [['DUPLICATA', { g: 1, c: 1 }], ['Réimprimé le ' + new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ''), { c: 1 }], ...(cuisine ? [['COPIE - NE PAS RELANCER', { c: 1, b: 1 }]] : []), ['-']] : [];
  /* the bill: each line with its price. Not a receipt: the certified till stays the official one */
  /* unpaid: the customer pays by scanning the code at the top of the bill (owner, 30 Dec 2026) */
  const addition = (v, large) => escpos([...(v.test ? [['*** ESSAI ***', { c: 1, b: 1 }]] : []), ...copie(v), ...(v.qr ? [['SCANNEZ POUR PAYER', { c: 1, b: 1 }], [v.qr, { qr: 1, c: 1 }], ['Google Pay, Apple Pay, carte', { c: 1 }], ['-']] : []), [marque(), { c: 1, b: 1 }], [v.boutiqueNom, { c: 1 }], ['ADDITION', { g: 1, c: 1 }], ...(v.num ? [['N° ' + v.num, { b: 1, c: 1 }]] : []), [v.id, { c: 1 }], [`${v.date.split('-').reverse().join('/')} ${v.heure || ''}`.trim(), { c: 1 }], ['-'],
    ...v.lignes.map(l => [`${l.q} x ${l.nom}`, { d: euros(l.cents * l.q) }]), ['-'], ...(v.remise ? [[(v.remise.points ? 'Points Club ' : v.remise.caisse ? 'Remise ' : 'Bonus membre ') + String(v.remise.pct).replace('.', ',') + ' %', { d: '-' + euros(v.remise.cents) }]] : []), ...(v.remiseGroupe ? [['Remise de groupe', { d: '-' + euros(v.remiseGroupe.cents) }]] : []), ...(v.frais ? [['Livraison', { d: euros(v.frais) }]] : []), ['TOTAL', { b: 1, d: euros(v.total) }], ...(v.paiement.etat === 'payee' || v.paiement.etat === 'facture' ? [] : [['À PAYER', { g: 1, c: 1 }]]), [v.paiement.texte, { b: 1 }], ['-'],
    ...(v.interne ? [['Identifiant', { d: v.interne }]] : []), ['Ceci n’est pas un ticket de caisse', { c: 1 }]], large);

  /* « Retrouver un ticket » (server/retrouver.mjs): the customer's copy, with what was really paid when it is printed. Never a proof of payment when money is due; no QR code: a copy opens no new pickup */
  const bonCopie = (v, large) => { const j = d => d.split('-').reverse().join('/'), regle = v.solde === 0 && !v.annulee && v.reglements.length; return escpos([...(v.test ? [['*** ESSAI ***', { c: 1, b: 1 }]] : []), ...copie({ duplicata: true }), [marque(), { c: 1, b: 1 }], [v.boutiqueNom, { c: 1 }], ['BON DE COMMANDE', { c: 1, b: 1 }], [v.num, { g: 1, c: 1 }], ...(v.appel ? [[v.appel, { c: 1, b: 1 }]] : []),
    ['Commandée le', { d: `${j(v.creee.date)} ${v.creee.heure}` }], ['Prévue le', { d: `${j(v.date)} ${v.heure || ''}`.trim() }], ['-'], ...v.lignes.map(l => [`${l.q} x ${l.nom}${l.format ? ' (' + l.format + ')' : ''}`, { d: euros(l.cents * l.q) }]), ['-'],
    ...(v.remise ? [['Bonus membre', { d: '-' + euros(v.remise.cents) }]] : []), ...(v.remiseGroupe ? [['Remise de groupe', { d: '-' + euros(v.remiseGroupe.cents) }]] : []), ...(v.frais ? [['Livraison', { d: euros(v.frais) }]] : []), ['TOTAL', { b: 1, d: euros(v.total) }], ...v.reglements.map(r => ['Réglé, ' + r.moyen, { d: euros(r.cents) }]), ...v.remboursements.map(r => ['Remboursé', { d: '-' + euros(r.cents) }]), ['Reste à payer', { b: 1, d: euros(v.solde || 0) }], ['-'],
    [`Statut à l’impression : ${v.statutTexte}`, { c: 1, b: 1 }], ...(regle ? [] : [['CE DOCUMENT N’EST PAS UNE PREUVE DE PAIEMENT', { c: 1, b: 1 }]]), ...(v.code ? [['Code équipe', { d: v.code }], ['Identifiant', { d: v.interne }]] : []), [v.id, { c: 1 }], ...(v.interne ? [[v.interne, { barre: 1, c: 1 }]] : []), ['Ceci n’est pas un ticket de caisse', { c: 1 }]], large); };

  const ticket = (v, type, large) => { const c = v.client, quand = new Date(v.date + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    return escpos([...(v.test ? [['*** ESSAI ***', { c: 1, b: 1 }]] : []), ...copie(v, true), ...(v.num ? [['NUMERO ' + v.num, { g: 1, c: 1 }]] : []), ...(v.code ? [[v.code, { c: 1, b: 1 }]] : []), ...(type === 'annule' ? [['ANNULÉE', { g: 1, c: 1 }]] : []), ...(type === 'recue' ? [[v.prixFixe ? 'PAIEMENT À ORGANISER' : 'PRIX DE LIVRAISON À CONFIRMER', { c: 1, b: 1 }]] : []),
      [v.livraison ? 'LIVRAISON' : v.service === 'place' ? 'SUR PLACE' : v.pos ? 'À EMPORTER' : 'RETRAIT', { g: 1, c: 1 }], [v.heure || '--:--', { g: 1, c: 1 }], [`${quand} - ${v.boutiqueNom}`, { c: 1 }], [v.id, { c: 1 }], ...(v.interne ? [[v.interne, { c: 1 }]] : []), ...(v.creeLe ? [[`Commandée le ${new Date(v.creeLe).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')}`, { c: 1 }]] : []) /* owner, 30 Dec 2026: date and time of the order */, ['-'],
      ...v.lignes.flatMap(l => [[`${l.q} x ${l.nom}`, { g: 1 }]]), ['-'], ...(v.alcool ? [['ALCOOL : VERIFIER L’AGE (18 ANS)', { b: 1 }], ['-']] : []), ...(v.note ? [['NOTE : ' + v.note, { b: 1 }], ['-']] : []), ...(v.etiquettes.length ? [['Étiquettes : ' + v.etiquettes.join(', ')]] : []),
      [c.nom + (c.societe ? ', ' + c.societe : ''), { b: 1 }], ...(c.tel ? [['Tél. ' + c.tel]] : []), ...(c.adresse ? [[c.adresse]] : []), ...(v.acces ? [['Accès : ' + v.acces]] : []), ['-'], ...(v.remise ? [[(v.remise.points ? 'Points Club ' : v.remise.caisse ? 'Remise ' : 'Bonus membre ') + String(v.remise.pct).replace('.', ',') + ' % : -' + euros(v.remise.cents)]] : []), ...(v.remiseGroupe ? [['Remise de groupe : -' + euros(v.remiseGroupe.cents)]] : []), ['TOTAL ' + euros(v.total), { b: 1 }], [v.paiement.texte, { b: 1 }], ...(v.lien ? [[v.lien, { qr: 1, c: 1 }]] : []), ...(v.interne ? [[v.interne, { barre: 1, c: 1 }]] : []), ['Ceci n’est pas un ticket de caisse', { c: 1 }]], large); };

  /* the customer's paper: no phone, no e-mail, no full name (it is left on the counter) */
  /* same order as the ticket on the screen (owner's model, 30 Dec 2026); an order from before the codes prints without them */
  const ticketClient = (v, large) => { const jour = new Date(v.date + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }), liv = ['LIV', 'GRP', 'ENT', 'MER'].includes(v.reception);
    return escpos([...(v.test ? [['*** ESSAI ***', { c: 1, b: 1 }]] : []), ...copie(v), [marque(), { c: 1, b: 1 }], [(v.reception && v.reception !== 'RET' ? RECEPTIONS[v.reception].replace(/^Consommation sur place$/, 'Sur place') : 'Retrait').toUpperCase(), { d: `${jour} ${v.heure || ''}`.trim().toUpperCase() }], ...(v.lien ? [[v.lien, { qr: 1, c: 1 }]] : []), [liv ? 'VOTRE NUMÉRO DE COMMANDE' : 'VOTRE NUMÉRO DE RETRAIT', { c: 1, b: 1 }], [v.num, { g: 1, c: 1 }], ...(v.appel ? [[v.appel, { g: 1, c: 1 }]] : []), ['-'],
      ...v.lignes.map(l => [`${l.q} x ${l.nom}`, { b: 1 }]), ['-'], [v.boutiqueNom.toUpperCase(), { c: 1 }], ...(v.statutPaiement ? [[v.moyenCode === 'FAC' && v.statutPaiement !== 'PAID' ? 'SUR FACTURE' : STATUTS[v.statutPaiement][1].toUpperCase(), { c: 1, b: 1 }]] : []), ...(v.remiseGroupe ? [['Remise de groupe : -' + euros(v.remiseGroupe.cents)]] : []), ['TOTAL ' + euros(v.total), { b: 1 }], [v.paiement.texte], [liv ? 'Gardez ce ticket : ce numéro est celui de votre commande.' : 'Votre numéro s’affiche à l’écran quand votre commande est prête.', { c: 1 }], ['-'],
      ...(v.code ? [['Code équipe', { d: v.code }], ['Identifiant', { d: v.interne }]] : []), [v.id, { c: 1 }], ...(v.interne ? [[v.interne, { barre: 1, c: 1 }]] : []), ['Ceci n’est pas un ticket de caisse', { c: 1 }]], large); };

  const ajouter = (b, cle, commande, data, s, copies = conf(s, b).copies, plus = {}) => { const d = lire(); if (cle && d.jobs.some(j => j.cle === cle)) return false;
    d.jobs.push({ ...plus, id: crypto.randomBytes(8).toString('hex'), cle, commande, boutique: b, le: new Date().toISOString(), etat: 'attente', data: Buffer.concat(Array(copies).fill(data)).toString('base64') }); d.jobs = d.jobs.slice(-GARDES); ecrire(F, d); return true; };
  const typeDe = j => j.type || String(j.cle || '').split(':').at(-1), frais = j => Date.now() - Date.parse(j.le) < PERIME, recent = j => Date.now() - Date.parse(j.le) < JOUR;
  /** Queue a ticket for an order, once per type (new, to confirm, cancelled, client = the customer's paper once paid, addition = the bill, note = the bill before the payment). forcer = printed again on request:
      a ticket still waiting is sent again, never doubled; one that came out already is marked DUPLICATA. */
  const imprimer = (v, type, s, forcer = false) => { const p = conf(s, v.boutique); if (!p.actif || !p.ip) { if (forcer) throw new Err(400, 'Aucune imprimante active pour cette boutique (administration, « Caisse & plateformes »).'); return false; }
    const faire = x => type === 'client' ? ticketClient(x, p.large) : ['addition', 'note'].includes(type) ? addition(x, p.large) : ticket(x, type, p.large), seul = ['client', 'addition', 'note'].includes(type) ? 1 : undefined, plus = { type, num: v.num || '' };
    if (!forcer) return ajouter(v.boutique, v.id + ':' + type, v.id, faire(v), s, seul, plus);
    const d = lire(), de = d.jobs.filter(j => j.commande === v.id && typeDe(j) === type), att = de.find(j => j.etat === 'attente' && frais(j));
    if (att) { if (att.erreur && !(att.parti > Date.now() - 45e3)) { att.data = Buffer.concat(Array(seul || p.copies).fill(faire({ ...v, duplicata: att.duplicata }))).toString('base64'); att.apres = 0; ecrire(F, d); } return 'attente'; } /* no error yet, or handed to the printer a moment ago: leave it */
    const duplicata = !!v.dejaSortie || de.some(j => j.etat === 'ok') || !de.length && d.jobs.length >= GARDES && v.creeLe < d.jobs[0].le; let change = false; for (const j of de) if (j.etat === 'attente') { j.etat = 'remplace'; delete j.data; change = true; } if (change) ecrire(F, d);
    const auto = v.id + ':' + type; ajouter(v.boutique, lire().jobs.some(j => j.cle === auto) ? '' : auto, v.id, faire({ ...v, duplicata }), s, duplicata ? 1 : seul, { ...plus, ...(duplicata ? { duplicata: true } : {}) }); return duplicata ? 'duplicata' : 'imprime'; };
  /* one copy = one job, handed out once: without an answer from the printer it stays « envoye » and is never handed out again by itself */
  const copier = (v, doc, s) => { const p = conf(s, v.boutique); if (!p.actif || !p.ip) throw new Err(400, 'Aucune imprimante active pour cette boutique (administration, « Caisse & plateformes »).'); const d = lire(), id = crypto.randomBytes(8).toString('hex');
    d.jobs.push({ id, cle: '', commande: v.id, boutique: v.boutique, type: 'copie', unique: true, num: v.num || '', le: new Date().toISOString(), etat: 'attente', data: (doc === 'cuisine' ? ticket({ ...v, duplicata: true }, v.annulee ? 'annule' : 'confirme', p.large) : bonCopie(v, p.large)).toString('base64') }); d.jobs = d.jobs.slice(-GARDES); ecrire(F, d); return id; };
  const etatCopie = id => { const j = lire().jobs.find(x => x.id === id); return !j ? null : j.etat === 'attente' ? { etat: frais(j) ? 'attente' : 'abandonne', erreur: '' } : j.etat === 'envoye' ? { etat: Date.now() - j.parti > ATTENTE_COPIE ? 'incertain' : 'envoye', erreur: '' } : { etat: j.etat, erreur: j.erreur || '' }; };
  const reglerCopie = (id, sorti) => { const d = lire(), j = d.jobs.find(x => x.id === id); if (j) { j.etat = sorti ? 'ok' : 'abandonne'; delete j.data; ecrire(F, d); } };
  /** What was sent to the printer in the last 24 hours, latest first: ok, attente, perdu (too old to come out by itself) */
  const liste = b => lire().jobs.filter(j => j.commande && j.type && !j.unique && (!b || j.boutique === b) && ['ok', 'attente'].includes(j.etat) && recent(j)).slice(-60).reverse().map(j => ({ id: j.id, commande: j.commande, num: j.num || '', type: j.type, boutique: j.boutique, le: j.le, duplicata: !!j.duplicata, etat: j.etat === 'ok' ? 'ok' : frais(j) ? 'attente' : 'perdu', erreur: j.etat === 'ok' ? '' : j.erreur || '' }));
  const trouver = id => lire().jobs.find(j => j.id === id && j.commande && j.type) || null;
  /** staff: this ticket is no longer needed */
  const abandonner = id => { const d = lire(), j = d.jobs.find(x => x.id === id && x.etat === 'attente'); if (!j) throw new Err(409, 'Ce ticket est déjà sorti.'); j.etat = 'abandonne'; delete j.data; ecrire(F, d); };
  const etat = (b, s) => { const p = conf(s, b), d = lire(), j = d.jobs.filter(x => x.boutique === b), att = j.filter(x => x.etat === 'attente' && frais(x)), vu = d.vu[b] || null; return { actif: p.actif, vu, enLigne: !!vu && Date.now() - Date.parse(vu) < 6e4, attente: att.length, perdus: j.filter(x => x.etat === 'attente' && x.commande && x.type && !x.unique && !frais(x) && recent(x)).length, erreur: att.find(x => x.erreur)?.erreur || '', dernier: j.filter(x => x.etat === 'ok').at(-1)?.fin || null }; };

  /* ── the pont in the shop ── */
  const hache = t => crypto.createHash('sha256').update(t).digest('hex');
  async function route(req, u, s, ip, envoyer) {
    limite('imp' + ip, 1200, 6e5); const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim(), h = /^mbp_[A-Za-z0-9_-]{30,60}$/.test(t) ? Buffer.from(hache(t), 'hex') : null;
    const bonne = x => /^[0-9a-f]{64}$/.test(x || '') && crypto.timingSafeEqual(Buffer.from(x, 'hex'), h), appareil = h && Object.keys(BOUTIQUES).flatMap(k => (s.imprimantes?.[k]?.appareils || []).map(a => ({ ...a, b: k }))).find(a => bonne(a.cle));
    const b = appareil ? appareil.b : h && Object.keys(BOUTIQUES).find(k => bonne(s.imprimantes?.[k]?.cle)); if (!b) throw new Err(401, 'Clé d’imprimante inconnue : téléchargez un nouveau pont.');
    const d = lire(), maintenant = Date.now();
    if (req.method === 'GET' && u.pathname === '/api/imprimante/suivant') {
      const p = conf(s, b), j = p.actif && p.ip ? d.jobs.find(x => x.boutique === b && x.etat === 'attente' && maintenant - Date.parse(x.le) < PERIME && !(x.apres > maintenant)) : null;
      if (j) { j.apres = maintenant + 45e3; j.parti = maintenant; if (j.unique) j.etat = 'envoye'; } const vu = x => maintenant - Date.parse(d.vu[x] || 0) > 2e4; if (j || vu(b) || appareil && vu(appareil.id)) { d.vu[b] = new Date().toISOString(); if (appareil) d.vu[appareil.id] = d.vu[b]; ecrire(F, d); }
      return envoyer(j ? { id: j.id, ip: p.ip, port: p.port, data: j.data } : { id: '' });
    }
    if (req.method === 'POST' && u.pathname === '/api/imprimante/fait') { const r = await lireJson(req), e = lire(), j = e.jobs.find(x => x.id === r.id && x.boutique === b); if (!j) throw new Err(404, 'Ticket introuvable');
      if (r.ok === true) { j.etat = 'ok'; j.fin = new Date().toISOString(); delete j.erreur; delete j.data; } else { delete j.parti; if (j.unique && j.etat === 'envoye') { j.etat = 'echec'; delete j.data; } j.erreur = texte(String(r.erreur || 'injoignable').slice(0, 160), 160, 'Erreur', false); j.apres = Date.now() + 15e3; } ecrire(F, e); return envoyer({ ok: true }); }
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

  /* ── the tablets that print by themselves (Android apps). Only the fingerprint of each key is kept ── */
  const reglage = b => { const ip = String(b.ip || '').trim(), port = Number(b.port); if (!ipOk(ip)) throw new Err(400, 'Adresse IP de l’imprimante : une adresse du réseau de la boutique, par exemple 192.168.1.50.');
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Err(400, 'Port : 9100 pour presque toutes les imprimantes.'); if (![32, 48].includes(b.large) || ![1, 2, 3].includes(b.copies)) throw new Err(400, 'Choix inconnu.'); return { ip, port, large: b.large, copies: b.copies }; };
  const appareils = (b, s) => { const d = lire(); return (conf(s, b).appareils || []).map(({ cle, ...a }) => ({ ...a, vu: d.vu[a.id] || null })); };
  const vueTablette = (b, s) => { const { ip, port, large, copies, actif } = conf(s, b); return { ip, port, large, copies, actif, etat: etat(b, s), appareils: appareils(b, s), essai: (j => j ? { id: j.id, etat: j.etat, erreur: j.erreur || '' } : null)(lire().jobs.filter(x => x.boutique === b && !x.commande).at(-1)) /* the last test ticket, not an older stuck one */ }; };
  const retirer = (x, bt, id) => { const p = x.imprimantes?.[bt]; if (p?.appareils) p.appareils = p.appareils.filter(a => a.id !== id); };
  /** One tablet of a shop: b.action = associer (printer chosen on the tablet; gives its key), retirer, essai. */
  function tablette(b, bt, moi) {
    if (b.action === 'retirer') return { s: sauver(x => retirer(x, bt, String(b.appareil || ''))) };
    if (b.action === 'essai') return { s: essayer(bt, reglages()) };
    /* from a browser (owner, 30 Dec 2026: « choose or connect printer using its ip address »): the address of the shop's printer, then the small program of
       this PC, which carries the tickets to it. Each PC has its own key, so a program already running in the shop keeps working */
    if (b.action === 'regler') { const r = reglage(b); return { s: sauver(x => { (x.imprimantes ||= {})[bt] = { ...conf(x, bt), ...r, actif: true }; }) }; }
    const pc = b.action === 'pont'; if (!pc && b.action !== 'associer') throw new Err(400, 'Action inconnue.'); if (pc) { const p = conf(reglages(), bt); if (!p.actif || !p.ip) throw new Err(400, 'Enregistrez d’abord l’adresse IP de l’imprimante.'); b = { ...p, nom: 'Ordinateur', app: 'caisse', systeme: b.systeme }; }
    const r = reglage(b), k = 'mbp_' + crypto.randomBytes(30).toString('base64url'), id = crypto.randomBytes(8).toString('hex'), nom = texte(String(b.nom || 'Tablette').slice(0, 60), 60, 'Nom'), app = b.app === 'cuisine' ? 'cuisine' : 'caisse';
    const s = sauver(x => { if (b.appareil) retirer(x, bt, String(b.appareil)); const p = (x.imprimantes ||= {})[bt] = { ...conf(x, bt), ...r, actif: true }; if ((p.appareils ||= []).length >= 12) throw new Err(400, 'Déjà 12 tablettes pour cette boutique : retirez-en une dans l’administration.'); p.appareils.push({ id, nom, app, par: moi.nom, le: new Date().toISOString(), cle: hache(k) }); });
    if (pc) { const py = b.systeme === 'python'; return { s, fichier: { nom: py ? 'pont-mamaboon.py' : `pont-mamaboon-${bt}.cmd`, contenu: py ? pontPython(k) : pontWindows(k, bt) } }; }
    return { s, cle: k, id };
  }

  /* ── admin ── */
  const vueAdmin = s => Object.fromEntries(Object.keys(BOUTIQUES).map(b => { const { cle, appareils: _, ...p } = conf(s, b); return [b, { nom: BOUTIQUES[b].nom, ...p, pont: !!cle, appareils: appareils(b, s), etat: etat(b, s) }]; }));
  const essayer = (bt, s) => { const p = conf(s, bt); if (!p.actif || !p.ip) throw new Err(400, 'Enregistrez d’abord l’adresse IP, avec « Imprimer les commandes » coché.');
    ajouter(bt, '', '', escpos([['MamaBoon', { g: 1, c: 1 }], ['Essai d’imprimante réussi', { c: 1, b: 1 }], [BOUTIQUES[bt].nom, { c: 1 }], ['-'], ['Accents : é è ê à ç ù €'], ['Cơm Saïgon, Bánh mì Hội An'], [new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })]], p.large), { ...s, imprimantes: { [bt]: { ...p, copies: 1 } } }); return s; };
  async function admin(b, s) {
    const bt = b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
    if (b.action === 'regler') {
      const r = reglage(b); return { s: sauver(x => { (x.imprimantes ||= {})[bt] = { ...(x.imprimantes[bt] || {}), ...r, actif: b.actif === true }; }) };
    }
    if (b.action === 'pont') { const k = 'mbp_' + crypto.randomBytes(30).toString('base64url'), py = b.systeme === 'python'; s = sauver(x => { (x.imprimantes ||= {})[bt] = { ...conf(x, bt), cle: hache(k) }; }); return { s, fichier: { nom: py ? 'pont-mamaboon.py' : `pont-mamaboon-${bt}.cmd`, contenu: py ? pontPython(k) : pontWindows(k, bt) } }; }
    if (b.action === 'retirer') return { s: sauver(x => retirer(x, bt, String(b.appareil || ''))) };
    if (b.action === 'essai') return { s: essayer(bt, s) };
    throw new Err(400, 'Action inconnue.');
  }
  return { copier, etatCopie, reglerCopie, imprimer, liste, trouver, abandonner, etat, route, admin, vueAdmin, tablette, vueTablette };
}
