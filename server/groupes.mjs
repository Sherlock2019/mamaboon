/* MamaBoon Together (owner, 24 Dec 2026): « Commande groupée ». Everyone picks and pays for their own meal, all bags go to the same place.
   A group is a delivery object (DATA/groupes/<id>.json), never a sale: at closing each basket becomes ONE ordinary order, so the kitchen,
   the stock and the revenue see it once. Money and states are decided here; the browser only shows them.
   OPEN → PAYMENT_PENDING → CONFIRMED → PREPARING → READY → DISPATCHED → DELIVERED, or REVIEW (a person decides), CANCELLED, EXPIRED. */
import { exigerMajeur } from './legal.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { tarifDe, tarifer, fraisClient, etiquettesDe, NOMS_COURSIER, permis } from './livraison.mjs';
import { totalDe } from './bonus.mjs';
import { lireMixte, partsMixte } from './v2.mjs';
import { refus } from './enseigne.mjs';

/* ── pure rules, tested alone ── */
/* two offers, each with its own rule per shop (owner, 24 Dec 2026): GROUP_PICKUP « Commande groupée », GROUP_DELIVERY « Livraison groupée » */
export const TYPES = ['GROUP_PICKUP', 'GROUP_DELIVERY'];
export const OFFRE = (b, t) => ({ version: 0, actif: true, remise: true, bps: 1000, seuil: 10000, min: 2, max: 10, clotureMin: 60 });
export const offreDe = (s, b, t) => { const o = { ...OFFRE(b, t), ...(s.offres?.[b]?.[t]?.publiee || {}) }; if (t === 'GROUP_DELIVERY') { const { actif, max, clotureMin } = groupeDe(s, b); Object.assign(o, { actif, max, clotureMin }); } return o; };
/** The group discount, once, on dishes only: rounded to the cent, shared by largest remainder, ties by stable id. rows {id, member, cents}. */
export function groupDiscount(rows, rule) {
  const total = rows.reduce((s, r) => s + r.cents, 0), members = new Set(rows.filter(r => r.cents > 0).map(r => r.member)).size;
  const bps = rule && rule.remise && total >= rule.seuil && members >= rule.min ? rule.bps : 0, discount = Number((BigInt(total) * BigInt(bps) + 5000n) / 10000n);
  const parts = rows.map(r => { const raw = BigInt(r.cents) * BigInt(bps); return { id: r.id, cents: Number(raw / 10000n), reste: Number(raw % 10000n) }; });
  let left = discount - parts.reduce((s, r) => s + r.cents, 0); parts.sort((a, b) => b.reste - a.reste || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); for (let i = 0; i < left; i++) parts[i].cents++;
  return { total, members, bps, discount, net: total - discount, allocations: Object.fromEntries(parts.map(p => [p.id, p.cents])) };
}
/** Savings on delivery only (owner's brief, 24 Dec 2026). solos = what each person would really pay alone (null = unknown), shares = the split of the one group delivery.
    Never deducted from anything, never invented: one unknown price and no saving is announced. */
export function comparer(solos, shares, moi) {
  const ids = Object.keys(shares), som = o => ids.reduce((t, i) => t + o[i], 0), connus = ids.length > 0 && ids.every(i => Number.isInteger(solos[i])), groupe = som(shares), sep = connus ? som(solos) : null, a = Object.hasOwn(shares, moi), solo = a && Number.isInteger(solos[moi]) ? solos[moi] : null;
  return { participantCount: ids.length, currency: 'EUR', separateTotalCents: sep, groupDeliveryCents: groupe, groupSavingsCents: sep === null ? null : sep - groupe, mySoloCents: solo, myShareCents: a ? shares[moi] : null, mySavingsCents: solo === null ? null : solo - shares[moi], comparisonStatus: connus ? 'estimated' : 'unavailable' };
}
/* Livraison groupée (owner, 27 Dec 2026, « Implement livraison grouped »): open by default in every shop whose delivery prices are active (Admin › Livraison automatique);
   a shop without them keeps only the Commande groupée. Commande groupée is open at both. Whatever the admin saved in Admin › V2 › Livraison groupée wins. */
export const GROUPE = (b, s = {}) => ({ actif: tarifDe(s, b).actif === true, max: 10, clotureMin: 60, paiementMin: 10, trajet: 15, simultanes: 6, port: 'partage', avance: true });
export const groupeDe = (s, b) => ({ ...GROUPE(b, s), ...((s.groupes || {})[b] || {}) });
/** The savings line of the menu bar (owner, 27 Dec 2026), from the group's own rule only: what I save now, or how much more the group needs and what I would then save.
    rows as for groupDiscount, `moi` = my row id. Never a promise the rule does not make: no rule, no number. */
export function incitation(rows, moi, rule) {
  if (!rule || !rule.remise || !(rule.bps > 0)) return { remise: false };
  const D = groupDiscount(rows, rule); if (D.bps) return { remise: true, economie: D.allocations[moi] || 0, manque: 0, gain: 0 };
  const L = rows.some(r => r.id === moi) ? rows : [...rows, { id: moi, member: moi, cents: 0 }], moiM = L.find(r => r.id === moi).member, n = new Set(L.filter(r => r.cents > 0 || r.member === moiM).map(r => r.member)).size;
  if (n < rule.min) return { remise: true, economie: 0, manque: null, gain: 0, personnes: rule.min - n };
  /* the threshold is reached but the rule still needs my meal to count me: any dish unlocks it */ if (D.total >= rule.seuil) return { remise: true, economie: 0, manque: 0, gain: 0, membre: true };
  const manque = rule.seuil - D.total, D2 = groupDiscount(L.map(r => r.id === moi ? { ...r, cents: r.cents + manque } : r), rule);
  return { remise: true, economie: 0, manque, gain: D2.bps ? D2.allocations[moi] || 0 : 0 };
}
/** Deadlines offered in the picker: every quarter of an hour from `debut` (rounded up) to `fin`, the shop's own limit, which is always offered. At most 96. */
/* 96 choices at most: every quarter for a day, wider steps when the slot is further (after a holiday), and always the shop's own limit last: it is the one chosen at first */
export function limitesDe(debut, fin) { const m = 15 * 6e4, q = [1, 2, 4, 8, 16, 32, 96].map(n => n * m).find(x => (fin - debut) / x <= 94) || 96 * m, l = []; for (let t = Math.ceil(debut / q) * q; t < fin && l.length < 95; t += q) l.push(t); if (fin >= debut) l.push(fin); return l; }
/** Owner, 24 Dec 2026: the group always pays the courier, split between the people (« partage »). « bareme » = the price bands of a single delivery. */
export const tarifGroupe = (T, b, km, total, port) => { const t = tarifer(T, b, km, total); return t && port !== 'bareme' ? { ...t, frais: t.cout, aide: 0, prochain: null, offert: null } : t; };
/** Equal shares to the cent: floor for everyone, the remaining cents one by one in the stable order given. */
export const parts = (frais, n) => { if (!n) return []; const b = Math.floor(frais / n), r = frais - b * n; return Array.from({ length: n }, (_, i) => b + (i < r ? 1 : 0)); };
export const ETATS = ['OPEN', 'LOCKED', 'PAYMENT_PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED', 'DELIVERED', 'REVIEW', 'CANCELLED', 'EXPIRED'];
const SUITE = { OPEN: ['LOCKED', 'CANCELLED', 'EXPIRED'], LOCKED: ['PAYMENT_PENDING', 'REVIEW', 'CANCELLED', 'EXPIRED'], PAYMENT_PENDING: ['CONFIRMED', 'REVIEW', 'CANCELLED'], REVIEW: ['PAYMENT_PENDING', 'CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'READY', 'DELIVERED', 'REVIEW', 'CANCELLED'], PREPARING: ['READY', 'DELIVERED', 'REVIEW', 'CANCELLED'], READY: ['DISPATCHED', 'DELIVERED', 'PREPARING', 'REVIEW', 'CANCELLED'], DISPATCHED: ['DELIVERED', 'REVIEW'], DELIVERED: [], CANCELLED: [], EXPIRED: [] };
export const permisEtat = (de, vers) => (SUITE[de] || []).includes(vers);

const parisDe = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
/** Paris wall clock → instant, right on both sides of a clock change. */
export function instant(date, heure) { const cible = Date.parse(`${date}T${heure}:00Z`); let t = cible; for (let i = 0; i < 3; i++) { const p = parisDe(t); t += cible - Date.parse(`${p.date}T${p.heure}:00Z`); } return t; }
const enMin = h => +h.slice(0, 2) * 60 + +h.slice(3), enH = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const net = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const FINIS = ['DELIVERED', 'CANCELLED', 'EXPIRED'], VIVANTS = ['CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED'];

export function creerGroupes(C) {
  const { Err, DATA, reglages, sauver, ecrire, toutes, lireCmd, ecrireCmd, journal, verifier, FOURNISSEURS, texte, validerPanier, limite, memeSite, lireJson, signer, egal, EMAIL, SECURE, BASE, BOUTIQUES, V2, LIVREURS, origineOk } = C;
  const DIR = path.join(DATA, 'groupes'); fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
  let decale = 0; const maintenant = () => Date.now() + decale, iso = () => new Date(maintenant()).toISOString();
  const IDG = /^[a-z0-9]{12}$/, fG = id => path.join(DIR, id + '.json'), A = 'abcdefghijkmnpqrstuvwxyz23456789', alea = n => [...crypto.randomBytes(n)].map(x => A[x % 32]).join('');
  const euros = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }), hash = t => crypto.createHash('sha256').update('groupe:' + t).digest('hex');
  const lire = id => { if (!IDG.test(id || '')) return null; try { return JSON.parse(fs.readFileSync(fG(id), 'utf8')); } catch { return null; } };
  const tous = () => fs.readdirSync(DIR).filter(f => /^[a-z0-9]{12}\.json$/.test(f)).map(f => lire(f.slice(0, -5))).filter(Boolean).sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  const garder = g => ecrire(fG(g.id), g), noter = (g, t) => { (g.journal ||= []).push({ a: iso(), texte: t }); };
  const passer = (g, e, pourquoi = '') => { if (g.etat === e) return; if (!permisEtat(g.etat, e)) throw new Err(409, `Changement impossible : ${g.etat} vers ${e}.`); g.etat = e; (g.etats ||= {})[e] = iso(); noter(g, e + (pourquoi ? ' : ' + pourquoi : '')); };

  /* one writer at a time per group, inside this process and between the two A/B copies of the server */
  const files = new Map();
  const dort = ms => new Promise(r => setTimeout(r, ms));
  async function verrou(id, fn) {
    const avant = files.get(id) || Promise.resolve(); let lache; const moi = new Promise(r => { lache = r; }); files.set(id, avant.then(() => moi)); await avant;
    const L = path.join(DIR, id + '.verrou'); let fd = null;
    try {
      for (let i = 0; fd === null; i++) try { fd = fs.openSync(L, 'wx', 0o600); } catch (e) { if (e.code !== 'EEXIST') throw e; try { if (Date.now() - fs.statSync(L).mtimeMs > 45000) fs.unlinkSync(L); } catch { /* just released */ } if (i > 400) throw new Err(503, 'Groupe occupé. Réessayez.'); await dort(25); }
      return await fn();
    } finally { if (fd !== null) { fs.closeSync(fd); try { fs.unlinkSync(L); } catch { /* gone */ } } lache(); }
  }
  /** Change a group under its lock. fn throws to give up: nothing is saved. */
  const changer = (id, fn) => verrou(id, async () => { const g = lire(id); if (!g) throw new Err(404, 'Groupe introuvable.'); const r = await fn(g); garder(g); return r === undefined ? g : r; });
  const numero = k => verrou('compteur0000', async () => { const f = path.join(DIR, 'compteurs'); let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { d = {}; } d[k] = (d[k] || 0) + 1; ecrire(f, d); return `${k}-${String(d[k]).padStart(3, '0')}`; });

  /* ── invitation link: derived from the server secret, so it is written nowhere; « révoquer » changes the version ── */
  const jetonDe = g => g.pub + signer(`groupe:${g.id}:${g.pub}:${g.version || 1}`).slice(0, 26).replace(/[^A-Za-z0-9_-]/g, '');
  const parJeton = t => { if (typeof t !== 'string' || !/^[A-Za-z0-9_-]{30,60}$/.test(t)) return null; const g = tous().find(x => t.startsWith(x.pub)); return g && egal(t, jetonDe(g)) ? g : null; };
  const lienDe = g => `${g.site || BASE}/g/${jetonDe(g)}`;

  /* ── the visitor: one private cookie, a few « group.secret » pairs, the active one first ── */
  const COOKIE = SECURE ? '__Secure-mbgroupe' : 'mbgroupe';
  const badges = req => { const c = (req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '=')); return (c ? c.slice(COOKIE.length + 1) : '').split('~').map(x => x.split('.')).filter(([a, b]) => IDG.test(a || '') && /^[a-z0-9]{32}$/.test(b || '')).slice(0, 4); };
  const poser = l => ({ 'set-cookie': `${COOKIE}=${l.slice(0, 4).map(x => x.join('.')).join('~')}; Path=/api/g; HttpOnly; SameSite=Lax; Max-Age=${l.length ? 5 * 86400 : 0}${SECURE ? '; Secure' : ''}` });
  const moiDans = (g, secret) => g.participants.find(p => p.h === hash(secret) && !['parti', 'refuse'].includes(p.statut));
  const siens = req => badges(req).map(([id, k]) => { const g = lire(id), p = g && moiDans(g, k); return { id, k, g, p }; });
  const actif = req => { const l = siens(req); return l.find(x => x.p && !FINIS.includes(x.g.etat)) || l.find(x => x.p) || l[0] || null; };
  const exiger = req => { const x = actif(req); if (!x?.p) throw new Err(401, 'Rejoignez d’abord un groupe.'); if (x.p.statut === 'demande') throw new Err(403, 'L’organisateur n’a pas encore accepté votre demande.'); return x; };
  const participe = g => g.participants.filter(p => !['parti', 'refuse', 'demande'].includes(p.statut)), valides = g => g.participants.filter(p => p.panier && ['valide', 'paye'].includes(p.statut));

  const retraitG = g => g.type === 'GROUP_PICKUP';
  /* « Qui paie ? » (owner, 27 Dec 2026): « chacun » (default) or « organisateur », who pays every basket in one payment at closing; the others only pick dishes */
  const parOrg = g => g.paie === 'organisateur', PAIES = ['chacun', 'organisateur'];
  /* the latest closing the shop accepts: its own rule before the pickup or delivery time; the organiser may move it earlier, never later */
  const clotureMax = (g, s) => instant(g.date, g.heure) - regleDe(s, g.boutique, g.type || 'GROUP_DELIVERY').clotureMin * 6e4;
  const limites = (g, s) => limitesDe(maintenant() + 10 * 6e4, clotureMax(g, s)).map(parisDe);
  /* « Last Minute Promotion » dishes (owner, 24 Dec 2026) are paid at their own price: they count for no group discount, no threshold and no delivery step */
  const promoDe = lignes => lignes.reduce((t, l) => t + (l.promo ? l.cents * l.q : 0), 0), stdDe = p => p.panier.net - (p.panier.promo || 0);
  /** What a basket would pay for its own courier: a basket with promotions only pays all of it. */
  const seulPrix = (T, b, km, p) => { const t = tarifer(T, b, km, p.net - (p.promo || 0)); return t ? (p.promo && p.net === p.promo && C.promos().portClient(b) ? t.cout : t.frais) : null; };
  /** When and how this person's bag is handed over, for the promotion limits. */
  const quandDe = (g, liv, plus = {}) => ({ date: g.date, heure: liv ? liv.heure : retraitG(g) ? g.heure : g.depart, mode: retraitG(g) && !liv ? 'retrait' : 'livraison', ...plus });
  /** Promotion portions held by baskets already in an open pickup group (when people pay first, their orders hold them). */
  const reserves = () => tous().filter(g => g.etat === 'OPEN' && !g.test).flatMap(g => g.participants.filter(p => p.statut === 'valide' && p.panier?.promo && !p.commande && !p.existante).map(p => ({ cle: g.id + p.id, lignes: p.panier.lignes })));
  /** Rules of one offer in one shop. A collective pickup has no trip and no courier. */
  const regleDe = (s, b, t) => { const R = groupeDe(s, b); if (t !== 'GROUP_PICKUP') return R; const O = offreDe(s, b, t); return { ...R, actif: O.actif && !refus(s, b, 'retrait'), max: O.max, clotureMin: O.clotureMin, trajet: 0, port: 'partage' }; };
  /* one person = one member, even with two places in the group; an order placed before is never discounted afterwards */
  const lignesRemise = g => valides(g).filter(p => !p.existante).map(p => ({ id: p.id, member: String(p.panier.email || p.id).toLowerCase(), cents: stdDe(p) })), remiseDe = g => groupDiscount(lignesRemise(g), g.offre);
  /** The savings line for one person; `ajout` = their basket not in the group yet ({ net, promo }), counted instead of what they had. */
  const incitationDe = (g, p, ajout = null, email = null) => { const L = lignesRemise(g).filter(r => !ajout || r.id !== p.id); if (ajout) L.push({ id: p.id, member: String(email || p.panier?.email || p.id).toLowerCase(), cents: ajout.net - (ajout.promo || 0) }); return incitation(L, p.id, g.offre); };

  /* ── « pay before joining » (owner, 24 Dec 2026), both kinds of group. Pickup: free with the group, or one's own courier in full. Group delivery: the price is fixed when the person confirms, with no refund and no extra later.
     Courier price ÷ people with a confirmed meal at that moment, 2 at least (MamaBoon covers what is missing); the discount counts paid meals plus this one ── */
  const fixes = g => g.participants.filter(p => p.fixe && p.panier && ['attend', 'paye'].includes(p.statut));
  function prixFixe(g, p, cents, email, s, plus = {}) {
    const std = cents - (plus.promo || 0), pick = retraitG(g), t = pick ? { frais: plus.liv?.frais || 0, livreur: plus.liv?.livreur } : tarifGroupe(tarifDe(s, g.boutique), g.boutique, g.km, std, g.port); if (!t) throw new Err(409, 'Aucun coursier disponible pour cette adresse.');
    const n = fixes(g).filter(x => x.id !== p.id).length + 1, D = groupDiscount([...valides(g).filter(x => x.id !== p.id && !x.existante).map(x => ({ id: x.id, member: String(x.panier.email || x.id).toLowerCase(), cents: stdDe(x) })), { id: p.id, member: String(email || p.id).toLowerCase(), cents: std }], g.offre);
    const remise = Math.round(std * D.bps / 10000), part = pick ? t.frais : Math.ceil(t.frais / Math.max(2, n)); return { part, remise, bps: D.bps, livreur: t.livreur, total: cents - remise + part };
  }

  /** Group delivery: the courier share of this person, shown before they confirm. Paying first: exactly the price they would be asked now; otherwise the largest equal share. */
  function partDe(g, p, s) {
    if (retraitG(g) || g.etat !== 'OPEN') return null; if (p.fixe && ['attend', 'paye'].includes(p.statut)) return { cents: p.fixe.part, exact: true }; const T = tarifDe(s, g.boutique);
    if (g.avance) { const t = tarifGroupe(T, g.boutique, g.km, p.panier ? stdDe(p) : 0, g.port); return t ? { cents: Math.ceil(t.frais / Math.max(2, fixes(g).filter(x => x.id !== p.id).length + 1)), exact: true } : null; }
    const v = valides(g), t = tarifGroupe(T, g.boutique, g.km, v.reduce((x, q) => x + stdDe(q), 0), g.port); return t ? { cents: Math.ceil(t.frais / (v.length + (v.includes(p) ? 0 : 1))), exact: false } : null;
  }
  /* ── money: the whole group is one basket for the delivery price ── */
  const produitsDe = p => p.panier.net;
  function estimer(g, s = reglages()) {
    if (g.avance) { const v = valides(g), F = fixes(g), total = v.reduce((t, p) => t + produitsDe(p), 0), D = remiseDe(g), t = retraitG(g) ? { frais: 0, cout: 0 } : tarifGroupe(tarifDe(s, g.boutique), g.boutique, g.km, D.total, g.port), de = k => Object.fromEntries(F.map(p => [p.id, p.fixe[k]]));
      return { total, n: v.length, remise: v.reduce((x, p) => x + (p.fixe?.remise || 0), 0), remises: de('remise'), membres: D.members, base: D.total, frais: t ? t.frais : null, cout: t?.cout, livreur: t?.livreur, parts: de('part'), prochain: null, offert: null }; }
    const v = valides(g), total = v.reduce((t, p) => t + produitsDe(p), 0), D = remiseDe(g), rem = { remise: D.discount, remises: D.allocations, membres: D.members, base: D.total };
    /* pickup together is free; whoever wants their own address and time pays their own courier, in full */
    if (retraitG(g)) return { total, n: v.length, ...rem, frais: 0, cout: 0, parts: Object.fromEntries(v.map(p => [p.id, p.panier.liv?.frais || 0])) };
    const t = tarifGroupe(tarifDe(s, g.boutique), g.boutique, g.km, v.reduce((x, p) => x + stdDe(p), 0) - D.discount, g.port); if (!t) return { total, n: v.length, ...rem, frais: null };
    const qui = [...new Set(v.map(p => p.id))].sort(), q = parts(t.frais, qui.length); return { total, n: v.length, ...rem, frais: t.frais, cout: t.cout, livreur: t.livreur, parts: Object.fromEntries(qui.map((id, i) => [id, q[i]])), prochain: t.prochain, offert: t.offert };
  }

  /** The caller's comparison. `ajout` = their basket not yet in the group, counted once. After closing, the frozen prices. */
  function economies(g, moi, s = reglages(), ajout = null) {
    if (retraitG(g)) return null;
    const T = tarifDe(s, g.boutique), solo = c => seulPrix(T, g.boutique, g.km, c), fin = { groupVersion: hash(JSON.stringify([g.participants.map(p => [p.id, p.statut, p.panier?.net]), g.etat])).slice(0, 12), expiresAt: g.cloture };
    if (g.etat !== 'OPEN') { if (!g.solos) return null; const v = valides(g).map(p => p.id).filter(i => Number.isInteger((g.parts || {})[i])); return { ...comparer(g.solos, Object.fromEntries(v.map(i => [i, g.parts[i]])), moi), ...fin }; }
    if (g.avance) { const L = Object.fromEntries(valides(g).filter(p => p.fixe).map(p => [p.id, [p.panier, p.fixe.part]])), q = g.participants.find(p => p.id === moi); if (ajout !== null) L[moi] = [ajout, prixFixe(g, q, ajout.net, q.panier?.email, s, { promo: ajout.promo }).part]; else if (q?.fixe && q.panier) L[moi] = [q.panier, q.fixe.part]; const ids = Object.keys(L); return ids.length ? { ...comparer(Object.fromEntries(ids.map(i => [i, solo(L[i][0])])), Object.fromEntries(ids.map(i => [i, L[i][1]])), moi), ...fin } : null; }
    const P = Object.fromEntries(valides(g).map(p => [p.id, p.panier])); if (ajout !== null) P[moi] = ajout; const ids = Object.keys(P).sort(); if (!ids.length) return null;
    const t = tarifGroupe(T, g.boutique, g.km, ids.reduce((x, i) => x + P[i].net - (P[i].promo || 0), 0), g.port); if (!t) return null; const q = parts(t.frais, ids.length);
    return { ...comparer(Object.fromEntries(ids.map(i => [i, solo(P[i])])), Object.fromEntries(ids.map((i, k) => [i, q[k]])), moi), ...fin };
  }

  /* ── what a participant sees: totals, their own part, and who ordered which dishes (owner, 24 Dec 2026). Amounts and payments of the others: organiser only.
     Never a surname, phone, e-mail, address, note or allergy of somebody else ── */
  const repasDe = (g, p, E) => participe(g).map(x => { const moi = x.id === p.id, v = (['valide', 'paye'].includes(x.statut) || (x.statut === 'attend' && (p.organisateur || moi))) && x.panier; let o = null; if (v && x.commande && (p.organisateur || moi)) try { o = lireCmd(x.commande); } catch { /* gone */ }
    return { alias: x.alias, organisateur: !!x.organisateur, moi, ord: v ? x.ord || null : null, plats: v ? (x.panier.lignes || []).map(l => ({ id: l.id, nom: l.nom, q: l.q, ...(p.organisateur || moi ? { cents: l.cents * l.q } : {}) })) : [], pret: !!v, ...(v && x.statut === 'attend' ? { attend: true } : {}), seul: !!(v && x.panier.liv), ...(v && (p.organisateur || moi) ? { total: x.panier.net - (E.remises?.[x.id] || 0) + (E.parts?.[x.id] || 0), payee: x.statut === 'attend' ? null : o ? !!o.payeLe : null } : {}) }; });
  function vue(g, p, s = reglages()) {
    const type = g.type || 'GROUP_DELIVERY', pick = retraitG(g), R = regleDe(s, g.boutique, type), base = { type, id: g.id, code: g.code, nom: g.nom, entreprise: g.entreprise || '', etat: g.etat, test: !!g.test, boutique: g.boutique, boutiqueNom: BOUTIQUES[g.boutique].nom, date: g.date, heure: g.heure, cloture: g.cloture, serveur: iso(), max: g.max, n: participe(g).length };
    if (p.statut === 'demande') return { ...base, demande: true, nom: '', entreprise: '', n: undefined };
    const E = g.etat === 'OPEN' ? estimer(g, s)  : { ...g.bilan, parts: g.parts || {}, remises: g.remises || {} }, o = p.commande ? (() => { try { return lireCmd(p.commande); } catch { return null; } })() : null;
    return { ...base, paie: g.paie || 'chacun', ...(p.organisateur && g.etat === 'OPEN' ? { clotureMax: new Date(clotureMax(g, s)).toISOString(), limites: limites(g, s) } : {}), ...(g.etat === 'OPEN' ? { incitation: incitationDe(g, p), livraisonPart: partDe(g, p, s) } : {}), avance: !!g.avance, offre: g.offre ? { type, avance: !!g.avance, remise: g.offre.remise, bps: g.offre.bps, seuil: g.offre.seuil, min: g.offre.min } : null, base: E.base ?? null, membres: E.membres ?? null, remise: E.remise || 0,
      ...(pick ? { heuresSeul: g.etat === 'OPEN' ? heuresSeul(g, s) : [], livraisonOuverte: tarifDe(s, g.boutique).actif, ...(p.organisateur && !['OPEN', 'CANCELLED', 'EXPIRED'].includes(g.etat) ? { codeRetrait: g.retrait } : {}) } : {}), adresse: g.adresse, point: g.point, organisateurNom: g.organisateur, valides: valides(g).length, total: E.total || 0, repas: repasDe(g, p, E), frais: E.frais ?? null, cout: E.cout ?? null, port: g.port || 'partage', shippingComparison: p.panier ? economies(g, p.id, s) : null, prochain: E.prochain || null, offert: E.offert || null, limite: g.limite || null, raison: g.etat === 'REVIEW' || g.etat === 'CANCELLED' ? g.raison || '' : '',
      moi: { alias: p.alias, ord: p.ord || null, statut: p.statut, organisateur: !!p.organisateur, total: p.panier ? p.panier.net : 0, std: p.panier ? stdDe(p) : 0, remise: p.panier ? E.remises?.[p.id] || 0 : 0, recep: p.panier?.liv ? { adresse: p.panier.liv.adresse, acces: p.panier.liv.acces, heure: p.panier.liv.heure, frais: p.panier.liv.frais } : null, part: p.panier ? E.parts?.[p.id] ?? null : null, raison: p.raison || '', items: p.panier?.items || null, commande: o ? { id: o.id, k: o.jeton, payee: !!o.payeLe, ...(p.regle && !o.payeLe ? { reglement: { m: o.mixte ? 'mixte' : o.titreResto ? 'ticket' : 'boutique', ...(o.mixte ? { ticket: Math.min(o.mixte.ticket, o.total), reste: o.mixte.reste } : {}) } } : {}), ...(o.remboursement ? { rendre: { cents: o.remboursement.cents, fait: !!o.remboursement.fait } } : {}), statut: o.statut, total: o.total, aPayer: g.etat === 'PAYMENT_PENDING' && !g.arranger && !o.payeLe && o.statut === 'attente' } : null },
      arranger: !!g.arranger, methodes: (g.avance && g.etat === 'OPEN') || (g.etat === 'PAYMENT_PENDING' && !g.arranger) ? V2.enLigne(s, g.boutique, !!g.test) : [], suivi: o?.suivi?.lien || '', peutInviter: g.etat === 'OPEN' && participe(g).length < g.max && (p.organisateur || !g.prive), ...(g.etat === 'OPEN' && (p.organisateur || !g.prive) ? { lien: lienDe(g) } : {}),
      ...(p.organisateur ? { prive: !!g.prive, demandes: g.participants.filter(x => x.statut === 'demande').map(x => ({ id: x.id, alias: x.alias })) } : {}), clotureMin: R.clotureMin };
  }

  /* ── creation ── */
  /* own address, own time: the free times of the day once the orders are closed, paid and cooked */
  const heuresSeul = (g, s) => (V2.creneaux(g.boutique, 'retrait', s).find(j => j.date === g.date)?.libres || []).filter(h => instant(g.date, h) >= Date.parse(g.cloture) + 30 * 6e4);
  async function livraisonSeule(g, r, s) {
    if (!retraitG(g)) throw new Err(409, 'Ce groupe a une seule adresse de livraison.'); if (!heuresSeul(g, s).includes(r.heure)) throw new Err(409, 'Cette heure de livraison n’est plus disponible.');
    const d = await V2.devisAuto(g.boutique, texte(r.adresse, 200, 'Adresse de livraison'), 0, s); if (!d.ok) throw new Err(409, d.message);
    return { adresse: d.adresse, rue: d.rue, code: d.code, ville: d.ville, km: d.km, acces: texte(r.acces, 160, 'Accès', false), heure: r.heure, frais: d.cout, livreur: d.livreur };
  }
  const horaires = (b, s, type) => { const R = regleDe(s, b, type), t = maintenant(); return V2.creneaux(b, 'retrait', s).map(j => ({ date: j.date, heures: j.libres.map(h => enMin(h) + R.trajet).filter(m => m < 1440).map(enH).filter(h => instant(j.date, h) - R.clotureMin * 6e4 > t + 10 * 6e4) })).filter(j => j.heures.length); };
  async function creer(b, s, req, ip) {
    const bt = b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
    const test = b.essai === true; if (test && !C.admin(req, s)) throw new Err(403, 'Connectez-vous à l’administration pour un groupe d’essai.'); if (!test && !s.vente) throw new Err(403, 'La vente en ligne n’est pas encore ouverte.');
    const type = b.type === undefined ? 'GROUP_DELIVERY' : b.type; if (!TYPES.includes(type)) throw new Err(400, 'Offre inconnue.'); const pick = type === 'GROUP_PICKUP';
    const R = regleDe(s, bt, type), T = tarifDe(s, bt); if (!R.actif || (!pick && (!T.actif || !V2.coursiersOuverts(s, bt).length))) throw new Err(409, `La ${pick ? 'commande' : 'livraison'} groupée n’est pas ouverte à ${BOUTIQUES[bt].nom}.`);
    const nom = texte(b.nom, 60, 'Nom du groupe'), alias = texte(b.prenom, 40, 'Votre prénom'), tel = texte(b.tel, 25, 'Téléphone'), entreprise = texte(b.entreprise, 80, 'Entreprise', false), point = pick ? 'Retrait en boutique' : texte(b.point, 160, 'Lieu de remise'), adresse = pick ? '' : texte(b.adresse, 200, 'Adresse');
    if (/[<>]/.test(nom + alias + entreprise)) throw new Err(400, 'Caractères non acceptés.'); if (!/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.');
    const g0 = pick ? { label: BOUTIQUES[bt].adresse, rue: '', code: '', ville: '' } : await V2.localiser(adresse, bt); if (g0.inconnue) throw new Err(409, 'Adresse introuvable. Indiquez le numéro, la rue et la ville.'); if (g0.panne) throw new Err(503, 'Nous ne pouvons pas vérifier cette adresse pour le moment. Réessayez.');
    const km = pick ? 0 : V2.kmDe(bt, g0.point); if (!pick && !tarifer(T, bt, km, 0)) throw new Err(409, `Cette adresse est hors de notre zone de livraison (${String(km).replace('.', ',')} km).`);
    if (!horaires(bt, s, type).find(j => j.date === b.date)?.heures.includes(b.heure)) throw new Err(409, 'Cette heure n’est plus disponible. Choisissez-en une autre.');
    if (tous().filter(g => g.boutique === bt && g.date === b.date && g.heure === b.heure && !FINIS.includes(g.etat) && !!g.test === test).length >= R.simultanes) throw new Err(409, 'Trop de groupes à cette heure. Choisissez une autre heure.');
    const secret = alea(32), hote = 'https://' + (req.headers.host || ''), site = SECURE && origineOk(hote) ? hote : BASE;
    const g = { id: alea(12), pub: alea(10), version: 1, type, offre: (({ version, remise, bps, seuil, min }) => ({ version, remise, bps, seuil, min }))(offreDe(s, bt, type)), ...(pick ? { retrait: String(crypto.randomInt(1000, 10000)) } : {}), ...(R.avance !== false ? { avance: true } : {}), code: await numero('GO'), test, boutique: bt, nom, entreprise, organisateur: alias, tel, adresse: g0.label, rue: g0.rue, cp: g0.code, ville: g0.ville, km, point, date: b.date, heure: b.heure, depart: enH(enMin(b.heure) - R.trajet), cloture: new Date(instant(b.date, b.heure) - R.clotureMin * 6e4).toISOString(), max: R.max, port: R.port, prive: b.prive === true, site, etat: 'OPEN', etats: {}, creeLe: iso(), participants: [{ id: 'p01', h: hash(secret), alias, organisateur: true, statut: 'choix', le: iso() }], journal: [] };
    /* « Qui paie ? » and « Heure limite pour choisir » can be set in the creation sheet itself (owner, 27 Dec 2026), with the same checks as afterwards */
    if (b.paie !== undefined) { if (!PAIES.includes(b.paie)) throw new Err(400, 'Choisissez qui paie.'); if (b.paie === 'organisateur') { g.paie = 'organisateur'; if (g.avance) g.avanceAvant = true; delete g.avance; } }
    if (b.limite != null) changerCloture(g, typeof b.limite === 'object' ? b.limite : {}, s);
    noter(g, 'Groupe créé'); garder(g); return { g, secret };
  }

  /* ── joining: same rules from the link and after the organiser's yes ── */
  function entrer(g, alias, secret, statut) {
    if (g.etat !== 'OPEN' || maintenant() >= Date.parse(g.cloture)) throw new Err(409, 'Les commandes sont closes pour ce déjeuner.');
    if (statut !== 'demande' && participe(g).length >= g.max) throw new Err(409, 'Ce groupe est complet.');
    const p = { id: 'p' + String(g.participants.length + 1).padStart(2, '0'), h: hash(secret), alias, statut, le: iso() }; g.participants.push(p); return p;
  }

  /* ── my basket goes in the group: a place is held, nothing is charged ── */
  function valider(g, p, b, s, req, liv = null) {
    if (g.etat !== 'OPEN' || maintenant() >= Date.parse(g.cloture)) throw new Err(409, 'Les commandes sont closes pour ce déjeuner. Votre panier est gardé.');
    if (b.cgv !== true) throw new Err(400, 'Acceptez les conditions de vente.');
    if (b.boutique !== g.boutique) throw new Err(409, `Ce groupe commande chez MamaBoon ${BOUTIQUES[g.boutique].nom}. Votre panier est gardé.`);
    if (liv && parOrg(g)) throw new Err(409, 'L’organisateur paie pour tout le monde : les repas partent ensemble.');
    /* a team menu is welcome (owner, 24 Dec 2026): one person pays for it, one share */ const lignes = validerPanier(b, s, true), promo = promoDe(lignes); exigerMajeur(lignes, b, Err);
    V2.prendre(g.boutique, lignes, s, true, quandDe(g, liv, { strict: true, ferme: parisDe(Date.parse(g.cloture) + (g.avance || !V2.enLigne(s, g.boutique, !!g.test).length ? 0 : groupeDe(s, g.boutique).paiementMin * 6e4)), sauf: { commande: p.commande, cle: g.id + p.id } })); const brut = lignes.reduce((t, l) => t + l.cents * l.q, 0), client = C.clientDe(req), remise = brut > promo ? C.BONUS.remise(client, brut - promo, true) : null, prix = brut - (remise?.cents || 0);
    if (b.total !== prix) throw new Err(409, 'Un prix a changé. Vérifiez votre panier.'); if (prix < 50 || prix > 100000) throw new Err(400, 'Montant de commande non accepté.');
    const nom = texte(b.nom, 80, 'Nom'), email = texte(b.email, 120, 'E-mail').toLowerCase(), tel = texte(b.tel, 25, 'Téléphone'); if (!EMAIL.test(email)) throw new Err(400, 'E-mail invalide.'); if (!/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.');
    if (g.avance && p.statut === 'paye') throw new Err(409, 'Votre repas est déjà payé. Pour le changer, appelez la boutique.');
    const fixe = g.avance ? prixFixe(g, p, prix, email, s, { liv, promo }) : null; if (fixe && b.aPayer !== fixe.total) throw new Err(409, `Le prix dans ce groupe est maintenant de ${euros(fixe.total)}. Vérifiez-le, puis validez.`);
    p.panier = { items: b.items && typeof b.items === 'object' ? Object.fromEntries(Object.entries(b.items).filter(([, q]) => q > 0).map(([k, q]) => [String(k).slice(0, 60), +q])) : Object.fromEntries(lignes.map(l => [l.id, l.q])), lignes, net: prix, ...(promo ? { promo } : {}), ...(liv ? { liv } : {}), ...(remise ? { remise } : {}), ...(client ? { compte: client.id } : {}), nom, email, tel, note: texte(b.note, 300, 'Message', false), etiquettes: etiquettesDe(b.details, lignes, texte), langue: b.langue === 'en' ? 'en' : 'fr' }; p.statut = 'valide'; delete p.existante; delete p.raison;
    if (fixe) { lacher(p, 'repas changé avant paiement'); p.fixe = fixe; p.statut = 'attend'; }
  }

  /* the unpaid order of someone who changes their mind: cancelled, portions given back */
  function lacher(p, raison) { if (p.commande) { const o = lireCmd(p.commande); if (!o.payeLe && o.statut !== 'annulee') { o.statut = 'annulee'; journal(o, 'Groupe : ' + raison); ecrireCmd(o); } } rendrePris(p.boutique, p); delete p.commande; delete p.fixe; }
  /* portions held for a person; when the organiser pays for everyone, theirs holds the whole group's */
  const rendrePris = (b, p) => { if (!p.pris) return; for (const x of [].concat(p.pris)) V2.rendre(b, x); delete p.pris; };
  /* one ordinary order, hidden from the kitchen until the group closes; paid online, or marked paid by the shop */
  function commandeAvance(g, p, s) {
    p.pris = V2.prendre(g.boutique, p.panier.lignes, reglages(), false, quandDe(g, p.panier.liv)); p.boutique = g.boutique; const B = p.panier, F = p.fixe, carte = V2.enLigne(s, g.boutique, !!g.test).length > 0, pick = retraitG(g), seul = pick && B.liv, dom = !pick || !!seul;
    const o = { ...(B.compte ? { compte: B.compte } : {}), id: `MB-${parisDe(maintenant()).date.replace(/-/g, '').slice(2)}-${code6()}`, v2: true, cle: `groupe-${g.id}-${p.id}-${alea(6)}`, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: new Date().toISOString(), statut: carte ? 'attente' : 'a_payer', methode: carte ? '' : 'boutique', ...(carte ? {} : p.regle || {}), test: !!g.test, langue: B.langue, source: 'groupe', ...(g.site !== BASE ? { site: g.site } : {}), boutique: g.boutique, date: g.date, heure: seul ? seul.heure : g.depart, mode: dom ? 'livraison' : 'retrait',
      client: { nom: B.nom, email: B.email, tel: B.tel, ...(g.entreprise ? { societe: g.entreprise } : {}), ...(dom ? { adresse: seul ? seul.adresse : g.adresse } : {}) }, note: B.note, lignes: B.lignes, frais: F.part, ...(B.remise ? { remise: B.remise } : {}), ...(F.remise ? { remiseGroupe: { bps: F.bps, cents: F.remise, code: g.code } } : {}), total: F.total, ...(B.etiquettes.length ? { etiquettes: B.etiquettes } : {}),
      ...(dom ? { livraison: seul ? { zone: 'Groupe ' + g.code, km: seul.km, rue: seul.rue, code: seul.code, ville: seul.ville, acces: seul.acces, cout: seul.frais, aide: 0 } : { zone: 'Groupe ' + g.code, km: g.km, rue: g.rue, code: g.cp, ville: g.ville, acces: `${g.point} · livraison ${g.heure} · contact ${g.organisateur}, ${g.tel}`, cout: 0, aide: 0 }, coursier: { livreur: F.livreur, confirme: true, prixFixe: true } } : {}), suivi: { cuisine: 'recue', ...(dom ? { livraison: 'a_prevoir', livreur: F.livreur, lien: '' } : {}) }, groupe: { type: g.type || 'GROUP_DELIVERY', ...(seul ? { seul: true } : {}), id: g.id, code: g.code, ord: p.ord, rang: 1, sur: 1, attente: true, confirme: false }, journal: [] };
    journal(o, `Commande ${p.ord} du groupe ${g.code}, à payer pour entrer dans le groupe : ${euros(o.total)}${dom ? `, dont livraison ${euros(F.part)}` : ', retrait avec le groupe'}`); p.commande = o.id; ecrireCmd(o);
  }
  /** Paid since last time? The meal enters the group. Returns true when a payment provider does not answer. */
  async function encaisses(g, force = false) {
    let doute = false;
    for (const p of g.participants) if (p.commande && ['attend', 'paye'].includes(p.statut) && !p.existante) {
      let o = lireCmd(p.commande); if (!o.payeLe && o.paiement?.ref) try { o = await verifier(o.id, force); } catch { doute = true; }
      if (o.statut === 'annulee') ecarter(p, o, 'commande annulée par la boutique'); else if (p.statut === 'attend' && o.payeLe) { p.statut = 'paye'; noter(g, `${p.ord} payée, repas dans le groupe`); }
    }
    return doute;
  }
  /** Closing a group where everybody has already paid: the full order goes to the kitchen at once. */
  async function cloturerAvance(g, s, par) {
    if (await encaisses(g, true) && maintenant() < Date.parse(g.cloture) + 5 * 6e4) { if (par === 'heure de clôture') return; throw new Err(409, 'Un paiement est en cours de vérification. Réessayez dans une minute.'); }
    passer(g, 'LOCKED', par); for (const p of g.participants) { if (p.statut === 'demande') p.statut = 'refuse'; if (p.statut === 'attend') ecarter(p, lireCmd(p.commande), 'repas non payé avant la fermeture'); }
    for (const p of valides(g)) if (p.existante) { const o = lireCmd(p.existante), r = refusRegrouper(o, g); if (r) { p.statut = 'exclu'; p.raison = 'Votre commande ne peut plus rejoindre le groupe : ' + r + '. Elle continue seule.'; delete p.panier; } else { poserPart(o, p.fixe.part); p.commande = o.id; journal(o, `Ajoutée au groupe ${g.code}`); ecrireCmd(o); } }
    const v = valides(g); if (!v.length) { passer(g, 'EXPIRED', 'aucun repas payé'); return; }
    /* threshold reached: the whole group has the discount (owner, 24 Dec 2026). Whoever paid before it was reached is owed theirs; the shop pays it back, nothing is refunded by itself */
    const D = remiseDe(g), du = {}; if (D.bps) for (const p of v) if (!p.existante) { const x = Math.round(stdDe(p) * D.bps / 10000) - (p.fixe.remise || 0); if (x > 0) { du[p.id] = x; p.fixe = { ...p.fixe, remise: p.fixe.remise + x }; } }
    const pick = retraitG(g), E = estimer(g, s), recu = pick ? 0 : v.reduce((t, p) => t + p.fixe.part, 0), cout = E.cout ?? 0; g.arranger = false; g.bilan = { total: E.total, n: v.length, remise: E.remise, base: E.base, membres: E.membres, frais: recu, cout }; g.remises = E.remises; g.parts = E.parts; g.solos = Object.fromEntries(v.map(p => [p.id, seulPrix(tarifDe(s, g.boutique), g.boutique, g.km, p.panier)]));
    if (!pick) g.devis = { livreur: E.livreur || v[0].fixe.livreur || 'uber', cout, le: iso(), source: 'tarif de référence' };
    v.forEach((p, i) => { const o = lireCmd(p.commande); if (!pick) o.livraison = { ...o.livraison, cout: i ? 0 : cout, aide: i ? 0 : Math.max(0, cout - recu) }; o.groupe = { type: g.type || 'GROUP_DELIVERY', ...(pick && p.panier.liv ? { seul: true } : {}), id: g.id, code: g.code, ord: p.ord, rang: i + 1, sur: v.length, attente: false, confirme: false }; if (du[p.id]) { o.remboursement = { cents: du[p.id], motif: 'Remise de groupe', le: iso(), fait: false }; journal(o, `Remise de groupe : ${euros(du[p.id])} À REMBOURSER au client`); } ecrireCmd(o); });
    passer(g, 'PAYMENT_PENDING', 'tout est payé'); conclure(g, s, `${v.length} repas payés, commande complète envoyée en cuisine`);
  }

  /* ── an order already placed alone joins the group: same shop, place and time, courier not booked, nothing charged again ── */
  const refusRegrouper = (o, r) => o.groupe ? 'déjà dans un groupe' : o.mode !== 'livraison' || !o.coursier?.prixFixe ? 'ce n’est pas une livraison à prix fixé' : ['annulee', 'retiree', 'attente'].includes(o.statut) ? 'terminée, annulée ou non payée' : o.suivi?.livraison !== 'a_prevoir' ? 'coursier déjà réservé' : o.boutique !== r.boutique ? 'autre boutique' : o.date !== r.date ? 'autre jour' : o.heure !== r.depart ? 'autre heure' : net(o.client.adresse) !== net(r.adresse) ? 'autre adresse' : !!o.test !== !!r.test ? 'commande d’essai' : '';
  /* new delivery share on an existing order: never higher than what was accepted; a paid order gets the difference back by hand */
  function poserPart(o, cents) {
    const neuf = Math.min(o.frais, cents), ecart = o.frais - neuf; if (!ecart) return;
    if (o.payeLe) { o.remboursement = { cents: ecart, motif: 'Livraison partagée', le: iso(), fait: false }; journal(o, `Livraison partagée : ${euros(ecart)} À REMBOURSER au client`); }
    else { o.frais = neuf; o.total = totalDe(o); journal(o, `Livraison partagée : ${euros(neuf)} au lieu de ${euros(neuf + ecart)}`); }
  }

  /* ── closing: freeze, take the portions, price the delivery once, one ordinary order each ── */
  const code6 = () => [...crypto.randomBytes(6)].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
  async function cloturer(g, s, par = 'heure de clôture') {
    if (parOrg(g)) return cloturerOrg(g, s, par);
    if (g.avance) return cloturerAvance(g, s, par);
    passer(g, 'LOCKED', par);
    for (const p of g.participants) if (p.statut === 'demande') p.statut = 'refuse';
    for (const p of valides(g)) if (p.existante) { const o = lireCmd(p.existante), r = refusRegrouper(o, g); if (r) { p.statut = 'exclu'; p.raison = 'Votre commande ne peut plus rejoindre le groupe : ' + r + '. Elle continue seule.'; delete p.panier; } }
      else try { p.pris = V2.prendre(g.boutique, p.panier.lignes, reglages(), false, quandDe(g, p.panier.liv, { honore: true, sauf: { cle: g.id + p.id } })); } catch (e) { if (!(e instanceof Err)) throw e; p.statut = 'exclu'; p.raison = e.message; }
    const v = valides(g); if (!v.length) { passer(g, 'EXPIRED', 'aucun panier validé'); return; }
    const E = estimer(g, s); g.bilan = { total: E.total, n: E.n, remise: E.remise, base: E.base, membres: E.membres, frais: E.frais, cout: E.cout }; g.remises = E.remises || {}; g.parts = E.parts || {}; g.solos = Object.fromEntries(v.map(p => [p.id, seulPrix(tarifDe(s, g.boutique), g.boutique, g.km, p.panier)]));
    if (E.frais === null) { g.raison = 'Aucun coursier disponible pour cette adresse.'; passer(g, 'REVIEW', g.raison); return; }
    if (!retraitG(g)) g.devis = { livreur: E.livreur, cout: E.cout, le: iso(), source: 'tarif de référence' };
    const pick = retraitG(g), cartes = V2.enLigne(s, g.boutique, !!g.test); g.arranger = !cartes.length;
    v.forEach((p, i) => {
      const seul = pick && p.panier.liv, rem = E.remises?.[p.id] || 0, dom = !pick || !!seul, part = E.parts[p.id], G = { type: g.type || 'GROUP_DELIVERY', ...(seul ? { seul: true } : {}), id: g.id, code: g.code, ord: p.ord, rang: i + 1, sur: v.length, attente: !g.arranger, confirme: false };
      if (p.existante) { const o = lireCmd(p.existante); g.parts[p.id] = Math.min(o.frais, part); poserPart(o, part); o.groupe = { ...G, attente: false }; p.commande = o.id; journal(o, `Ajoutée au groupe ${g.code}`); ecrireCmd(o); return; }
      const B = p.panier, o = { ...(B.compte ? { compte: B.compte } : {}), id: `MB-${parisDe(maintenant()).date.replace(/-/g, '').slice(2)}-${code6()}`, v2: true, cle: 'groupe-' + g.id + '-' + p.id, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: new Date().toISOString(), statut: g.arranger ? 'a_payer' : 'attente', methode: g.arranger ? 'boutique' : '', test: !!g.test, langue: B.langue, source: 'groupe', ...(g.site !== BASE ? { site: g.site } : {}), boutique: g.boutique, date: g.date, heure: seul ? seul.heure : g.depart, mode: dom ? 'livraison' : 'retrait',
        client: { nom: B.nom, email: B.email, tel: B.tel, ...(g.entreprise ? { societe: g.entreprise } : {}), ...(dom ? { adresse: seul ? seul.adresse : g.adresse } : {}) }, note: B.note, lignes: B.lignes, frais: part, ...(B.remise ? { remise: B.remise } : {}), ...(rem ? { remiseGroupe: { bps: g.offre.bps, cents: rem, code: g.code } } : {}), total: B.net - rem + part, ...(B.etiquettes.length ? { etiquettes: B.etiquettes } : {}), ...(dom ? { livraison: seul ? { zone: 'Groupe ' + g.code, km: seul.km, rue: seul.rue, code: seul.code, ville: seul.ville, acces: seul.acces, cout: seul.frais, aide: 0 } : { zone: 'Groupe ' + g.code, km: g.km, rue: g.rue, code: g.cp, ville: g.ville, acces: `${g.point} · livraison ${g.heure} · contact ${g.organisateur}, ${g.tel}`, cout: i ? 0 : E.cout, aide: i ? 0 : E.cout - E.frais } } : {}),
        suivi: { cuisine: 'recue', ...(dom ? { livraison: 'a_prevoir', livreur: seul ? seul.livreur : E.livreur, lien: '' } : {}) }, ...(dom ? { coursier: { livreur: seul ? seul.livreur : E.livreur, confirme: !g.arranger, prixFixe: true } } : {}), groupe: G, journal: [] };
      journal(o, `Commande ${p.ord} du groupe ${g.code}${rem ? `, remise de groupe ${euros(rem)}` : ''}${dom ? `, ${seul ? 'livraison à sa propre adresse' : 'part de livraison'} ${euros(part)}` : ', retrait avec le groupe'}`); p.commande = o.id; p.part = part; ecrireCmd(o);
    });
    if (!g.arranger) g.limite = new Date(maintenant() + groupeDe(s, g.boutique).paiementMin * 6e4).toISOString();
    passer(g, 'PAYMENT_PENDING', g.arranger ? 'paiements à organiser par la boutique' : 'paiement ouvert à chacun');
  }
  /** The organiser pays for everyone: every basket in ONE ordinary order in the organiser's name, so the kitchen, the stock and the revenue see it once
      and the payment page is the usual one. Each person's dishes are labelled with their first name for the bags. */
  function cloturerOrg(g, s, par) {
    passer(g, 'LOCKED', par);
    for (const p of g.participants) if (p.statut === 'demande') p.statut = 'refuse';
    for (const p of valides(g)) try { p.pris = V2.prendre(g.boutique, p.panier.lignes, reglages(), false, quandDe(g, null, { honore: true, sauf: { cle: g.id + p.id } })); } catch (e) { if (!(e instanceof Err)) throw e; p.statut = 'exclu'; p.raison = e.message; }
    const v = valides(g), chef = g.participants.find(p => p.organisateur); if (!v.length) { passer(g, 'EXPIRED', 'aucun panier validé'); return; }
    if (!v.includes(chef)) { for (const p of v) rendrePris(g.boutique, p); g.raison = 'L’organisateur paie pour tout le monde, mais son repas n’est pas dans le groupe.'; passer(g, 'CANCELLED', g.raison); return; }
    const E = estimer(g, s); g.bilan = { total: E.total, n: E.n, remise: E.remise, base: E.base, membres: E.membres, frais: E.frais, cout: E.cout }; g.remises = E.remises || {}; g.parts = E.parts || {}; g.solos = Object.fromEntries(v.map(p => [p.id, seulPrix(tarifDe(s, g.boutique), g.boutique, g.km, p.panier)]));
    if (E.frais === null) { g.raison = 'Aucun coursier disponible pour cette adresse.'; passer(g, 'REVIEW', g.raison); return; }
    const pick = retraitG(g), B = chef.panier, cartes = V2.enLigne(s, g.boutique, !!g.test); g.arranger = !cartes.length; if (!pick) g.devis = { livreur: E.livreur, cout: E.cout, le: iso(), source: 'tarif de référence' };
    const rem = v.reduce((t, p) => t + (E.remises?.[p.id] || 0), 0), frais = v.reduce((t, p) => t + (E.parts?.[p.id] || 0), 0), net = v.reduce((t, p) => t + p.panier.net, 0), lignes = v.flatMap(p => p.panier.lignes), bonus = v.reduce((t, p) => t + (p.panier.remise?.cents || 0), 0), brut = lignes.reduce((t, l) => t + l.cents * l.q, 0);
    const etiq = v.flatMap(p => p.panier.etiquettes?.length ? p.panier.etiquettes.map(e => `${p.alias} · ${e}`) : p.panier.lignes.flatMap(l => Array.from({ length: Math.min(l.q, 20) }, () => `${p.alias} : ${l.nom}`))).slice(0, 120), note = v.filter(p => p.panier.note).map(p => `${p.alias} : ${p.panier.note}`).join(' / ').slice(0, 1200);
    const o = { ...(B.compte ? { compte: B.compte } : {}), id: `MB-${parisDe(maintenant()).date.replace(/-/g, '').slice(2)}-${code6()}`, v2: true, cle: 'groupe-' + g.id + '-organisateur', jeton: crypto.randomBytes(18).toString('base64url'), creeLe: new Date().toISOString(), statut: g.arranger ? 'a_payer' : 'attente', methode: g.arranger ? 'boutique' : '', test: !!g.test, langue: B.langue, source: 'groupe', ...(g.site !== BASE ? { site: g.site } : {}), boutique: g.boutique, date: g.date, heure: g.depart, mode: pick ? 'retrait' : 'livraison',
      client: { nom: B.nom, email: B.email, tel: B.tel, ...(g.entreprise ? { societe: g.entreprise } : {}), ...(pick ? {} : { adresse: g.adresse }) }, note, lignes, frais, ...(bonus ? { remise: { pct: Math.round(bonus / (brut - promoDe(lignes)) * 1000) / 10, cents: bonus } } : {}), ...(rem ? { remiseGroupe: { bps: g.offre.bps, cents: rem, code: g.code } } : {}), total: net - rem + frais, ...(etiq.length ? { etiquettes: etiq } : {}),
      ...(pick ? {} : { livraison: { zone: 'Groupe ' + g.code, km: g.km, rue: g.rue, code: g.cp, ville: g.ville, acces: `${g.point} · livraison ${g.heure} · contact ${g.organisateur}, ${g.tel}`, cout: E.cout, aide: E.cout - E.frais }, coursier: { livreur: E.livreur, confirme: !g.arranger, prixFixe: true } }), suivi: { cuisine: 'recue', ...(pick ? {} : { livraison: 'a_prevoir', livreur: E.livreur, lien: '' }) },
      groupe: { type: g.type || 'GROUP_DELIVERY', id: g.id, code: g.code, ord: chef.ord, rang: 1, sur: 1, attente: !g.arranger, confirme: false, organisateurPaie: true, repas: v.length }, journal: [] };
    journal(o, `Groupe ${g.code} : l’organisateur paie les ${v.length} repas en une fois (${v.map(p => p.ord).join(', ')})${rem ? `, remise de groupe ${euros(rem)}` : ''}${pick ? ', retrait avec le groupe' : `, livraison ${euros(frais)}`}`); ecrireCmd(o);
    chef.commande = o.id; chef.part = frais; chef.pris = v.map(p => p.pris).filter(Boolean); for (const p of v) if (p !== chef) delete p.pris;
    if (!g.arranger) g.limite = new Date(maintenant() + groupeDe(s, g.boutique).paiementMin * 6e4).toISOString();
    passer(g, 'PAYMENT_PENDING', g.arranger ? 'paiement de l’organisateur à organiser par la boutique' : 'paiement ouvert à l’organisateur');
  }
  const commandesDe = g => g.participants.filter(p => p.commande && ['valide', 'paye'].includes(p.statut)).map(p => { const o = lireCmd(p.commande); return [p, o]; });
  /* what leaves together: bags of the people who did not choose their own address */
  const ensemble = g => commandesDe(g).filter(([, o]) => !o.groupe?.seul);
  function ecarter(p, o, raison) { p.statut = 'exclu'; p.raison = raison; rendrePris(o.boutique, p); if (!['annulee', 'retiree'].includes(o.statut) && !p.existante) { o.statut = 'annulee'; journal(o, 'Groupe : ' + raison); ecrireCmd(o); } else if (p.existante && o.groupe) { delete o.groupe; journal(o, 'Sortie du groupe : ' + raison); ecrireCmd(o); } }

  /** Everyone has paid, or the time is over: confirm once, or ask a person. Shares never go up without a new yes. */
  function conclure(g, s, force = '') {
    const l = commandesDe(g); if (!l.length) { g.raison = 'Aucun paiement reçu.'; passer(g, 'CANCELLED', g.raison); return; }
    const total = l.reduce((t, [, o]) => t + o.total - o.frais, 0), recu = l.reduce((t, [, o]) => t + o.frais, 0), T = tarifDe(s, g.boutique), pick = retraitG(g), cout = pick ? 0 : g.devis.cout;
    g.bilan = { ...g.bilan, total: total + l.reduce((t, [, o]) => t + (o.remiseGroupe?.cents || 0), 0), remise: l.reduce((t, [, o]) => t + (o.remiseGroupe?.cents || 0) + (o.remboursement?.motif === 'Remise de groupe' ? o.remboursement.cents : 0), 0), n: l.length, recu, voulu: g.port === 'bareme' ? fraisClient(T, cout, total) : cout };
    if (!pick && !force && cout - recu > T.plafond) { g.raison = `La livraison coûte ${euros(cout)} et le groupe paie ${euros(recu)} : la boutique doit décider.`; if (g.etat !== 'REVIEW') passer(g, 'REVIEW', g.raison); return; }
    delete g.raison; delete g.limite; passer(g, 'CONFIRMED', force || `${l.length} commande${l.length > 1 ? 's' : ''}, ${euros(total)}`);
    const n = l.filter(([, o]) => !o.groupe?.seul).length; let i = 0; l.sort(([a], [b]) => a.id.localeCompare(b.id)).forEach(([p, o]) => { if (!g.arranger) p.statut = 'paye'; o.groupe = { ...o.groupe, nom: g.nom, organisateur: g.organisateur, ...(o.groupe?.seul ? { rang: 1, sur: 1 } : { rang: ++i, sur: n }), attente: false, confirme: true }; ecrireCmd(o); });
  }
  async function regler(g, s) {
    const l = commandesDe(g);
    for (const [p, o] of l) if (o.statut === 'annulee') ecarter(p, o, 'commande annulée');
    if (g.arranger) { const r = commandesDe(g); /* pickup together: straight to the kitchen, paid before the bags are handed over */ if (!r.length || retraitG(g) || r.every(([, o]) => o.coursier?.confirme || o.payeLe)) conclure(g, s); return; }
    const reste = () => commandesDe(g).filter(([, o]) => !o.payeLe); if (!reste().length) return conclure(g, s);
    if (maintenant() < Date.parse(g.limite)) return;
    /* time is over: ask the payment provider before leaving anyone out; no answer = wait, then a person decides */
    let doute = false; for (const [, o] of reste()) if (o.paiement?.ref) try { await verifier(o.id, true); } catch { doute = true; }
    if (doute) { if (maintenant() > Date.parse(g.limite) + 5 * 6e4) { g.raison = 'Le prestataire de paiement ne répond pas : vérifiez les paiements.'; passer(g, 'REVIEW', g.raison); } return; }
    for (const [p, o] of reste()) ecarter(p, o, 'part non payée à temps'); conclure(g, s);
  }
  /* kitchen steps come from the orders themselves */
  function suivre(g) {
    if (!['CONFIRMED', 'PREPARING', 'READY'].includes(g.etat)) return false; const l = ensemble(g); if (!l.length) { const c = commandesDe(g); if (retraitG(g) && c.length && c.every(([, o]) => ['retiree', 'annulee'].includes(o.statut))) { passer(g, 'DELIVERED', 'toutes les livraisons sont faites'); return true; } return false; } const vifs = l.filter(([, o]) => o.statut !== 'annulee'), avant = g.etat; if (!vifs.length) { g.raison = 'Toutes les commandes sont annulées.'; passer(g, 'CANCELLED', g.raison); return true; }
    const pretes = vifs.every(([, o]) => ['prete', 'remise'].includes(o.suivi?.cuisine)), debut = vifs.some(([, o]) => ['acceptee', 'preparation', 'prete', 'remise'].includes(o.suivi?.cuisine));
    if (pretes) passer(g, 'READY'); else if (debut && g.etat !== 'PREPARING') passer(g, 'PREPARING'); return g.etat !== avant;
  }
  /** Brings one group up to date; safe to call as often as needed. */
  const faut = g => (g.etat === 'OPEN' && (maintenant() >= Date.parse(g.cloture) || (g.avance && g.participants.some(p => p.statut === 'attend' || (p.statut === 'paye' && p.commande))))) || g.etat === 'PAYMENT_PENDING' || ['CONFIRMED', 'PREPARING', 'READY'].includes(g.etat);
  const avancer = id => { const g0 = lire(id); if (!g0 || !faut(g0)) return Promise.resolve(g0); return verrou(id, async () => { const g = lire(id), avant = JSON.stringify(g), s = reglages(); if (g.etat === 'OPEN' && g.avance) await encaisses(g); if (g.etat === 'OPEN' && maintenant() >= Date.parse(g.cloture)) await cloturer(g, s); if (g.etat === 'PAYMENT_PENDING') await regler(g, s); suivre(g); if (JSON.stringify(g) !== avant) garder(g); return g; }); };
  /* only the copy that serves visitors works; the other A/B copy receives no request and stays quiet */
  let vuLe = 0, dernier = 0, encours = false;
  async function tournee() { if (encours) return; encours = true; try { for (const g of tous()) if (faut(g)) await avancer(g.id).catch(e => console.error('groupe', g.code, e.message)); } finally { encours = false; } }
  const passage = () => { vuLe = Date.now(); if (Date.now() - dernier > 15000) { dernier = Date.now(); tournee(); } };
  setInterval(() => { if (Date.now() - vuLe < 36e5) tournee(); }, 15000).unref();

  /* ── bags: one opaque code per real bag, checked before the courier leaves ── */
  const sacsDe = g => ensemble(g).filter(([, o]) => o.statut !== 'annulee').flatMap(([p, o]) => Array.from({ length: (g.sacs || {})[p.id] || 1 }, (_, i) => ({ qr: 'MBS' + signer(`sac:${g.id}:${p.id}:${i + 1}`).replace(/[^A-Za-z0-9]/g, '').slice(0, 14).toUpperCase(), p: p.id, ord: p.ord, num: o.num || '', nom: p.alias || o.client.nom.split(' ')[0], rang: o.groupe?.rang, sur: o.groupe?.sur, sac: i + 1, sacs: (g.sacs || {})[p.id] || 1, plats: o.lignes.map(l => `${l.q} × ${l.nom}`) })));
  function vueStaff(g) {
    const l = g.participants.filter(p => p.commande).map(p => { try { return [p, lireCmd(p.commande)]; } catch { return null; } }).filter(Boolean), recap = {}; for (const [p, o] of l) if (['valide', 'paye'].includes(p.statut) && o.statut !== 'annulee') for (const x of o.lignes) recap[x.nom] = (recap[x.nom] || 0) + x.q;
    const E = g.etat === 'OPEN' ? estimer(g) : g.bilan || {}, exc = [...(g.etat === 'REVIEW' ? [g.raison] : []), ...l.filter(([, o]) => o.statut === 'annulee' && o.payeLe && !o.rembourseLe).map(([p, o]) => `${p.ord} payée après annulation : rembourser ${euros(o.total)}`), ...l.filter(([, o]) => o.remboursement && !o.remboursement.fait).map(([p, o]) => `${p.ord} : rembourser ${euros(o.remboursement.cents)} ${o.remboursement.motif === 'Remise de groupe' ? 'de remise de groupe' : 'de livraison'}`)];
    return { id: g.id, type: g.type || 'GROUP_DELIVERY', avance: !!g.avance, remise: E.remise || 0, bps: g.offre?.bps ?? 0, base: E.base ?? 0, seuil: g.offre?.remise ? g.offre.seuil : null, code: g.code, nom: g.nom, entreprise: g.entreprise || '', test: !!g.test, etat: g.etat, boutique: g.boutique, date: g.date, heure: g.heure, depart: g.depart, cloture: g.cloture, limite: g.limite || null, adresse: g.adresse, point: g.point, contact: g.organisateur, tel: g.tel, n: participe(g).length, max: g.max, valides: valides(g).length, total: E.total || 0, frais: E.recu ?? E.frais ?? 0, devis: g.devis || null, reservation: g.reservation || null, arranger: !!g.arranger, exceptions: exc,
      commandes: l.map(([p, o]) => ({ id: o.id, ord: p.ord, num: o.num || '', nom: p.alias || o.client.nom, statut: p.statut, attend: p.statut === 'attend', cuisine: o.suivi?.cuisine || '', payee: !!o.payeLe, ...(o.payeLe ? {} : o.mixte ? { prevu: partsMixte(o) } : o.titreResto ? { prevu: [{ moyen: 'ticket', cents: o.total }] } : {}), confirme: !!o.payeLe || !o.coursier || !!o.coursier.confirme, seul: !!o.groupe?.seul, adresse: o.groupe?.seul ? o.client.adresse : '', heure: o.heure, remise: o.remiseGroupe?.cents || 0, rendre: o.remboursement && !o.remboursement.fait ? o.remboursement.cents : 0, annulee: o.statut === 'annulee', total: o.total, frais: o.frais, plats: o.lignes.map(x => `${x.q} × ${x.nom}`) })), recap: Object.entries(recap).map(([nom, q]) => ({ nom, q })).sort((a, b) => b.q - a.q), sacs: ['CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED'].includes(g.etat) ? sacsDe(g).map(x => ({ ...x, vu: !!(g.scans || {})[x.qr] })) : [] };
  }
  /** Staff preview / creation of a group from orders already placed. */
  function apercu(ids, bq) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 20 || new Set(ids).size !== ids.length) throw new Err(400, 'Choisissez les commandes.');
    const l = ids.map(lireCmd); if (bq && l.some(o => o.boutique !== bq)) throw new Err(404, 'Commande introuvable'); const a = l[0], r = { boutique: a.boutique, date: a.date, depart: a.heure, adresse: a.client.adresse, test: a.test }, refus = l.map(o => [o.id, refusRegrouper(o, r)]).filter(x => x[1]);
    const cles = [...new Set(l.map(o => o.client.email))], total = l.reduce((t, o) => t + o.total - o.frais, 0), t = tarifGroupe(tarifDe(reglages(), a.boutique), a.boutique, a.livraison?.km ?? 0, total, groupeDe(reglages(), a.boutique).port), q = t ? parts(t.frais, cles.length) : [], avant = l.reduce((x, o) => x + o.frais, 0);
    return { l, r, refus, cles, total, t, q, avant, ok: !refus.length && !!t && cles.length <= groupeDe(reglages(), a.boutique).max && l.length > 1 };
  }
  async function regrouper(b, moi, bq) {
    const x = apercu(b.ids, bq), pub = { refus: x.refus.map(([id, raison]) => ({ id, raison })), total: x.total, frais: x.t ? Math.min(x.t.frais, x.avant) : null, avant: x.avant, participants: x.cles.length, possible: x.ok }; if (b.essai === true) return pub;
    if (!x.ok) throw new Err(409, x.refus.length ? `Regroupement impossible : ${x.refus.map(([id, r]) => `${id}, ${r}`).join(' ; ')}.` : 'Choisissez au moins deux commandes compatibles.'); if (b.accord !== true) throw new Err(400, 'Confirmez que chaque client est d’accord.');
    const R = groupeDe(reglages(), x.r.boutique), id = alea(12), code = await numero('GO'), ords = []; for (const _ of x.l) ords.push(await numero('ORD'));
    return verrou('regroupement', async () => {
      const l = b.ids.map(lireCmd); if (l.some(o => refusRegrouper(o, x.r))) throw new Err(409, 'Une commande vient de changer. Recommencez.'); /* all or nothing */
      const g = { id, pub: alea(10), version: 1, type: 'GROUP_DELIVERY', code, test: !!x.r.test, boutique: x.r.boutique, nom: texte(b.nom, 60, 'Nom du groupe', false) || 'Commandes regroupées', entreprise: '', organisateur: l[0].client.nom, tel: l[0].client.tel, adresse: x.r.adresse, km: l[0].livraison?.km ?? 0, point: l[0].livraison?.acces || '', date: x.r.date, depart: x.r.depart, heure: enH(enMin(x.r.depart) + R.trajet), cloture: iso(), max: R.max, port: R.port, site: BASE, etat: 'LOCKED', etats: {}, creeLe: iso(), regroupe: true, arranger: true, participants: [], journal: [], devis: { livreur: x.t.livreur, cout: x.t.cout, le: iso(), source: 'tarif de référence' }, bilan: { total: x.total, n: l.length, frais: x.t.frais, cout: x.t.cout } };
      noter(g, `Commandes regroupées par ${moi.nom}, accord des clients confirmé`); const servi = new Set();
      l.forEach((o, i) => { const k = x.cles.indexOf(o.client.email), part = servi.has(k) ? 0 : x.q[k]; servi.add(k); poserPart(o, part); o.groupe = { id, code, ord: ords[i], rang: i + 1, sur: l.length, attente: false, confirme: false }; journal(o, `Regroupée dans ${code} par ${moi.nom}`); g.participants.push({ id: 'p' + String(i + 1).padStart(2, '0'), h: '', alias: o.client.nom.split(' ')[0], statut: 'valide', existante: o.id, commande: o.id, ord: ords[i], part, panier: { net: o.total - o.frais, items: {} } }); });
      garder(g); for (const o of l) ecrireCmd(o); passer(g, 'PAYMENT_PENDING', 'commandes existantes'); await regler(g, reglages()); garder(g); return { ...pub, id, code };
    });
  }
  async function agir(id, b, moi, bq) {
    const g0 = lire(id); if (!g0 || (bq && g0.boutique !== bq)) throw new Err(404, 'Groupe introuvable.');
    return changer(id, async g => { const s = reglages(), par = ` (${moi.nom})`;
      const pick = retraitG(g); if (pick && ['devis', 'depart', 'livre'].includes(b.action)) throw new Err(409, 'Commande groupée : les sacs sont remis au responsable, avec son code de retrait.');
      if (b.action === 'devis') { if (!['PAYMENT_PENDING', 'REVIEW', 'CONFIRMED', 'PREPARING', 'READY'].includes(g.etat)) throw new Err(409, 'Ce groupe n’attend plus de coursier.'); if (!Object.hasOwn(LIVREURS, b.livreur || '') || !permis(b.livreur, g.boutique)) throw new Err(400, 'Ce coursier ne livre pas pour cette boutique.'); if (!Number.isInteger(b.cout) || b.cout < 0 || b.cout > 20000) throw new Err(400, 'Prix du coursier : entre 0 et 200 €.');
        g.devis = { livreur: b.livreur, cout: b.cout, le: iso(), source: 'saisi par ' + moi.nom }; const ref = texte(b.reference, 60, 'Référence', false); if (ref) { g.reservation = { livreur: b.livreur, reference: ref, le: iso(), par: moi.nom }; for (const [, o] of commandesDe(g)) { o.suivi.livreur = b.livreur; o.suivi.livraison = 'reservee'; ecrireCmd(o); } } noter(g, `Coursier ${LIVREURS[b.livreur]}, ${euros(b.cout)}${ref ? ', référence ' + ref : ''}${par}`); }
      else if (b.action === 'confirmer') { if (!['PAYMENT_PENDING', 'REVIEW'].includes(g.etat)) throw new Err(409, 'Ce groupe est déjà confirmé ou terminé.'); if (!pick && !g.devis) throw new Err(400, 'Indiquez d’abord le coursier et son prix.'); for (const [p, o] of commandesDe(g)) if (!o.payeLe && !(g.arranger && o.coursier?.confirme)) ecarter(p, o, 'part non réglée, retirée par la boutique'); conclure(g, s, 'confirmé par ' + moi.nom); }
      else if (b.action === 'annuler') { if (FINIS.includes(g.etat) || g.etat === 'DISPATCHED') throw new Err(409, 'Ce groupe ne peut plus être annulé.'); annuler(g, 'annulé par la boutique'); noter(g, 'Annulé' + par); }
      else if (b.action === 'sacs') { const p = g.participants.find(x => x.ord === b.ord); if (!p || !Number.isInteger(b.n) || b.n < 1 || b.n > 6) throw new Err(400, 'Entre 1 et 6 sacs.'); if (!['CONFIRMED', 'PREPARING', 'READY'].includes(g.etat)) throw new Err(409, 'Trop tard pour changer les sacs.'); (g.sacs ||= {})[p.id] = b.n; }
      else if (b.action === 'scan') { if (!['CONFIRMED', 'PREPARING', 'READY'].includes(g.etat)) throw new Err(409, 'Ce groupe n’est pas prêt à partir.'); const qr = String(b.qr || '').trim().toUpperCase().slice(0, 40), L = sacsDe(g), x = L.find(y => y.qr === qr); if (!x) throw new Err(409, 'Ce sac n’est pas dans ce groupe. Ne le donnez pas.'); const deja = !!(g.scans ||= {})[qr]; if (!deja) g.scans[qr] = { le: iso(), par: moi.nom }; const vus = L.filter(y => g.scans[y.qr]).length; return { ...vueStaff(g), scan: { ord: x.ord, nom: x.nom, deja, vus, sur: L.length } }; }
      else if (b.action === 'depart' || b.action === 'retrait') { if (b.action === 'retrait' && !pick) throw new Err(409, 'Ce groupe est livré, pas retiré.'); suivre(g); if (g.etat !== 'READY') throw new Err(409, 'La cuisine n’a pas terminé toutes les commandes.'); const L = sacsDe(g), m = L.filter(y => !(g.scans || {})[y.qr]); if (m.length) throw new Err(409, `Il manque ${m.length} sac${m.length > 1 ? 's' : ''} : ${m.map(y => y.ord).join(', ')}.`); const du = ensemble(g).filter(([, o]) => o.statut !== 'annulee' && !o.payeLe && o.methode !== 'facture'); if (du.length) throw new Err(409, `À encaisser avant le départ : ${du.map(([p]) => p.ord).join(', ')}.`);
        if (pick) { if (String(b.code || '').trim() !== g.retrait) throw new Err(409, 'Code de retrait incorrect. Le responsable du groupe le voit dans « Mon groupe ».'); livrer(g, moi.nom + ', code de retrait vérifié'); return vueStaff(g); }
        passer(g, 'DISPATCHED', L.length + ' sacs remis au coursier' + par); for (const [, o] of commandesDe(g)) if (o.statut !== 'annulee') { o.suivi.livraison = 'en_route'; journal(o, 'Livraison : en_route, groupe ' + g.code); ecrireCmd(o); } }
      else if (b.action === 'livre') livrer(g, moi.nom);
      else if (b.action === 'rembourse') { const p = g.participants.find(x => x.ord === b.ord), o = p?.commande && lireCmd(p.commande); if (!o?.remboursement) throw new Err(400, 'Rien à rembourser.'); o.remboursement.fait = true; journal(o, `${o.remboursement.motif} : ${euros(o.remboursement.cents)} remboursés` + par); ecrireCmd(o); }
      else throw new Err(400, 'Action inconnue.');
      return vueStaff(g); });
  }
  const livrer = (g, par) => { if (!retraitG(g) && g.etat !== 'DISPATCHED') throw new Err(409, 'Les sacs ne sont pas encore partis.'); passer(g, 'DELIVERED', 'réception confirmée par ' + par); for (const [, o] of ensemble(g)) if (o.statut !== 'annulee') { if (o.mode === 'livraison') o.suivi.livraison = 'livree'; o.suivi.cuisine = 'remise'; o.statut = 'retiree'; journal(o, (o.mode === 'livraison' ? 'Livraison : livree, groupe ' : 'Remise au responsable du groupe ') + g.code); ecrireCmd(o); } V2.compter('groupe_livre', g); };
  function annuler(g, raison) { g.raison = raison; for (const p of g.participants) if (p.statut === 'attend' && p.commande) ecarter(p, lireCmd(p.commande), raison); for (const [p, o] of commandesDe(g)) ecarter(p, o, raison); passer(g, 'CANCELLED', raison); }

  /* ── customers ── */
  async function route(req, u, s, ip, envoyer) {
    const p = u.pathname, m = req.method;
    if (m === 'GET' && p === '/api/g/config') { limite('gcf' + ip, 300, 6e5); const b = u.searchParams.get('b'); if (!Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Choisissez une boutique.'); const R = groupeDe(s, b), ok = R.actif && tarifDe(s, b).actif && V2.coursiersOuverts(s, b).length > 0, RP = regleDe(s, b, 'GROUP_PICKUP'), pub = t => { const o = offreDe(s, b, t); return { type: t, avance: R.avance !== false, remise: o.remise && o.bps > 0, bps: o.bps, seuil: o.seuil, min: o.min }; };
      return envoyer({ offres: { GROUP_PICKUP: { actif: RP.actif, max: RP.max, clotureMin: RP.clotureMin, jours: RP.actif ? horaires(b, s, 'GROUP_PICKUP') : [], offre: pub('GROUP_PICKUP'), ouvertes: Object.keys(BOUTIQUES).filter(k => regleDe(s, k, 'GROUP_PICKUP').actif).map(k => ({ id: k, nom: BOUTIQUES[k].nom })) }, GROUP_DELIVERY: { actif: ok, ...(tarifDe(s, b).actif ? R.actif && !ok ? { sansCoursier: true } : {} : { sansTarif: true }), max: R.max, clotureMin: R.clotureMin, jours: ok ? horaires(b, s) : [], offre: pub('GROUP_DELIVERY'), ouvertes: Object.keys(BOUTIQUES).filter(k => groupeDe(s, k).actif && !refus(s, k, 'livraison')).map(k => ({ id: k, nom: BOUTIQUES[k].nom })) } }, actif: ok, max: R.max, clotureMin: R.clotureMin, jours: ok ? horaires(b, s) : [], ouvertes: Object.keys(BOUTIQUES).filter(k => groupeDe(s, k).actif && !refus(s, k, 'livraison')).map(k => ({ id: k, nom: BOUTIQUES[k].nom })) }); }
    /* the deadlines a new group may take, for the picker of the creation sheet: the server's own list for that slot */
    if (m === 'GET' && p === '/api/g/limites') { limite('glm' + ip, 300, 6e5); const b = u.searchParams.get('b'), t = u.searchParams.get('type') || 'GROUP_DELIVERY', d = u.searchParams.get('date') || '', h = u.searchParams.get('heure') || ''; if (!Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Choisissez une boutique.'); if (!TYPES.includes(t)) throw new Err(400, 'Offre inconnue.');
      if (!horaires(b, s, t).find(j => j.date === d)?.heures.includes(h)) throw new Err(409, 'Cette heure n’est plus disponible. Choisissez-en une autre.'); const fin = instant(d, h) - regleDe(s, b, t).clotureMin * 6e4; return envoyer({ limites: limitesDe(maintenant() + 10 * 6e4, fin).map(parisDe), defaut: parisDe(fin) }); }
    if (m === 'GET' && p === '/api/g/moi') { limite('gmoi' + ip, 3000, 6e5); const x = actif(req); if (!x) return envoyer({ groupe: null, autres: [] }); if (!x.p) return envoyer({ groupe: null, autres: [], ...(x.g && x.g.participants.some(y => y.h === hash(x.k)) ? { sorti: true } : { demande: true }) }); await avancer(x.id); const g = lire(x.id), q = moiDans(g, x.k); return envoyer({ groupe: vue(g, q || x.p, s), autres: siens(req).filter(y => y.p && y.id !== x.id && !FINIS.includes(y.g.etat)).map(y => ({ id: y.id, type: y.g.type || 'GROUP_DELIVERY', code: y.g.code, nom: y.p.statut === 'demande' ? '' : y.g.nom, date: y.g.date, heure: y.g.heure, n: participe(y.g).length, max: y.g.max })) }); }
    if (m !== 'POST') throw new Err(404, 'Introuvable'); memeSite(req); limite('g' + ip, 240, 6e5); const b = await lireJson(req);
    if (p === '/api/g/creer') { limite('gcr' + ip, 12, 36e5); const { g, secret } = await creer(b, s, req, ip); V2.compter('groupe_cree', g); return envoyer({ groupe: vue(g, g.participants[0], s) }, 201, poser([[g.id, secret], ...badges(req)])); }
    if (p === '/api/g/lien') { limite('gli' + ip, 60, 6e5); const g = parJeton(b.t); if (!g) throw new Err(404, 'Ce lien n’est plus valable. Demandez-en un nouveau à votre collègue.'); await avancer(g.id); const h = lire(g.id), deja = siens(req).some(x => x.id === g.id && x.p), ouvert = h.etat === 'OPEN' && maintenant() < Date.parse(h.cloture); return envoyer({ type: h.type || 'GROUP_DELIVERY', paie: h.paie || 'chacun', avance: !!h.avance, offre: h.offre?.remise && h.offre.bps ? { type: h.type || 'GROUP_DELIVERY', avance: !!h.avance, bps: h.offre.bps, seuil: h.offre.seuil, min: h.offre.min } : null, code: h.code, nom: h.nom, boutique: h.boutique, boutiqueNom: BOUTIQUES[h.boutique].nom, date: h.date, heure: h.heure, cloture: h.cloture, n: participe(h).length, max: h.max, ouvert, complet: participe(h).length >= h.max, prive: !!h.prive, deja, serveur: iso() }); }
    if (p === '/api/g/rejoindre') { limite('grj' + ip, 60, 6e5); const g0 = parJeton(b.t); if (!g0) throw new Err(404, 'Ce lien n’est plus valable. Demandez-en un nouveau à votre collègue.'); const L = badges(req), deja = siens(req).find(x => x.id === g0.id && x.p); if (deja) return envoyer({ ok: true, deja: true, boutique: g0.boutique }, 200, poser([[deja.id, deja.k], ...L.filter(x => x[0] !== deja.id)]));
      const alias = texte(b.prenom, 40, 'Votre prénom'); if (/[<>]/.test(alias)) throw new Err(400, 'Prénom invalide.');
      /* the browser sends the same key when a tap is repeated: one place, not two */
      const cle = typeof b.cle === 'string' && /^[a-z0-9]{32}$/.test(b.cle) ? b.cle : alea(32), g = await changer(g0.id, x => { if (!egal(b.t, jetonDe(x))) throw new Err(404, 'Ce lien n’est plus valable.'); if (!moiDans(x, cle)) entrer(x, alias, cle, x.prive ? 'demande' : 'choix'); }); V2.compter('groupe_rejoint', g);
      return envoyer({ ok: true, demande: !!g.prive, boutique: g.boutique }, 200, poser([[g.id, cle], ...L.filter(x => x[0] !== g.id)])); }
    /* a code alone reveals nothing: same answer whether the group exists, is full, or never existed */
    if (p === '/api/g/demande') { limite('gdm' + ip, 10, 36e5); const code = String(b.code || '').trim().toUpperCase().replace(/^GO\s*-?\s*/, 'GO-'), alias = texte(b.prenom, 40, 'Votre prénom'), cle = alea(32); if (/[<>]/.test(alias)) throw new Err(400, 'Prénom invalide.'); const g = tous().find(x => x.code === code && x.etat === 'OPEN'); let id = alea(12);
      if (g && g.participants.filter(x => x.statut === 'demande').length < 20) try { await changer(g.id, x => { entrer(x, alias, cle, 'demande'); }); id = g.id; } catch (e) { if (!(e instanceof Err)) throw e; } return envoyer({ ok: true, demande: true }, 200, poser([[id, cle], ...badges(req).filter(x => x[0] !== id)])); }
    if (p === '/api/g/choisir') { const L = badges(req), x = L.find(y => y[0] === b.id); if (!x) throw new Err(404, 'Groupe introuvable.'); return envoyer({ ok: true }, 200, poser([x, ...L.filter(y => y !== x)])); }
    if (p === '/api/g/quitter') { const x = actif(req); if (!x) return envoyer({ ok: true }); if (x.p) await changer(x.id, g => { const q = moiDans(g, x.k); if (!q) return; if (g.etat !== 'OPEN') { if (FINIS.includes(g.etat)) return; throw new Err(409, 'Le groupe est fermé : on ne peut plus le quitter.'); } if (g.avance && g.participants.some(z => z.statut === 'paye' && !z.existante && (q.organisateur || z.id === q.id))) throw new Err(409, q.organisateur ? 'Des repas sont déjà payés : appelez la boutique pour annuler le groupe.' : 'Votre repas est payé : appelez la boutique pour l’annuler.'); if (q.organisateur) { annuler(g, 'annulé par l’organisateur'); return; } if (g.avance) lacher(q, 'le client a quitté le groupe'); q.statut = 'parti'; delete q.panier; noter(g, 'Un participant est parti'); }); return envoyer({ ok: true }, 200, poser(badges(req).filter(y => y[0] !== x.id))); }
    const x = exiger(req);
    /* a payment noted a second ago counts in the price shown and accepted now */
    if (['/api/g/apercu', '/api/g/panier'].includes(p) && x.g.avance) { await avancer(x.id); x.g = lire(x.id); x.p = moiDans(x.g, x.k) || x.p; }
    /* price of a delivery to one's own address, for a « Commande groupée » */
    if (p === '/api/g/recep') { limite('grc' + ip, 60, 6e5); if (parOrg(x.g)) throw new Err(409, 'L’organisateur paie pour tout le monde : les repas partent ensemble.'); const l = await livraisonSeule(x.g, b, s); return envoyer({ adresse: l.adresse, heure: l.heure, frais: l.frais }); }
    if (p === '/api/g/panier') { const liv = b.recep?.mode === 'livraison' ? await livraisonSeule(x.g, b.recep, s) : null; if (liv && b.recep.frais !== liv.frais) throw new Err(409, 'Le prix de la livraison a changé. Vérifiez-le avant de valider.'); const ord = x.p.ord || await numero('ORD'); const g = await changer(x.id, y => { const q = moiDans(y, x.k); if (!q) throw new Err(401, 'Rejoignez d’abord un groupe.'); valider(y, q, b, s, req, liv); q.ord ||= ord; if (y.avance) commandeAvance(y, q, s); }); V2.compter('groupe_valide', g); return envoyer({ groupe: vue(g, moiDans(g, x.k), s) }); }
    /* « if you join this group »: read only, no place held, no stock touched */
    if (p === '/api/g/apercu') { limite('gap' + ip, 400, 6e5); const g = x.g; if (g.etat !== 'OPEN') throw new Err(409, 'Les commandes sont closes pour ce déjeuner.'); if (b.boutique !== g.boutique) throw new Err(409, 'Ce groupe commande dans une autre boutique.'); const l = validerPanier(b, s, true), promo = promoDe(l), brut = l.reduce((t, y) => t + y.cents * y.q, 0); const cents = brut - ((brut > promo && C.BONUS.remise(C.clientDe(req), brut - promo, true)?.cents) || 0), F = g.avance ? prixFixe(g, x.p, cents, typeof b.email === 'string' ? b.email.slice(0, 120) : x.p.panier?.email, s, { promo }) : null; return envoyer({ shippingComparison: economies(g, x.p.id, s, { net: cents, promo }), incitation: incitationDe(g, x.p, { net: cents, promo }, typeof b.email === 'string' ? b.email.slice(0, 120) : null), ...(F ? { prix: { part: F.part, remise: F.remise, total: F.total } } : {}) }); }
    if (p === '/api/g/modifier') { const g = await changer(x.id, y => { if (y.etat !== 'OPEN') throw new Err(409, 'Le groupe est fermé : le panier ne change plus.'); const q = moiDans(y, x.k); if (y.avance && q.statut === 'paye' && !q.existante) throw new Err(409, 'Votre repas est déjà payé. Pour le changer, appelez la boutique.'); if (y.avance) lacher(q, 'repas changé avant paiement'); q.statut = 'choix'; delete q.panier; delete q.existante; }); return envoyer({ groupe: vue(g, moiDans(g, x.k), s) }); }
    if (p === '/api/g/rattacher') { const o = lireCmd(b.id); if (!egal(String(b.k || ''), o.jeton)) throw new Err(404, 'Commande introuvable'); const ord = x.p.ord || await numero('ORD'); const g = await changer(x.id, y => { if (y.etat !== 'OPEN') throw new Err(409, 'Les commandes sont closes pour ce déjeuner.'); if (retraitG(y)) throw new Err(409, 'Une commande déjà passée ne peut rejoindre qu’une livraison groupée.'); if (parOrg(y)) throw new Err(409, 'L’organisateur paie pour tout le monde : une commande déjà passée ne peut pas entrer dans ce groupe.'); if (y.avance && !o.payeLe) throw new Err(409, 'Payez d’abord cette commande : dans une livraison groupée, chaque repas est payé avant d’entrer dans le groupe.'); const r = refusRegrouper(o, y); if (r) throw new Err(409, `Cette commande ne peut pas rejoindre le groupe : ${r}.`); if (y.participants.some(z => z.existante === o.id)) throw new Err(409, 'Cette commande est déjà dans le groupe.'); const q = moiDans(y, x.k); q.existante = o.id; q.panier = { net: o.total - o.frais, promo: promoDe(o.lignes), items: Object.fromEntries(o.lignes.map(l => [l.id, l.q])) }; q.statut = 'valide'; if (y.avance) { q.statut = 'paye'; const F = prixFixe(y, q, q.panier.net, o.client.email, s, { promo: q.panier.promo }); q.fixe = { ...F, remise: 0, bps: 0, part: Math.min(o.frais, F.part) }; } q.ord ||= ord; }); return envoyer({ groupe: vue(g, moiDans(g, x.k), s) }); }
    /* no card provider: the member says how they will pay the shop (owner, 24 Dec 2026). Never a payment: only the shop marks it paid */
    if (p === '/api/g/reglement') {
      limite('greg' + ip, 40, 6e5); await avancer(x.id);
      const g = await changer(x.id, y => { const q = moiDans(y, x.k); if (!y.avance || y.etat !== 'OPEN' || maintenant() >= Date.parse(y.cloture) || q?.statut !== 'attend' || !q.commande) throw new Err(409, 'Vous n’avez pas de repas à payer dans ce groupe.'); const o = lireCmd(q.commande); if (o.payeLe) throw new Err(409, 'Votre repas est déjà payé.'); if (o.methode !== 'boutique') throw new Err(409, 'Ce repas se paie en ligne.'); if (!['boutique', 'mixte', 'ticket'].includes(b.methode)) throw new Err(400, 'Choisissez un moyen de paiement.');
        q.regle = b.methode === 'mixte' ? { mixte: lireMixte(b.mixte, o.total, Err) } : b.methode === 'ticket' ? { titreResto: true } : {}; delete o.mixte; delete o.titreResto; Object.assign(o, q.regle); journal(o, 'Le client paiera à la boutique : ' + (o.mixte ? `${euros(o.mixte.ticket)} en Ticket Restaurant, le reste ${o.mixte.reste === 'carte' ? 'par carte' : 'en espèces'}` : o.titreResto ? 'en Ticket Restaurant' : 'carte ou espèces')); ecrireCmd(o); });
      return envoyer({ groupe: vue(g, moiDans(g, x.k), s) }); }
    if (p === '/api/g/payer') {
      limite('gpay' + ip, 30, 6e5); await avancer(x.id);
      const r = await changer(x.id, async g => { const av = g.avance && g.etat === 'OPEN' && maintenant() < Date.parse(g.cloture); if (!av && (g.etat !== 'PAYMENT_PENDING' || g.arranger)) throw new Err(409, 'Le paiement n’est pas ouvert pour ce groupe.'); const q = moiDans(g, x.k); if (!q?.commande || q.statut !== (av ? 'attend' : 'valide')) throw new Err(409, 'Vous n’avez pas de part à payer.'); let o = await verifier(q.commande, true); if (o.payeLe) return { paye: true, id: o.id, k: o.jeton }; if (maintenant() >= Date.parse(g.limite)) throw new Err(409, 'Le délai de paiement est terminé.');
        if (o.paiement?.url && o.methode === b.methode) return { url: o.paiement.url }; if (o.paiement?.ref) throw new Err(409, 'Un paiement est déjà commencé avec un autre moyen. Terminez-le ou attendez la fin du délai.'); if (!V2.enLigne(s, g.boutique, !!g.test).includes(b.methode)) throw new Err(400, 'Choisissez un moyen de paiement.');
        o.methode = b.methode; if (av) o.statut = 'attente'; o.test = !!g.test || C.modeTest(b.methode, s); try { o.paiement = await FOURNISSEURS[b.methode].creer(o, s); } catch (e) { console.error(o.id, 'groupe, paiement', e.detail || e.message); throw new Err(502, 'La page de paiement ne s’ouvre pas. Réessayez.'); } journal(o, 'Page de paiement créée : ' + b.methode); ecrireCmd(o); return { url: o.paiement.url }; });
      if (r.paye) { await avancer(x.id); V2.compter('groupe_paye', lire(x.id)); } return envoyer(r); }
    if (p === '/api/g/recu') { await changer(x.id, g => { if (!moiDans(g, x.k)?.organisateur) throw new Err(403, 'Seul l’organisateur confirme la réception.'); if (retraitG(g)) throw new Err(409, 'La boutique confirme la remise avec votre code de retrait.'); livrer(g, 'l’organisateur'); }); const g = lire(x.id); return envoyer({ groupe: vue(g, moiDans(g, x.k), s) }); }
    if (p === '/api/g/gerer') { const g = await changer(x.id, async y => { const q = moiDans(y, x.k); if (!q?.organisateur) throw new Err(403, 'Réservé à l’organisateur.'); if (y.etat !== 'OPEN') throw new Err(409, 'Le groupe est déjà fermé.');
      if (b.action === 'accepter' || b.action === 'refuser') { const d = y.participants.find(z => z.id === b.pid && z.statut === 'demande'); if (!d) throw new Err(404, 'Demande introuvable.'); if (b.action === 'accepter' && participe(y).length >= y.max) throw new Err(409, 'Ce groupe est complet.'); d.statut = b.action === 'accepter' ? 'choix' : 'refuse'; }
      else if (b.action === 'revoquer') { y.version = (y.version || 1) + 1; noter(y, 'Ancien lien annulé, nouveau lien'); } else if (b.action === 'prive') y.prive = b.prive === true;
      else if (b.action === 'fermer') { if (parOrg(y) && !valides(y).includes(q)) throw new Err(409, 'Ajoutez d’abord votre repas : vous payez pour tout le groupe.'); await cloturer(y, s, 'fermé par l’organisateur'); }
      else if (b.action === 'paie') await changerPaie(y, b.paie);
      else if (b.action === 'cloture') changerCloture(y, b, s);
      else throw new Err(400, 'Action inconnue.'); }); return envoyer({ groupe: vue(g, moiDans(g, x.k), s) }); }
    throw new Err(404, 'Introuvable');
  }

  /* « Qui paie ? », organiser only, while OPEN (checked by the caller). Never after a payment: who paid keeps their own order */
  async function changerPaie(g, paie) {
    if (maintenant() >= Date.parse(g.cloture)) throw new Err(409, 'Les commandes sont closes pour ce déjeuner.');
    if (!PAIES.includes(paie)) throw new Err(400, 'Choisissez qui paie.'); if ((paie === 'organisateur') === parOrg(g)) return;
    if (g.avance) await encaisses(g, true); const L = participe(g);
    if (paie === 'organisateur') {
      if (L.some(z => z.statut === 'paye')) throw new Err(409, 'Des repas sont déjà payés : chacun garde sa part.');
      if (L.some(z => z.existante)) throw new Err(409, 'Une commande déjà passée est dans le groupe : chacun paie sa part.');
      if (L.some(z => z.panier?.liv && ['valide', 'attend'].includes(z.statut))) throw new Err(409, 'Quelqu’un se fait livrer à son adresse : il doit d’abord choisir le retrait avec le groupe.');
      for (const z of L) if (z.statut === 'attend') { lacher(z, 'l’organisateur paie pour tout le monde'); z.statut = 'valide'; }
      g.paie = 'organisateur'; if (g.avance) g.avanceAvant = true; delete g.avance; noter(g, 'L’organisateur paie pour tout le monde');
    } else {
      delete g.paie; if (g.avanceAvant) { g.avance = true; for (const z of L) if (z.statut === 'valide' && z.panier) { z.statut = 'choix'; delete z.panier; z.raison = 'Chacun paie sa part maintenant : validez à nouveau votre panier pour payer votre repas.'; } } delete g.avanceAvant; noter(g, 'Chacun paie sa part');
    }
  }
  /* « Heure limite pour choisir »: between 10 minutes from now and the shop's own limit before the slot (the slot is already inside the opening hours) */
  function changerCloture(g, b, s) {
    if (maintenant() >= Date.parse(g.cloture)) throw new Err(409, 'Les commandes sont closes pour ce déjeuner.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.heure || '') || b.date > g.date) throw new Err(400, 'Heure limite invalide.');
    const t = instant(b.date, b.heure), max = clotureMax(g, s), R = regleDe(s, g.boutique, g.type || 'GROUP_DELIVERY');
    if (t > max) throw new Err(409, `Au plus tard ${parisDe(max).heure.replace(':', ' h ')} : la cuisine a besoin de ${R.clotureMin} min avant ${retraitG(g) ? 'le retrait' : 'la livraison'}.`);
    if (t < maintenant() + 10 * 6e4) throw new Err(409, 'Choisissez une heure au moins 10 minutes plus tard.');
    g.cloture = new Date(t).toISOString(); noter(g, `Heure limite : ${b.date} ${b.heure}`);
  }

  /* the page behind an invitation: reading it never joins, counts or pays. Same generic page for a good, bad or old link. */
  function page(req, res) {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { allow: 'GET, HEAD' }); return res.end(); }
    const h = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>MamaBoon Together</title><meta property="og:title" content="MamaBoon Together"><meta property="og:description" content="Chacun choisit et paie son repas."><meta property="og:site_name" content="MamaBoon"><link rel="stylesheet" href="/css/lien-groupe.css"><script src="/js/lien-groupe.js" defer></script></head><body><main id="g"><p class="logo">MamaBoon</p><h1>Commandez ensemble</h1><p id="t">Chacun choisit et paie son repas.</p><div id="z" aria-live="polite">Ouverture de l’invitation…</div><noscript>Activez JavaScript pour rejoindre le groupe.</noscript></main></body></html>`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" }); res.end(req.method === 'HEAD' ? undefined : h);
  }

  /* ── settings (admin) and shop apps ── */
  function regler_(b) { const bt = b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.'); const N = (v, a, z, n) => { if (!Number.isInteger(v) || v < a || v > z) throw new Err(400, `${n} : entre ${a} et ${z}.`); return v; }, r = b.reglages || {}, n = { actif: r.actif === true, max: N(r.max, 2, 10, 'Participants'), clotureMin: N(r.clotureMin, 30, 1440, 'Clôture'), paiementMin: N(r.paiementMin, 5, 30, 'Délai de paiement'), trajet: N(r.trajet, 0, 60, 'Trajet'), simultanes: N(r.simultanes, 1, 20, 'Groupes à la même heure'), port: r.port === 'bareme' ? 'bareme' : 'partage', avance: r.avance !== false }; if (n.trajet % 15) throw new Err(400, 'Trajet : 0, 15, 30, 45 ou 60 minutes.'); sauver(x => { x.groupes = { ...(x.groupes || {}), [bt]: n }; }); return n; }
  /* ── offers: draft, simulation, publication with versions. Nothing here touches an existing group ── */
  const etatOffres = (s, b) => Object.fromEntries(TYPES.map(t => { const x = s.offres?.[b]?.[t] || {}; return [t, { publiee: offreDe(s, b, t), brouillon: x.brouillon || null, historique: x.historique || [] }]; }));
  function offres(b, nom) {
    const { boutique: bt, type: t } = b; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.'); if (!TYPES.includes(t)) throw new Err(400, 'Offre inconnue.');
    const N = (v, a, z, n) => { if (!Number.isInteger(v) || v < a || v > z) throw new Err(400, `${n} : valeur refusée.`); return v; };
    const lue = r => { if (!r || typeof r !== 'object') throw new Err(400, 'Réglages incomplets.'); const x = { actif: r.actif === true, remise: r.remise === true, bps: N(r.bps, 0, 10000, 'Réduction, entre 0 et 100 %'), seuil: N(r.seuil, 0, 1000000, 'Seuil'), min: N(r.min, 2, 10, 'Participants minimum, entre 2 et 10'), max: N(r.max, 2, 10, 'Participants maximum, entre 2 et 10'), clotureMin: N(r.clotureMin, 30, 1440, 'Clôture, entre 30 et 1440 minutes') }; if (x.max < x.min) throw new Err(400, 'Le maximum est plus petit que le minimum.'); return x; };
    if (b.action === 'simuler') { const r = lue(b.regle), libre = b.montant === undefined ? [] : [N(b.montant, 1, 10000000, 'Montant')]; return { simulation: [9999, 10000, 12000, ...libre].map(c => { const h = Math.floor(c / 2), d = groupDiscount([{ id: 'a', member: 'a', cents: h }, { id: 'b', member: 'b', cents: c - h }], { ...r, min: 2 }); return { brut: c, remise: d.discount, net: d.net }; }) }; }
    sauver(x => {
      const o = ((x.offres ||= {})[bt] ||= {})[t] ||= {}, v = offreDe(x, bt, t).version;
      if (b.action === 'brouillon') { o.brouillon = { ...lue(b.regle), le: iso(), par: nom }; return; }
      if (b.version !== v) throw new Err(409, 'Quelqu’un a publié une autre version. Rechargez la page.');
      let r; if (b.action === 'publier') r = lue(b.regle); else if (b.action === 'restaurer') { const h = (o.historique || []).find(z => z.version === b.restaurer); if (!h) throw new Err(404, 'Version introuvable.'); r = lue(h.regle); } else throw new Err(400, 'Action inconnue.');
      o.publiee = { ...r, version: v + 1 }; if (t === 'GROUP_DELIVERY') (x.groupes ||= {})[bt] = { ...groupeDe(x, bt), actif: r.actif, max: r.max, clotureMin: r.clotureMin }; delete o.brouillon; o.historique = [{ version: v + 1, regle: r, le: iso(), par: nom, ...(b.action === 'restaurer' ? { reprise: b.restaurer } : {}) }, ...(o.historique || [])].slice(0, 50);
    });
    return { ok: true, offres: etatOffres(reglages(), bt) };
  }
  /* ── the kitchen sees a group as soon as it exists; the orders themselves arrive when it closes ── */
  /* « Tout remettre à zéro » (remise.mjs): confirmed and finished groups leave the screens; an open group is not an order yet */
  const aRanger = () => tous().filter(g => !g.archive && (VIVANTS.includes(g.etat) || FINIS.includes(g.etat) && g.date >= parisDe(maintenant()).date));
  const archiver = id => { const l = aRanger(); for (const g of l) { g.archive = id; garder(g); } return l.length; }, rendre = id => { const l = tous().filter(g => g.archive === id); for (const g of l) { delete g.archive; garder(g); } return l.length; };
  function cuisine(bq) {
    const L = tous().filter(g => g.date >= parisDe(maintenant()).date && (['OPEN', 'LOCKED', 'REVIEW'].includes(g.etat) || (g.etat === 'PAYMENT_PENDING' && !g.arranger)));
    const vueC = g => { const r = {}; for (const p of valides(g)) for (const l of p.panier.lignes || []) r[l.nom] = (r[l.nom] || 0) + l.q; return { id: g.id, type: g.type || 'GROUP_DELIVERY', code: g.code, nom: g.nom, organisateur: g.organisateur, test: !!g.test, boutique: g.boutique, date: g.date, heure: g.depart, arrivee: g.heure, cloture: g.cloture, etat: g.etat, n: participe(g).length, max: g.max, repas: valides(g).length, membres: valides(g).map(p => ({ nom: p.alias || (p.panier.nom || '').split(' ')[0], ord: p.ord || '', plats: (p.panier.lignes || []).map(l => `${l.q} × ${l.nom}`) })), recap: Object.entries(r).map(([nom, q]) => ({ nom, q })).sort((a, b) => b.q - a.q) }; };
    return { groupes: L.filter(g => !bq || g.boutique === bq).sort((a, b) => (a.date + a.depart).localeCompare(b.date + b.depart)).map(vueC), ailleurs: bq ? Object.entries(L.filter(g => g.boutique !== bq).reduce((t, g) => ({ ...t, [g.boutique]: (t[g.boutique] || 0) + 1 }), {})).map(([k, n]) => ({ boutique: k, nom: BOUTIQUES[k].nom, n })) : [] };
  }
  const liste = (q, bq) => tous().filter(g => (!g.archive || q.tout) && (!bq || g.boutique === bq) && (!q.date || g.date === q.date) && (q.tout || !FINIS.includes(g.etat) || g.date >= parisDe(maintenant()).date)).slice(0, 100).map(vueStaff);
  /* an open group keeps one place in its time slot */
  V2.brancherGroupes(() => tous().filter(g => g.etat === 'OPEN' && !g.test).map(g => ({ boutique: g.boutique, date: g.date, heure: g.depart, lignes: valides(g).flatMap(p => p.panier.lignes || []) })));
  return { aRanger, archiver, rendre, reserves, route, page, passage, offres, etatOffres, cuisine, tournee, liste, agir, regrouper, regler: regler_, tous, lire, avancerHorloge: process.env.MB_ESSAI_GROUPES === '1' ? ms => { decale += ms; } : null };
}
