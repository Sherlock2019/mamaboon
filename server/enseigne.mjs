/* Brand and shops, set in the back office (founder's request, 25 Dec 2026): name and logo used everywhere; each shop can be shown or hidden,
   with its opening days, hours, public holidays, exceptional closures, and its own switches for click & collect, eat-in and delivery.
   Settings: s.enseigne { nom, logo } and s.points[shop] { actif, jours, heures, feries, surPlace }. Pickup, delivery and exceptional closures stay
   where they already were (s.v2.boutiques[shop]). Without a saved setting everything works as before.
   A hidden shop takes no online order; its counter and kitchen apps keep working. */
import { feries } from './calendrier.mjs';
export const NOM = process.env.MB_NOM || 'MamaBoon', LOGO = process.env.MB_LOGO || '/assets/logo-mamaboon.png'; /* MB_NOM, MB_LOGO: another restaurant's BoonOS (resto.mjs) */
const SEUL = !!process.env.MB_NOM; /* another restaurant (resto.mjs) starts with one shop, inner name « sophia »; a second one is added in the back office */
export const DEPART = { ...(SEUL ? {} : { antibes: { jours: [2, 3, 4, 5, 6], heures: [['11:30', '15:30'], ['17:30', '21:00']] } }), sophia: { jours: [1, 2, 3, 4, 5], heures: [['09:00', '17:00']] } };
/* shops added in the back office (Jeff, 25 Dec 2026: « add a new shop »): s.boutiques[id] = { nom, adresse, tel, point: [lon, lat] | null, lettre }.
   DEPART, HEURES, JOURS and BOUTIQUES are shared objects: an added shop is put in them each time the settings are read, so every module that lists
   the shops knows it. For Sophia and Antibes the same entry only changes the address and the phone. */
export const OFFICIELLES = SEUL ? ['sophia'] : ['antibes', 'sophia'], COORD = { antibes: [7.125497, 43.580156], sophia: [7.039946, 43.621395] }; /* [lon, lat], French national address base */
const ORIGINE = {}, COORD0 = structuredClone(COORD), LETTRES = 'BCDFGHJKLMNPQRTUVWXYZ', RESERVES = ['deux', 'site', 'test', 'essai', 'toutes', 'tous', 'autre', 'null', 'undefined', 'constructor', 'prototype'];
import { lettreDe } from './codes.mjs'; export { lettreDe }; /* prefixes of the shops: admin › Apps (owner, 30 Dec 2026) */
const IDF = ['jour-an', 'paques', 'travail', 'victoire', 'ascension', 'pentecote', 'nationale', 'assomption', 'toussaint', 'armistice', 'noel'];
const PHOTO = /^\/api\/photos\/[0-9a-f]{24}\.(webp|jpg|png)$/, H = /^([01]\d|2[0-3]):(00|15|30|45)$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
const memo = {}; export const feriesDe = an => memo[an] ||= feries(an).map((f, i) => ({ id: IDF[i], nom: f.titre, date: f.debut }));

let nom = NOM; /* the current name, for e-mails, tickets and payment labels */
/* hours that differ on some days (Jeff, 25 Dec 2026): s.points[shop].parJour = { 6: [['10:00','14:00']] }; the other days keep the common hours */
let parJour = {};
/** Opening hours of a shop on one date. HEURES = the shared common hours. */
/* owner, 30 Dec 2026: « the order should stop 15 min before closing hours »: last order and last pickup, site and kiosk */
export const AVANT_FERMETURE = 15;
export const heuresLe = (HEURES, b, date) => parJour[b]?.[new Date(date + 'T12:00:00Z').getUTCDay()] || HEURES[b];
const heuresPoint = (p, date) => p.parJour?.[new Date(date + 'T12:00:00Z').getUTCDay()] || p.heures;
export const marque = () => nom;
export const logoDe = s => PHOTO.test(s.enseigne?.logo || '') ? s.enseigne.logo : LOGO;
/* logo customisation (Jeff, 25 Dec 2026): background, margin, corners, size in the headers, and the icons of the site and of the Caisse and
   Cuisine apps. The pictures are drawn by the admin page; s.enseigne keeps their addresses and the choices, so they can be changed again. */
const ICONES = ['app', 'caisse', 'cuisine'], COULEUR = /^#[0-9a-f]{6}$/i, tailleDe = s => Number.isInteger(s.enseigne?.taille) ? s.enseigne.taille : 100;
export const STYLE = { fond: 'blanc', detoure: false, marge: 5, coin: 7, iconeFond: '#ffffff', appliFond: '#b9d80b' };
/** Address of an app icon: the owner's, else the one delivered with the site. `quoi` = app, caisse, cuisine or fav (the browser tab). */
export function iconeDe(s, quoi, n) { const l = s.enseigne?.icones?.[quoi === 'fav' ? 'app' : quoi]; if (Array.isArray(l) && l.every(x => PHOTO.test(x))) return l[n === '512' || n === 'masque' ? 1 : 0];
  return quoi === 'fav' ? '/assets/embleme.png' : quoi === 'app' && n === 'masque' ? '/assets/app-masque-512.png' : `/assets/${quoi}-${n === 'masque' ? '512' : n}.png`; }
export const point = (s, b) => ({ actif: true, feries: [], surPlace: false, ...DEPART[b], ...(s.points?.[b] || {}) });
export const visible = (s, b) => point(s, b).actif !== false;
const v2 = (s, b) => s.v2?.boutiques?.[b] || {};
export const ferme = (s, b, date) => (v2(s, b).fermetures || []).includes(date) || (f => f.length > 0 && feriesDe(+date.slice(0, 4)).some(x => x.date === date && f.includes(x.id)))(point(s, b).feries);
/** Why this shop cannot take this kind of online order; '' = it can. The browser is never trusted for this. */
export const refus = (s, b, mode) => !visible(s, b) ? 'Cette boutique ne prend pas de commandes en ligne.'
  : mode === 'livraison' ? (v2(s, b).livraison?.suspendu ? 'La livraison est fermée pour cette boutique.' : '')
  : mode === 'place' ? (point(s, b).surPlace ? '' : 'La commande sur place est fermée pour cette boutique.')
  : v2(s, b).retrait === false ? 'Le retrait est fermé pour cette boutique.' : '';

const FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hFr = h => +h.slice(0, 2) + 'h' + (h.slice(3) === '00' ? '' : h.slice(3)), hEn = h => { const n = +h.slice(0, 2); return (n % 12 || 12) + (h.slice(3) === '00' ? '' : ':' + h.slice(3)) + (n < 12 ? 'am' : 'pm'); };
export function texteHoraires(jours, heures, en = false) {
  const l = [1, 2, 3, 4, 5, 6, 0].filter(j => jours.includes(j)), o = l.map(j => (j + 6) % 7), suite = o.every((x, i) => !i || x === o[i - 1] + 1), N = en ? EN : FR, et = en ? ' and ' : ' et ', joint = x => x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + et + x.at(-1);
  const d = l.length === 7 ? (en ? 'Every day' : 'Tous les jours') : l.length > 2 && suite ? (en ? `${N[l[0]]} to ${N[l.at(-1)]}` : `Du ${N[l[0]]} au ${N[l.at(-1)]}`) : (t => t[0].toUpperCase() + t.slice(1))(joint(l.map(j => N[j])));
  return `${d}, ${joint(heures.map(([a, b]) => en ? `${hEn(a)} to ${hEn(b)}` : `${hFr(a)} à ${hFr(b)}`))}`; }
/** The whole week in words: the days with the same hours together. */
export function texteSemaine(p, en = false) { const G = new Map(); for (const j of [1, 2, 3, 4, 5, 6, 0]) if (p.jours.includes(j)) { const h = p.parJour?.[j] || p.heures, k = JSON.stringify(h); G.set(k, [...(G.get(k) || []), j]); }
  return [...G].map(([k, l], i) => { const t = texteHoraires(l, JSON.parse(k), en); return i && !en ? t[0].toLowerCase() + t.slice(1) : t; }).join(en ? '; ' : ' ; '); }
/** Every module holds the same HEURES / JOURS / BOUTIQUES objects: they are updated in place each time the settings are read. */
export function appliquer(s, { HEURES, JOURS, BOUTIQUES }) {
  nom = s.enseigne?.nom || NOM; parJour = {}; const B = s.boutiques || {};
  for (const b of OFFICIELLES) { ORIGINE[b] ||= { adresse: BOUTIQUES[b].adresse, tel: BOUTIQUES[b].tel }; const x = B[b]; BOUTIQUES[b].adresse = x?.adresse || ORIGINE[b].adresse; BOUTIQUES[b].tel = x?.tel || ORIGINE[b].tel; COORD[b] = x?.point || COORD0[b]; }
  for (const b of Object.keys(DEPART)) if (!OFFICIELLES.includes(b) && !Object.hasOwn(B, b)) for (const o of [DEPART, HEURES, JOURS, BOUTIQUES, COORD]) delete o[b];
  for (const [b, x] of Object.entries(B)) if (!OFFICIELLES.includes(b)) { DEPART[b] ||= { jours: [1, 2, 3, 4, 5], heures: [['11:30', '14:30']], actif: false }; BOUTIQUES[b] = { ...(BOUTIQUES[b] || {}), nom: x.nom, adresse: x.adresse, tel: x.tel }; if (x.point) COORD[b] = x.point; else delete COORD[b]; }
  for (const b of Object.keys(DEPART)) { const p = point(s, b); HEURES[b] = p.heures; JOURS[b] = p.jours; if (p.parJour) parJour[b] = p.parJour; BOUTIQUES[b].horaires = texteSemaine(p); }
  return s; }
/** Is the shop open right now, Paris time? The next opening is given in words when it is closed. */
export function maintenant(s, b, t = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])), auj = `${p.year}-${p.month}-${p.day}`, h = `${p.hour}:${p.minute}`, P = point(s, b), libre = d => P.jours.includes(new Date(d + 'T12:00:00Z').getUTCDay()) && !ferme(s, b, d);
  if (libre(auj) && heuresPoint(P, auj).some(([a, z]) => h >= a && h < z)) return { ouvert: true, fr: 'actuellement ouvert', en: 'open now' };
  for (let n = 0; n < 60; n++) { const d = new Date(Date.parse(auj + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), x = libre(d) && heuresPoint(P, d).find(([a]) => n > 0 || a > h); if (!x) continue; const j = new Date(d + 'T12:00:00Z').getUTCDay(), loin = n > 6;
    return { ouvert: false, fr: `fermé, ouvre ${n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : loin ? 'le ' + d.split('-').reverse().slice(0, 2).join('/') : FR[j]} à ${hFr(x[0])}`, en: `closed, opens ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : loin ? 'on ' + d.split('-').reverse().slice(0, 2).join('/') : 'on ' + EN[j]} at ${hEn(x[0])}` }; }
  return { ouvert: false, fr: 'fermé pour le moment', en: 'closed for now' }; }
/** What the public pages need, sent with /api/ui.js so that the first picture is already the right one. */
export const publique = s => ({ nom: s.enseigne?.nom || NOM, logo: logoDe(s), taille: tailleDe(s), points: Object.fromEntries(Object.keys(DEPART).filter(b => OFFICIELLES.includes(b) || visible(s, b)).map(b => { const p = point(s, b), x = s.boutiques?.[b]; return [b, { ...(x ? { ...(x.nom ? { nom: x.nom } : {}), adresse: x.adresse, tel: x.tel } : {}), actif: visible(s, b), etat: maintenant(s, b), jours: p.jours, heures: p.heures, ...(p.parJour ? { parJour: p.parJour } : {}), horaires: texteSemaine(p), horairesEn: texteSemaine(p, true), retrait: !refus(s, b, 'retrait'), surPlace: !refus(s, b, 'place'), livraison: !refus(s, b, 'livraison') }]; })) });
export const etat = (s, BOUTIQUES) => ({ nom: s.enseigne?.nom || NOM, logo: logoDe(s), logoPerso: logoDe(s) !== LOGO || !!s.enseigne?.icones || tailleDe(s) !== 100, source: s.enseigne?.source || '', iconeSource: s.enseigne?.iconeSource || '', style: { ...STYLE, ...(s.enseigne?.style || {}) }, taille: tailleDe(s), icones: Object.fromEntries(ICONES.map(k => [k, iconeDe(s, k, '512')])), garde: (({ source, iconeSource, style, icones }) => ({ source, iconeSource, style, icones }))(s.enseigne || {}), points: Object.fromEntries(Object.keys(DEPART).map(b => { const p = point(s, b), V = v2(s, b); return [b, { nom: BOUTIQUES[b].nom, adresse: BOUTIQUES[b].adresse, tel: BOUTIQUES[b].tel, ajoutee: !OFFICIELLES.includes(b), situee: !!COORD[b], lettre: lettreDe(s, b), actif: visible(s, b), jours: p.jours, heures: p.heures, parJour: p.parJour || {}, feries: p.feries, fermetures: V.fermetures || [], retrait: V.retrait !== false, surPlace: !!p.surPlace, livraison: !V.livraison?.suspendu, texte: texteSemaine(p) }]; })), feries: (an => [...feriesDe(an), ...feriesDe(an + 1)])(new Date().getUTCFullYear()) });

/** Admin: name and logo. An empty logo goes back to the official one delivered with the site. */
export function lireEnseigne(b, Err) {
  const n = typeof b.nom === 'string' ? b.nom.replace(/\s+/g, ' ').trim() : ''; if (n.length < 2 || n.length > 40 || /[<>"`|]/.test(n)) throw new Err(400, 'Nom de l’enseigne : entre 2 et 40 signes.');
  if (b.logo && !PHOTO.test(b.logo)) throw new Err(400, 'Logo invalide : choisissez un fichier JPG, PNG ou WebP.');
  const ko = t => { throw new Err(400, t); }, out = { nom: n, logo: b.logo || '' };
  for (const c of ['source', 'iconeSource']) if (b[c]) { if (!PHOTO.test(b[c])) ko('Image invalide : choisissez un fichier JPG, PNG ou WebP.'); out[c] = b[c]; }
  if (b.taille !== undefined) { if (!Number.isInteger(b.taille) || b.taille < 70 || b.taille > 130) ko('Taille du logo : entre 70 et 130 %.'); if (b.taille !== 100) out.taille = b.taille; }
  if (b.style !== undefined) { const y = b.style; if (!y || typeof y !== 'object' || !(['blanc', 'aucun'].includes(y.fond) || COULEUR.test(y.fond)) || typeof y.detoure !== 'boolean' || !Number.isInteger(y.marge) || y.marge < 0 || y.marge > 25 || !Number.isInteger(y.coin) || y.coin < 0 || y.coin > 50 || !COULEUR.test(y.iconeFond) || !COULEUR.test(y.appliFond)) ko('Réglages du logo invalides.');
    out.style = { fond: y.fond, detoure: y.detoure, marge: y.marge, coin: y.coin, iconeFond: y.iconeFond, appliFond: y.appliFond }; }
  if (b.icones) { if (typeof b.icones !== 'object' || ICONES.some(k => !Array.isArray(b.icones[k]) || b.icones[k].length !== 2 || !b.icones[k].every(x => typeof x === 'string' && PHOTO.test(x)))) ko('Icônes invalides.'); out.icones = Object.fromEntries(ICONES.map(k => [k, [...b.icones[k]]])); }
  return out; }
/** Admin: one shop. Everything is checked before anything is written. */
export function ecrirePoint(x, b, d, Err) {
  const ko = t => { throw new Err(400, t); }; if (!Object.hasOwn(DEPART, b || '')) ko('Boutique inconnue.');
  const jours = [...new Set(Array.isArray(d.jours) ? d.jours : [])], heures = Array.isArray(d.heures) ? d.heures : [], fermes = [...new Set((Array.isArray(d.feries) ? d.feries : []))], dates = [...new Set((Array.isArray(d.fermetures) ? d.fermetures : []).filter(Boolean))].sort();
  if (!jours.length || jours.some(j => !Number.isInteger(j) || j < 0 || j > 6)) ko('Choisissez au moins un jour d’ouverture. Pour tout fermer, masquez la boutique.');
  const plages = (l, ou = '') => { if (!Array.isArray(l) || !l.length || l.length > 3 || l.some(h => !Array.isArray(h) || h.length !== 2 || !h.every(y => H.test(y)))) ko(`Horaires${ou} : entre 1 et 3 plages, au quart d’heure (10:30, 15:00…).`);
    if (l.some(([a, z], i) => a >= z || (i && a <= l[i - 1][1]))) ko(`Horaires${ou} : chaque plage finit après son début, dans l’ordre, sans se chevaucher.`); return l; };
  plages(heures); const PJ = d.parJour === undefined ? {} : d.parJour, propres = {}; if (!PJ || typeof PJ !== 'object' || Array.isArray(PJ)) ko('Horaires par jour invalides.');
  for (const [j, l] of Object.entries(PJ)) { if (!/^[0-6]$/.test(j)) ko('Horaires par jour invalides.'); if (!jours.includes(+j)) ko(`Cochez d’abord le ${FR[j]} dans les jours d’ouverture.`); plages(l, ` du ${FR[j]}`); if (JSON.stringify(l) !== JSON.stringify(heures)) propres[j] = l; }
  if (d.livraison === true && !COORD[b]) ko('Livraison : l’adresse de cette boutique n’a pas été trouvée sur la carte. Corrigez l’adresse d’abord.');
  if (fermes.some(f => !IDF.includes(f))) ko('Jour férié inconnu.');
  if (dates.length > 60 || dates.some(y => typeof y !== 'string' || !DATE.test(y) || Number.isNaN(Date.parse(y)) || new Date(y + 'T12:00:00Z').toISOString().slice(0, 10) !== y)) ko('Fermetures exceptionnelles : dates valides, 60 au plus.');
  for (const c of ['actif', 'retrait', 'surPlace', 'livraison']) if (typeof d[c] !== 'boolean') ko('Réglages incomplets.');
  if (!d.actif && !Object.keys(DEPART).some(y => y !== b && visible(x, y))) ko('Gardez au moins une boutique visible. Pour arrêter toutes les commandes, fermez la vente en ligne dans Paiements.');
  x.points = { ...(x.points || {}), [b]: { actif: d.actif, jours, heures, ...(Object.keys(propres).length ? { parJour: propres } : {}), feries: fermes, surPlace: d.surPlace } };
  x.v2 ||= {}; x.v2.boutiques ||= {}; const V = x.v2.boutiques[b] || {}; x.v2.boutiques[b] = { ...V, retrait: d.retrait, fermetures: dates, livraison: { ...(V.livraison || {}), suspendu: !d.livraison } }; }

/** Admin: name, address and phone of a shop, checked. These words are printed as they are on every page: no sign that means something in HTML. */
export function lireCoordonnees(d, Err, avecNom = true) {
  const ko = t => { throw new Err(400, t); }, mot = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().replace(/'/g, '’') : '', out = { adresse: mot(d.adresse), tel: mot(d.tel).replace(/[.\-\s]/g, '') };
  if (avecNom) { out.nom = mot(d.nom); if (out.nom.length < 2 || out.nom.length > 40 || !/^[\p{L}\p{N}][\p{L}\p{N} ’.,()-]*$/u.test(out.nom)) ko('Nom de la boutique : entre 2 et 40 lettres ou chiffres.'); }
  if (out.adresse.length < 8 || out.adresse.length > 120 || !/^[\p{L}\p{N} ’.,()/-]+$/u.test(out.adresse) || !/\b\d{5}\b/.test(out.adresse)) ko('Adresse : le numéro, la rue, le code postal et la ville.');
  if (!/^(0|\+33)[1-9]\d{8}$/.test(out.tel)) ko('Téléphone : un numéro français, par exemple 04 93 00 00 00.');
  out.tel = out.tel.startsWith('0') ? out.tel.replace(/(\d\d)(?=\d)/g, '$1 ') : '+33 ' + out.tel[3] + ' ' + out.tel.slice(4).replace(/(\d\d)(?=\d)/g, '$1 '); return out; }
/** Adds a shop: hidden, pickup only, until the owner opens it. Nothing of the other shops is touched. Returns its id. */
export function ajouterBoutique(x, c, point, BOUTIQUES, Err) {
  const B = x.boutiques || {}, net = t => t.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase(), pris = new Set([...Object.keys(DEPART), ...RESERVES, ...Object.getOwnPropertyNames(Object.prototype).map(y => y.toLowerCase())]);
  if (Object.values(BOUTIQUES).some(y => net(y.nom) === net(c.nom))) throw new Err(409, 'Une boutique porte déjà ce nom.');
  const libres = [...LETTRES].filter(l => (l !== 'C' || net(c.nom).startsWith('cannes')) /* kept for Cannes */ && !Object.values(B).some(y => y.lettre === l) && !Object.values(x.codes || {}).some(y => y.lettre === l)); if (!libres.length) throw new Err(409, 'Vous avez atteint le nombre maximum de boutiques.');
  let racine = net(c.nom).slice(0, 16); if (!/^[a-z]/.test(racine) || racine.length < 3) racine = 'b' + racine + 'tq'; let id = racine; for (let i = 2; pris.has(id); i++) id = racine + i;
  const lettre = [...net(c.nom).toUpperCase()].find(l => libres.includes(l)) || libres[0];
  x.boutiques = { ...B, [id]: { ...c, point, lettre } }; x.points = { ...(x.points || {}), [id]: { actif: false, jours: [1, 2, 3, 4, 5], heures: [['11:30', '14:30']], feries: [], surPlace: false } };
  x.v2 ||= {}; x.v2.boutiques = { ...(x.v2.boutiques || {}), [id]: { retrait: true, fermetures: [], livraison: { suspendu: true } } }; return id; }
/** Address and phone of any shop, name of an added one. An address that is not found closes its delivery (no distance = no price). */
export function modifierBoutique(x, b, c, point) {
  const avant = x.boutiques?.[b] || {}; x.boutiques = { ...(x.boutiques || {}), [b]: { ...avant, ...c, point } };
  if (!point && !OFFICIELLES.includes(b)) { x.v2 ||= {}; x.v2.boutiques ||= {}; const V = x.v2.boutiques[b] || {}; x.v2.boutiques[b] = { ...V, livraison: { ...(V.livraison || {}), suspendu: true } }; } }
/** Removes an added shop and its settings. The caller has checked that it never had an order and that nobody works there. */
export function retirerBoutique(x, b) { if (x.codes) delete x.codes[b]; for (const o of [x.boutiques, x.points, x.v2?.boutiques, x.tarifs, x.barre, x.livraisonAuto, x.imprimantes, x.cuisine?.mails, x.hubrise?.boutiques, x.caissePush, x.caisse?.liens]) if (o) delete o[b]; }
