// MamaBoon order server. Zero dependency (Node 22+).
// - Prices are always computed here, never taken from the browser.
// - Cards are entered on the provider's own page (Stripe, PayPal, Mollie); no card number reaches this server.
// - A payment counts only after this server has asked the provider itself (webhooks merely trigger that check).
// - Provider keys are stored encrypted (AES-256-GCM); the admin page only ever sees the last 4 characters.
import * as CARROUSEL from './carrousel.mjs'; import * as CHANSON from './chanson.mjs'; import * as BANDE from './bande.mjs'; import * as ENTETE from './entete.mjs'; import { THEMES, etat as etatThemes } from './themes.mjs';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';
import { creerV2, SIMU, LIVREURS, barreDe, lireBarre, lireMixte, partsMixte, reglagesV2 } from './v2.mjs';
import { creerComptes } from './comptes.mjs';
import { creerGroupes } from './groupes.mjs'; import { creerPromos } from './promos.mjs';
import { creerBonus, pctTxt } from './bonus.mjs';
import { creerClub } from './club.mjs'; import { creerAisight, AISIGHT_SYS } from './aisight.mjs'; import { creerStudio } from './studio.mjs'; import { creerSolution } from './solution.mjs'; import { creerCanaux } from './canaux.mjs'; import { creerPrevisions } from './previsions.mjs'; import { creerReseau } from './reseau.mjs'; import { creerObjectif } from './objectif.mjs'; import { creerEntreprises } from './entreprises.mjs'; import { creerPartenaires } from './partenaires.mjs';
import { creerPoints } from './points.mjs'; import { creerCampagnes } from './campagnes.mjs'; import { creerMarges } from './marges.mjs'; import { creerActivite } from './activite.mjs'; import { creerEnquetes } from './enquetes.mjs'; import { creerClotures } from './clotures.mjs'; import paygreen, { TITRES } from './paygreen.mjs'; import { creerVisages } from './visages.mjs';
import { creerInstagram } from './instagram.mjs'; import { creerRemise } from './remise.mjs'; import { creerReappro } from './reappro.mjs';
import { creerEquipe } from './equipe.mjs';
import { creerRoutines } from './routines.mjs';
import { creerQuotidien } from './quotidien.mjs';
import { creerCalendrier } from './calendrier.mjs';
import { envoyerCourriel, courrielActif } from './courriel.mjs';
import { creerCuisine, nomCourt } from './cuisine.mjs';
import { creerImpression } from './impression.mjs';
import { creerSante } from './sante.mjs';
import * as CODES from './codes.mjs';
import * as ENS from './enseigne.mjs'; import * as LEGAL from './legal.mjs'; import * as TARIFS from './tarifs.mjs'; import * as MENUS_EXT from './menus-externes.mjs';

const env = process.env;
const PORT = Number(env.PORT || 8993);
const DATA = env.MB_DATA || './data';
const BASE = (env.MB_BASE || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
const SECRET = env.MB_SECRET;
if (!SECRET || SECRET.length < 32) { console.error('MB_SECRET missing (32+ characters)'); process.exit(1); }
const SECURE = BASE.startsWith('https://');
const COOKIE = SECURE ? '__Host-mb' : 'mb';
const API = { stripe: env.MB_STRIPE_API || 'https://api.stripe.com', mollie: env.MB_MOLLIE_API || 'https://api.mollie.com', paypal: { live: env.MB_PAYPAL_API || 'https://api-m.paypal.com', sandbox: env.MB_PAYPAL_API || 'https://api-m.sandbox.paypal.com' },
  stancer: env.MB_STANCER_API || 'https://api.stancer.com', square: { live: env.MB_SQUARE_API || 'https://connect.squareup.com', sandbox: env.MB_SQUARE_API || 'https://connect.squareupsandbox.com' }, mypos: { live: env.MB_MYPOS_API || 'https://www.mypos.com/vmp/checkout', sandbox: env.MB_MYPOS_API || 'https://www.mypos.com/vmp/checkout-test' } };
fs.mkdirSync(path.join(DATA, 'photos'), { recursive: true, mode: 0o700 });
fs.mkdirSync(path.join(DATA, 'orders'), { recursive: true, mode: 0o700 });

/* ── catalogue ── */
const src = fs.readFileSync(env.MB_CATALOGUE || new URL('../gourmet/js/catalogue.js', import.meta.url), 'utf8');
const { PRODUITS: EPICERIE, RAYONS: RAYONS_EPICERIE, BOUTIQUES, PLATS, CARTE, AJOUT, FORMULES, NB_FORMULES, MENUS_EQUIPE, PRIX_EQUIPE, NB_EQUIPE, EQUIPE_OK, BOISSONS_EQUIPE_OK, PRIX_EXTRA, REMISE_EQUIPE, EXTRAS_NEUFS, CHOIX_MIDI, PLAFOND_MIDI, ZELTY: ZELTY_CATALOGUE } = vm.runInNewContext(src + ';({PRODUITS,RAYONS,BOUTIQUES,PLATS:PLATS_VENTE(),CARTE,AJOUT,FORMULES,NB_FORMULES,MENUS_EQUIPE,PRIX_EQUIPE,NB_EQUIPE,EQUIPE_OK,BOISSONS_EQUIPE_OK,PRIX_EXTRA,REMISE_EQUIPE,EXTRAS_NEUFS,CHOIX_MIDI,PLAFOND_MIDI,ZELTY:COMMANDES_ZELTY})', {}, { timeout: 2000 });
// MB_ZELTY=0 exists for the tests only
const ZELTY = env.MB_ZELTY === undefined ? ZELTY_CATALOGUE !== false : env.MB_ZELTY !== '0';
/* the add-on is on sale when its base dessert is, a team menu when all its dishes are */
const equipeDe = id => MENUS_EQUIPE.find(m => m.id === id);
const venteOk = (id, s) => (equipeDe(id)?.ids || [id === AJOUT.id ? AJOUT.base : id]).every(x => s.vendables.includes(x));
const remise = s => Number.isInteger(s.remiseEquipe) ? s.remiseEquipe : REMISE_EQUIPE;
const BASE_PRODUITS = [...EPICERIE, ...PLATS];
const RAYONS = [...RAYONS_EPICERIE, { id: 'trattoria', nom: 'MamaBoon Traiteur', sous: { ...Object.fromEntries(CARTE.map(x => [x.id, x.nom])), traiteur: 'Traiteur Gourmet', menus: 'Menus' } }];
/* opening days and hours: the starting values are in enseigne.mjs, the owner's own are set in Admin › Points de vente and applied each time the settings are read */
const HEURES = {}, JOURS = {}; for (const [b, p] of Object.entries(ENS.DEPART)) { HEURES[b] = p.heures; JOURS[b] = p.jours; }

/** The shop's products: the catalogue file overlaid with the admin's changes (s.produits[id]). */
const PHOTO = /^[0-9a-f]{24}\.(webp|jpg|png)$/;
/* the drinks, starters and desserts created in the back office can be picked in a team menu; no alcohol */
let extrasVus = ''; const majExtras = s => { const l = Object.entries(s.produits).filter(([id, p]) => p.nouveau && p.rayon === 'trattoria' && !p.masque && !s.fiches?.[id]?.alcool).map(([id, p]) => ({ id, nom: p.nom, sous: p.sous })), nom = id => s.produits[id]?.nom || BASE_PRODUITS.find(p => p.id === id)?.nom || id, midi = Object.entries(s.formulesMidi || {}).flatMap(([b, f]) => CHOIX_MIDI(f, b, nom)), k = JSON.stringify([l, midi]); if (k !== extrasVus) { extrasVus = k; EXTRAS_NEUFS(l, midi); } };
function produits(s, b = '', mode = 'retrait') { /* b: with this shop's own prices, on site or click & collect */
  const l = BASE_PRODUITS.map(p => ({ ...p, base: true, ...(s.produits[p.id] || {}), id: p.id }));
  for (const [id, p] of Object.entries(s.produits)) if (p.nouveau) l.push({ dessin: 'sachet', couleur: '#f7c934', ...p, id });
  majExtras(s); for (const e of MENUS_EQUIPE) if (e.neuf) l.push({ id: e.id, nom: e.nom, vn: '', desc: '', prix: 0, format: e.cat === 'b' ? '1 boisson' : e.cat === 'f' ? '1 repas' : '1 part', rayon: 'trattoria', sous: 'menus', plat: true, photo: '', dessin: 'bol', couleur: '#fffaf0', base: true });
  for (const p of l) if (Number.isFinite(s.prix[p.id])) p.prix = s.prix[p.id];
  if (b) TARIFS.appliquer(l, s, b, mode);
  for (const p of l) { const e = equipeDe(p.id); if (!e) continue; const c = e.ids.map(id => l.find(x => x.id === id)); p.masque = c.some(x => !x || x.masque); p.prix = PRIX_EXTRA(e, c.reduce((t, x) => t + (x ? x.prix : 0), 0), remise(s), c.find(x => x?.id === AJOUT.base)?.prix); if (e.cat === 'f' && (e.b !== b || !(p.prix > 0) || p.prix > PLAFOND_MIDI)) p.masque = true; /* a lunch formula belongs to one shop */ }
  return l;
}
/* ── storage ── */
class Err extends Error { constructor(status, message) { super(message); this.status = status; } }
const ecrire = (f, o) => { const t = `${f}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`; fs.writeFileSync(t, JSON.stringify(o, null, 1), { mode: 0o600 }); fs.renameSync(t, f); };
const F = path.join(DATA, 'settings.json');
/* newsletter: one file, private */
const FA = path.join(DATA, 'abonnes.json');
const abonnes = () => { try { return JSON.parse(fs.readFileSync(FA, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
/* customer feedback from the footer button (owner, 10 Dec 2026): private, read in Admin › Avis clients */
const FAV = path.join(DATA, 'avis.json');
const avisL = () => { try { return JSON.parse(fs.readFileSync(FAV, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
const DEFAUT = { vente: false, methodes: {}, keys: {}, paypalMode: 'sandbox', squareMode: 'sandbox', myposMode: 'sandbox', paygreenMode: 'sandbox', hubrise: { actif: false, boutiques: {} }, prix: {}, produits: {}, vendables: [], admin: {}, croisiere: { theme: 'azur', fond: '', bande: '', photos: {} }, v: 1 };
const CR_THEMES = ['azur', 'marine', 'lagon', 'coucher'], IMG_UP = /^\/api\/photos\/[0-9a-f]{24}\.(webp|jpg|png)$/;
const lireReglages = () => { try { return { ...structuredClone(DEFAUT), ...JSON.parse(fs.readFileSync(F, 'utf8')) }; } catch (e) { if (e.code === 'ENOENT') return structuredClone(DEFAUT); throw e; } };
/* the owner's own menu sections (owner, 1 Jan 2027: « Bouquet », « combo »): s.rubriques = [{ id: 'r-…', nom }], put after « Entrées » in the same lists as the menu file's sections, so every page that reads them follows */
const SOUS_T = RAYONS.find(r => r.id === 'trattoria').sous, SOUS_0 = Object.entries(SOUS_T), FIXES_T = ['traiteur', 'menus'], NOM_0 = new Map(CARTE.map(x => [x.id, x.nom])); let rubVues = '';
/* order of the sections (owner, 1 Jan 2027: « allow section to move up or down »): s.ordreRubriques, the deleted ones included so that they come back to their place; without it, the order the site always had.
   A section the saved order does not know goes after the one it follows by default */
const ORDRE_0 = process.env.MB_NOM ? SOUS_0.map(([c]) => c) : ['jour', 'boons', 'banhmi', 'coms', 'entrees', 'aussi', 'desserts', 'boissons'], LIBRES_0 = [...ORDRE_0, ...SOUS_0.map(([c]) => c).filter(c => !ORDRE_0.includes(c))].filter(c => !FIXES_T.includes(c) && SOUS_0.some(([k]) => k === c));
const ordreTout = s => { const M = [...(s.rubriques || []), ...(s.rubriquesOff || []).filter(r => r.mienne)].map(r => r.id), D = [...LIBRES_0]; D.splice(D.indexOf('entrees') + 1, 0, ...M); const R = [...new Set((s.ordreRubriques || []).filter(k => D.includes(k)))];
  D.forEach((k, i) => { if (R.includes(k)) return; const av = D.slice(0, i).reverse().find(x => R.includes(x)); R.splice(av === undefined ? 0 : R.indexOf(av) + 1, 0, k); }); return R; };
/* s.rubriquesNoms = { id: new name } for the menu file's sections; s.rubriquesOff = the deleted ones, kept to be put back. A deleted section stays in CARTE (the code looks it up), its dishes are hidden */
const majRubriques = s => { const L = s.rubriques || [], N = s.rubriquesNoms || {}, off = new Set((s.rubriquesOff || []).map(r => r.id)), k = JSON.stringify([L, N, [...off], s.ordreRubriques || 0]); if (k === rubVues) return s; rubVues = k; for (let i = CARTE.length - 1; i >= 0; i--) if (CARTE[i].rubrique) CARTE.splice(i, 1); else CARTE[i].nom = N[CARTE[i].id] || NOM_0.get(CARTE[i].id);
  CARTE.splice(CARTE.findIndex(x => x.id === 'entrees') + 1, 0, ...L.map(r => ({ id: r.id, nom: r.nom, vn: '', note: '', plats: [], rubrique: true })));
  const noms = { ...Object.fromEntries(SOUS_0.map(([c, v]) => [c, N[c] || v])), ...Object.fromEntries(L.map(r => [r.id, r.nom])) }; for (const c of Object.keys(SOUS_T)) delete SOUS_T[c]; for (const c of [...ordreTout(s), ...FIXES_T]) if (!off.has(c) && Object.hasOwn(noms, c)) SOUS_T[c] = noms[c]; return s; };
/* « Supprimer » on the menu page: off the site, the kiosk and the till at once, kept whole so that « Remettre » gives it back with its price, picture and allergens */
const copie = p => ({ nom: p.nom, vn: p.vn || '', desc: p.desc || '', nomEn: p.nomEn || '', descEn: p.descEn || '', format: p.format || '1 part', prix: p.prix, rayon: p.rayon, sous: p.sous, vegetal: !!p.vegetal, photo: p.photo || '', ...(p.base ? {} : { nouveau: true }) });
const jeter = (x, p, avec = '') => { x.produits[p.id] = { ...copie(p), masque: true, supprime: { m: !!p.masque, v: x.vendables.includes(p.id), ...(avec ? { avec } : {}) } }; delete x.prix[p.id]; x.vendables = x.vendables.filter(i => i !== p.id); };
const rouvrir = (x, id) => { const o = (x.rubriquesOff || []).find(r => r.id === id); if (!o) return; x.rubriquesOff = x.rubriquesOff.filter(r => r.id !== id); if (o.mienne) x.rubriques = [...(x.rubriques || []), { id, nom: o.nom }]; };
const remettre = (x, id) => { const { supprime: z, ...q } = x.produits[id]; x.produits[id] = { ...q, masque: z.m }; if (z.v && !x.vendables.includes(id)) x.vendables = [...x.vendables, id]; rouvrir(x, q.sous); };
const reglages = () => majRubriques(ENS.appliquer(lireReglages(), { HEURES, JOURS, BOUTIQUES }));
const sauver = fn => { const s = reglages(); fn(s); ecrire(F, s); return majRubriques(ENS.appliquer(s, { HEURES, JOURS, BOUTIQUES })); };
const ID = /^MB-\d{6}-[A-Z2-9]{6}$/;
const fichier = id => { if (!ID.test(id || '')) throw new Err(404, 'Commande introuvable'); return path.join(DATA, 'orders', id + '.json'); };
const lireCmd = id => { try { return JSON.parse(fs.readFileSync(fichier(id), 'utf8')); } catch (e) { if (e instanceof Err) throw e; throw new Err(404, 'Commande introuvable'); } };
/* after each save: e-mails and kitchen ticket that became due (cuisine.mjs) */
let apresCmd = () => {};
/* portions reserved by an order follow its life in one place: every save goes through here (30 Dec 2026) */
let suivreStock = () => {}, suivreIngredients = () => {}, poserCouts = () => {}; const VENTES_VIF = { n: Date.now() }; /* moves at each saved order: the Stock page knows at once that a sale came in */
const ecrireCmd = o => { suivreStock(o); suivreIngredients(o); TARIFS.poserTva(o); poserCouts(o); ecrire(fichier(o.id), o); VENTES_VIF.n++; apresCmd(o); };
const journal = (o, texte) => { (o.journal ||= []).push({ a: new Date().toISOString(), texte }); };

/* ── secrets ── */
const cle = crypto.createHash('sha256').update(SECRET + ':mamaboon-keys:v1').digest();
const chiffrer = t => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', cle, iv), e = Buffer.concat([c.update(t, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), e]).toString('base64'); };
const dechiffrer = b => { try { const u = Buffer.from(b, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', cle, u.subarray(0, 12)); d.setAuthTag(u.subarray(12, 28)); return Buffer.concat([d.update(u.subarray(28)), d.final()]).toString('utf8'); } catch { return ''; } };
const egal = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
const signer = t => crypto.createHmac('sha256', SECRET + ':session').update(t).digest('base64url');
const CHAMPS = { openai: ['apiKey'], anthropic: ['apiKey'], hubrise: ['clientId', 'clientSecret'], stancer: ['secretKey'], mypos: ['configPack'], square: ['accessToken', 'locationId'], stripe: ['secretKey', 'webhookSecret'], paypal: ['clientId', 'clientSecret'], mollie: ['apiKey'], paygreen: ['shopId', 'secretKey'] };
const OBLIG = { openai: ['apiKey'], anthropic: ['apiKey'], hubrise: ['clientId', 'clientSecret'], stancer: ['secretKey'], mypos: ['configPack'], square: ['accessToken', 'locationId'], stripe: ['secretKey'], paypal: ['clientId', 'clientSecret'], mollie: ['apiKey'], paygreen: ['shopId', 'secretKey'] };
const k = (p, f, s = reglages()) => s.keys[p]?.[f] ? dechiffrer(s.keys[p][f]) : '';
const configure = (p, s) => p === 'boutique' || OBLIG[p].every(f => k(p, f, s));
/* PayGreen first, our chosen gateway, then by cost (owner, 30 Dec 2026): the order of the admin cards and of the checkout */
const METHODES = ['paygreen', 'stancer', 'mypos', 'mollie', 'square', 'stripe', 'paypal', 'boutique'];
/* meal vouchers PayGreen really opens for us, read from their side at « Tester la connexion »: the site never promises one that is not open */
const titresEnLigne = s => methodesActives(s).includes('paygreen') ? (s.paygreenMoyens || []).filter(m => TITRES[m]) : [];
const modeTest = (p, s = reglages()) => p === 'stripe' ? !/^(sk|rk)_live_/.test(k('stripe', 'secretKey', s)) : p === 'paypal' ? s.paypalMode !== 'live' : p === 'stancer' ? !k('stancer', 'secretKey', s).startsWith('sprod_') : p === 'square' ? s.squareMode !== 'live' : p === 'mypos' ? s.myposMode !== 'live' : p === 'mollie' ? !k('mollie', 'apiKey', s).startsWith('live_') : p === 'paygreen' ? s.paygreenMode !== 'live' : false;
/* paying in the shop at pickup, without a deposit: back for the test period (owner, 19 Dec 2026), switch in Paiements */
const surPlace = s => s.paieBoutique !== false && !!s.methodes.boutique;
const methodesActives = s => METHODES.filter(m => s.methodes[m] && configure(m, s));
/* owner, 18-19 Dec 2026: cash at pickup is gone from the checkout (V1 V2 V3); Ticket Restaurant at pickup is secured by a 50 % card
   deposit paid at checkout, refunded when the customer pays at pickup, kept when the order is not collected (no free cancellation).
   Only while a card provider that charges the amount it is given is live (not myPOS: its page rereads the full order).
   Courier orders (price confirmed by the shop) and invoices are not concerned. */
const ACOMPTE_FOURN = ['stripe', 'mollie', 'paypal', 'square', 'stancer', 'paygreen'], ACOMPTE_PART = 0.5;
const fournisseurAcompte = s => { const l = methodesActives(s).filter(m => ACOMPTE_FOURN.includes(m)); return l.includes('stripe') ? 'stripe' : l[0] || null; };
const acompteDe = total => Math.min(total, Math.max(50, Math.ceil(total * ACOMPTE_PART)));
/* the deposit's own payment: one line, and the amount the provider has to confirm */
const paieAcompte = o => ({ ...o, total: o.acompte.cents, frais: 0, remise: undefined, lignes: [{ id: 'acompte', nom: o.langue === 'en' ? 'Deposit 50 %, refunded when you pay at pickup' : 'Acompte 50 %, remboursé quand vous payez au retrait', format: o.id, q: 1, cents: o.acompte.cents }] });
async function lancerAcompte(o, s, f) {
  o.acompte = { cents: acompteDe(o.total), fournisseur: f, statut: 'attente' }; o.statut = 'attente'; if (f === 'simu' || modeTest(f, s)) o.test = true; ecrireCmd(o);
  try { o.paiement = await FOURNISSEURS[f].creer(paieAcompte(o), s); journal(o, `Acompte de ${eur(o.acompte.cents)} € demandé (${f}), reste à payer au retrait`); ecrireCmd(o); return o; }
  catch (e) { console.error(o.id, f, e.detail || e.message); o.statut = 'annulee'; journal(o, 'Échec création acompte : ' + (e.detail || e.message)); ecrireCmd(o); throw e; }
}
/* refund the deposit through the provider; Stripe and the simulator are automatic, the others are flagged for the shop */
async function rembourserAcompte(o, s) {
  const a = o.acompte; if (!a || a.statut !== 'paye') return o;
  if (a.fournisseur === 'stripe') {
    const h = { authorization: 'Bearer ' + k('stripe', 'secretKey', s) }, ses = await appel(`${API.stripe}/v1/checkout/sessions/${encodeURIComponent(o.paiement.ref)}`, { headers: h });
    if (!ses.payment_intent) throw new Err(502, 'Stripe ne retrouve pas le paiement de l’acompte.');
    const r = await appel(API.stripe + '/v1/refunds', { method: 'POST', headers: { ...h, 'content-type': 'application/x-www-form-urlencoded', 'idempotency-key': o.id + '-acompte' }, body: new URLSearchParams({ payment_intent: ses.payment_intent, amount: String(a.cents), 'metadata[commande]': o.id }).toString() });
    a.statut = 'rembourse'; a.remboursement = r.id; journal(o, `Acompte de ${eur(a.cents)} € remboursé par Stripe`);
  } else if (a.fournisseur === 'simu') { a.statut = 'rembourse'; journal(o, 'Acompte remboursé (simulateur)'); }
  else { a.statut = 'a_rembourser'; journal(o, `Acompte de ${eur(a.cents)} € à rembourser dans ${a.fournisseur}`); }
  a.rembourseLe = new Date().toISOString(); return o;
}
const cents = n => Math.round(n * 100);
const eur = c => (c / 100).toFixed(2);

/* ── providers ── */
async function appel(url, opt = {}) {
  let r; try { r = await fetch(url, { ...opt, signal: AbortSignal.timeout(15000), redirect: 'error' }); } catch { throw new Err(502, 'Le service de paiement ne répond pas. Réessayez dans un instant.'); }
  const b = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Err(502, 'Le service de paiement a refusé la demande.'); e.detail = b?.error?.message || b?.error_description || b?.detail || b?.message || `HTTP ${r.status}`; throw e; }
  return b;
}
const json = (token, body, extra = {}) => ({ method: body === undefined ? 'GET' : 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
const retour = o => `${o.site || BASE}/commande.html?id=${o.id}&k=${o.jeton}`;
const papi = s => API.paypal[s.paypalMode === 'live' ? 'live' : 'sandbox'];
async function jetonPaypal(s) {
  const b = await appel(papi(s) + '/v1/oauth2/token', { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from(`${k('paypal', 'clientId', s)}:${k('paypal', 'clientSecret', s)}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  return b.access_token;
}
const urlSure = u => { const x = new URL(u); if (x.protocol !== 'https:' && SECURE) throw new Err(502, 'Adresse de paiement invalide'); return x.href; };

/* Stancer: HTTP Basic, the key is the user name */
const stancer = (s, chemin, corps, extra = {}) => appel(API.stancer + chemin, { method: corps ? 'POST' : 'GET', headers: { authorization: 'Basic ' + Buffer.from(k('stancer', 'secretKey', s) + ':').toString('base64'), 'content-type': 'application/json', ...extra }, body: corps ? JSON.stringify(corps) : undefined });
/* Square */
const square = (s, chemin, corps) => appel(API.square[s.squareMode === 'live' ? 'live' : 'sandbox'] + chemin, json(k('square', 'accessToken', s), corps, { 'square-version': '2026-11-18' }));
/* myPOS: values joined with "-", base64, RSA-SHA256 (as in the official SDK) */
const pack = t => { try { const o = JSON.parse(Buffer.from(t, 'base64').toString('utf8')); for (const c of ['sid', 'cn', 'pk', 'pc', 'idx']) if (o[c] === undefined || o[c] === '') return null; crypto.createPrivateKey(o.pk); crypto.createPublicKey(o.pc); return o; } catch { return null; } };
const b64joint = v => Buffer.from(Buffer.from(v.join('-'), 'utf8').toString('base64'));
const plat = o => Object.values(o).flatMap(v => v && typeof v === 'object' ? plat(v) : [v === null ? '' : v === true ? '1' : v === false ? '' : String(v)]);
const signerMypos = (l, c) => [...l, ['Signature', crypto.sign('sha256', b64joint(l.map(x => String(x[1]))), c.pk).toString('base64')]];
const urlMypos = s => API.mypos[s.myposMode === 'live' ? 'live' : 'sandbox'];
const cfgMypos = s => { const c = pack(k('mypos', 'configPack', s)); if (!c) throw new Err(502, 'Configuration myPOS illisible.'); return c; };
const teteMypos = (m, c) => [['IPCmethod', m], ['IPCVersion', '1.4'], ['IPCLanguage', 'FR'], ['SID', c.sid], ['WalletNumber', c.cn], ['KeyIndex', c.idx]];
async function statutMypos(id, s) {
  const c = cfgMypos(s), l = signerMypos([...teteMypos('IPCGetPaymentStatus', c), ['OrderID', id], ['OutputFormat', 'JSON']], c);
  const b = await appel(urlMypos(s), { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(l).toString() });
  const cleSig = Object.keys(b).find(x => x.toLowerCase() === 'signature'), sig = cleSig && b[cleSig]; if (cleSig) delete b[cleSig];
  const ok = typeof sig === 'string' && crypto.verify('sha256', b64joint(plat(b)), c.pc, Buffer.from(sig, 'base64'));
  return { ok, b };
}
function formulaireMypos(o, s) {
  const c = cfgMypos(s), val = x => String(x).replace(/[<>]/g, '');
  const l = signerMypos([...teteMypos('IPCPurchase', c), ['Amount', eur(o.total)], ['Currency', 'EUR'], ['OrderID', o.id], ['URL_OK', retour(o)], ['URL_Cancel', (o.site || BASE) + '/panier.html?annule=1'], ['URL_Notify', BASE + '/api/pay/mypos/webhook'], ['CardTokenRequest', '0'], ['PaymentParametersRequired', '3'], ['PaymentMethod', '1'], ['CartItems', '1'], ['Article_1', val(ENS.marque() + ' ' + o.id)], ['Quantity_1', '1'], ['Price_1', eur(o.total)], ['Currency_1', 'EUR'], ['Amount_1', eur(o.total)]], c);
  const e = v => String(v).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
  return `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Paiement</title><body><form id="p" method="post" action="${e(urlMypos(s))}">${l.map(([n, v]) => `<input type="hidden" name="${n}" value="${e(v)}">`).join('')}<button>Continuer vers le paiement / Continue to payment</button></form><script src="/js/soumettre.js"></script></body></html>`;
}

const FOURNISSEURS = {
  stancer: {
    async creer(o, s) {
      const b = await stancer(s, '/v2/payment_intents/', { amount: o.total, currency: 'eur', description: `${ENS.marque()} ${o.id}`, order_id: o.id, unique_id: o.id, methods_allowed: ['card'], return_url: retour(o) }, { 'idempotency-key': o.id });
      return { ref: b.id, url: urlSure(b.url) };
    },
    async paye(o, s) {
      const b = await stancer(s, '/v2/payment_intents/' + encodeURIComponent(o.paiement.ref));
      if (b.order_id !== o.id || b.amount !== o.total || b.currency !== 'eur') return false;
      if (b.status === 'captured') return true;
      const pid = typeof b.payment === 'string' ? b.payment : b.payment?.id; if (!pid) return false;
      const x = await stancer(s, '/v2/payments/' + encodeURIComponent(pid));
      return x.amount === o.total && ['to_capture', 'capture_sent', 'captured'].includes(x.status);
    },
    async test(s) {
      const r = await fetch(API.stancer + '/v2/payment_intents/pi_' + 'A'.repeat(24), { headers: { authorization: 'Basic ' + Buffer.from(k('stancer', 'secretKey', s) + ':').toString('base64') }, signal: AbortSignal.timeout(15000) });
      if (r.status !== 404) throw new Err(502, r.status === 401 || r.status === 403 ? 'Stancer refuse cette clé.' : 'Réponse inattendue de Stancer : ' + r.status);
      return `Clé acceptée par Stancer (${modeTest('stancer', s) ? 'mode test' : 'mode réel'})`;
    }
  },
  square: {
    async creer(o, s) {
      const b = await square(s, '/v2/online-checkout/payment-links', { idempotency_key: o.id, order: { location_id: k('square', 'locationId', s), reference_id: o.id, line_items: lignesPaie(o).map(l => ({ name: `${l.nom} (${l.format})`, quantity: String(l.q), base_price_money: { amount: l.cents, currency: 'EUR' } })) }, checkout_options: { redirect_url: retour(o) }, payment_note: o.id });
      if (!b.payment_link?.order_id) throw new Err(502, 'Square n’a pas renvoyé de page de paiement.');
      return { ref: b.payment_link.order_id, url: urlSure(b.payment_link.url) };
    },
    async paye(o, s) {
      const x = (await square(s, '/v2/orders/' + encodeURIComponent(o.paiement.ref))).order;
      if (!x || x.reference_id !== o.id || x.total_money?.amount !== o.total || x.total_money?.currency !== 'EUR' || !['OPEN', 'COMPLETED'].includes(x.state)) return false;
      const t = x.tenders || [];
      return t.length > 0 && x.net_amount_due_money?.amount === 0 && t.reduce((n, y) => n + (y.amount_money?.currency === 'EUR' ? y.amount_money.amount : 0), 0) >= o.total;
    },
    async test(s) { const l = (await square(s, '/v2/locations/' + encodeURIComponent(k('square', 'locationId', s)))).location; if (l?.currency !== 'EUR') throw new Err(502, 'Cet établissement Square n’est pas en euros.'); return `Connecté à Square, ${l.name} (${s.squareMode === 'live' ? 'mode réel' : 'bac à sable'})`; }
  },
  mypos: {
    async creer(o, s) { cfgMypos(s); return { ref: o.id, url: `${BASE}/api/pay/mypos/start?id=${o.id}&k=${o.jeton}` }; },
    async paye(o, s) { const { ok, b } = await statutMypos(o.id, s); return ok && String(b.Status) === '0' && String(b.PaymentStatus) === '1' && b.OrderID === o.id && b.Currency === 'EUR' && cents(Number(b.Amount)) === o.total; },
    async test(s) { const { ok, b } = await statutMypos('MB-000000-TESTAA', s); if (!ok) throw new Err(502, 'myPOS a répondu, mais sa signature n’a pas été reconnue' + (b.StatusMsg ? ' : ' + b.StatusMsg : '.')); return `Connecté à myPOS (${s.myposMode === 'live' ? 'mode réel' : 'bac à sable'})`; }
  },
  stripe: {
    async creer(o, s) {
      const f = new URLSearchParams({ mode: 'payment', client_reference_id: o.id, ...(o.client.email ? { customer_email: o.client.email } : {}), success_url: retour(o), cancel_url: (o.site || BASE) + '/panier.html?annule=1', locale: o.langue, 'metadata[commande]': o.id, 'payment_intent_data[metadata][commande]': o.id, 'payment_intent_data[description]': `${ENS.marque()} ${o.id}` });
      lignesPaie(o).forEach((l, i) => { const p = `line_items[${i}]`; f.set(`${p}[price_data][currency]`, 'eur'); f.set(`${p}[price_data][unit_amount]`, l.cents); f.set(`${p}[price_data][product_data][name]`, `${l.nom} (${l.format})`); f.set(`${p}[quantity]`, l.q); });
      const b = await appel(API.stripe + '/v1/checkout/sessions', { method: 'POST', headers: { authorization: 'Bearer ' + k('stripe', 'secretKey', s), 'content-type': 'application/x-www-form-urlencoded', 'idempotency-key': o.id }, body: f.toString() });
      return { ref: b.id, url: urlSure(b.url) };
    },
    async paye(o, s) {
      const b = await appel(`${API.stripe}/v1/checkout/sessions/${encodeURIComponent(o.paiement.ref)}`, { headers: { authorization: 'Bearer ' + k('stripe', 'secretKey', s) } });
      return b.payment_status === 'paid' && b.client_reference_id === o.id && b.amount_total === o.total && b.currency === 'eur';
    },
    async test(s) { const b = await appel(API.stripe + '/v1/balance', { headers: { authorization: 'Bearer ' + k('stripe', 'secretKey', s) } }); return b.livemode ? 'Connecté à Stripe (mode réel)' : 'Connecté à Stripe (mode test)'; }
  },
  paypal: {
    async creer(o, s) {
      const t = await jetonPaypal(s);
      const b = await appel(papi(s) + '/v2/checkout/orders', json(t, { intent: 'CAPTURE', purchase_units: [{ reference_id: o.id, custom_id: o.id, description: `${ENS.marque()} ${o.id}`, amount: { currency_code: 'EUR', value: eur(o.total) } }], payment_source: { paypal: { experience_context: { brand_name: ENS.marque(), locale: o.langue === 'en' ? 'en-GB' : 'fr-FR', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW', return_url: retour(o), cancel_url: (o.site || BASE) + '/panier.html?annule=1' } } } }, { 'paypal-request-id': o.id }));
      const l = (b.links || []).find(x => x.rel === 'payer-action' || x.rel === 'approve'); if (!l) throw new Err(502, 'PayPal n’a pas renvoyé de page de paiement.');
      return { ref: b.id, url: urlSure(l.href) };
    },
    async paye(o, s) {
      const t = await jetonPaypal(s), u = `${papi(s)}/v2/checkout/orders/${encodeURIComponent(o.paiement.ref)}`;
      let b = await appel(u, json(t));
      const pu0 = b.purchase_units?.[0];
      if (b.status === 'APPROVED' && pu0?.custom_id === o.id && pu0?.amount?.value === eur(o.total) && pu0?.amount?.currency_code === 'EUR') { await appel(u + '/capture', json(t, {}, { 'paypal-request-id': o.id + '-c' })); b = await appel(u, json(t)); }
      const pu = b.purchase_units?.[0], c = pu?.payments?.captures?.[0];
      return b.status === 'COMPLETED' && pu?.custom_id === o.id && c?.status === 'COMPLETED' && c.amount?.value === eur(o.total) && c.amount?.currency_code === 'EUR';
    },
    async test(s) { await jetonPaypal(s); return `Connecté à PayPal (${s.paypalMode === 'live' ? 'mode réel' : 'bac à sable'})`; }
  },
  mollie: {
    async creer(o, s) {
      const b = await appel(API.mollie + '/v2/payments', json(k('mollie', 'apiKey', s), { amount: { currency: 'EUR', value: eur(o.total) }, description: `${ENS.marque()} ${o.id}`, redirectUrl: retour(o), ...(SECURE ? { webhookUrl: BASE + '/api/pay/mollie/webhook' } : {}), metadata: { commande: o.id }, locale: o.langue === 'en' ? 'en_GB' : 'fr_FR' }, { 'idempotency-key': o.id + (o.essais ? '-' + o.essais : '') }));
      return { ref: b.id, url: urlSure(b._links?.checkout?.href) };
    },
    async paye(o, s) { const b = await appel(`${API.mollie}/v2/payments/${encodeURIComponent(o.paiement.ref)}`, json(k('mollie', 'apiKey', s))); return b.status === 'paid' && b.metadata?.commande === o.id && b.amount?.value === eur(o.total) && b.amount?.currency === 'EUR'; },
    async test(s) { const b = await appel(API.mollie + '/v2/methods', json(k('mollie', 'apiKey', s))); return `Connecté à Mollie (${modeTest('mollie', s) ? 'mode test' : 'mode réel'}), ${b.count ?? 0} moyen(s) de paiement actif(s)`; }
  }
};
/* V2: payment simulator for an admin's test orders (see v2.mjs) */
FOURNISSEURS.simu = SIMU(BASE);
FOURNISSEURS.paygreen = paygreen({ appel, json, k, retour, urlSure, marque: () => ENS.marque(), BASE, SECURE, API: env.MB_PAYGREEN_API });
/* a failed Mollie payment is closed for good: a new one is made only once Mollie says the old one is dead */
FOURNISSEURS.mollie.relancer = async (o, s) => { const b = await appel(`${API.mollie}/v2/payments/${encodeURIComponent(o.paiement.ref)}`, json(k('mollie', 'apiKey', s))); return ['failed', 'canceled', 'expired'].includes(b.status) ? FOURNISSEURS.mollie.creer({ ...o, essais: (o.essais || 0) + 1 }, s) : null; };
/* V2 delivery fee: its own line on the provider's page, so the amounts always add up */
/* member bonus: providers take no negative line, so the page shows one line with the net total */
const lignesPaie = o => o.remiseGroupe ? [{ id: 'commande', nom: o.langue === 'en' ? 'MamaBoon order' : 'Commande MamaBoon', format: `${o.id}, ${o.langue === 'en' ? 'group discount deducted' : 'remise de groupe déduite'}`, q: 1, cents: o.total }] : o.remise ? [{ id: 'commande', nom: o.langue === 'en' ? 'MamaBoon order' : 'Commande MamaBoon', format: `${o.id}, ${o.remise.caisse ? o.langue === 'en' ? 'discount' : 'remise' : o.langue === 'en' ? 'member bonus' : 'bonus membre'} ${pctTxt(o.remise.pct)} ${o.langue === 'en' ? 'deducted' : 'déduit'}`, q: 1, cents: o.total }] : o.frais ? [...o.lignes, { id: 'livraison', nom: 'Livraison', format: o.livraison?.zone || 'MamaBoon', q: 1, cents: o.frais }] : o.lignes;

/* ── HubRise: sends a paid order to the shop's Zelty till (HubRise "Zelty Bridge") ── */
const HUB = { api: env.MB_HUBRISE_API || 'https://api.hubrise.com/v1', auth: env.MB_HUBRISE_AUTH || 'https://manager.hubrise.com/oauth2/v1' };
async function hub(jeton, chemin, corps) {
  let r; try { r = await fetch(HUB.api + chemin, { method: corps ? 'POST' : 'GET', headers: { 'x-access-token': jeton, ...(corps ? { 'content-type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(15000), redirect: 'error' }); }
  catch { const e = new Err(502, 'HubRise ne répond pas.'); e.reessayer = true; throw e; }
  const b = await r.json().catch(() => null);
  if (!r.ok) { const e = new Err(502, 'HubRise : ' + [b?.message || 'erreur ' + r.status, ...(b?.errors || []).map(x => x.field + ' ' + x.message)].join(', ').slice(0, 300)); e.reessayer = r.status === 429 || r.status >= 500; throw e; }
  return b;
}
const basicHub = s => 'Basic ' + Buffer.from(k('hubrise', 'clientId', s) + ':' + k('hubrise', 'clientSecret', s)).toString('base64');
const jetonHub = (bt, s) => { const c = s.hubrise.boutiques[bt]; return c?.jeton ? dechiffrer(c.jeton) : ''; };
/** Paris wall time to ISO 8601 with its real offset (summer or winter). */
function isoParis(date, heure) {
  for (const d of ['+01:00', '+02:00']) { const t = new Date(`${date}T${heure}:00${d}`); if (t.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }) === heure) return `${date}T${heure}:00${d}`; }
  throw new Err(500, 'Heure invalide');
}
const NOMS_PAIE = { stancer: 'Stancer', mypos: 'myPOS', square: 'Square', stripe: 'Stripe', paypal: 'PayPal', mollie: 'Mollie', paygreen: 'PayGreen' };
function corpsHub(o, s) {
  const c = s.hubrise.boutiques[o.boutique] || {}, refs = c.refs || {}, sans = o.lignes.filter(l => !refs[l.id]).map(l => l.nom);
  if (sans.length) throw new Err(409, 'Code Zelty manquant : ' + sans.join(', ').slice(0, 250));
  const m = x => eur(x) + ' EUR';
  return { status: 'new', service_type: o.livraison ? 'delivery' : 'collection', channel: ENS.marque(), ref: o.id, private_ref: o.id, expected_time: isoParis(o.date, o.heure), ...(o.note || o.titreResto || o.coursier ? { customer_notes: [o.coursier && `Livraison par ${LIVREURS[o.suivi?.livreur] || 'coursier'}.`, o.titreResto && 'Paiement au retrait en Ticket Restaurant.', o.note].filter(Boolean).join(' ') } : {}),
    items: o.lignes.map((l, i) => ({ private_ref: `${o.id}-${i + 1}`, product_name: l.nom, sku_ref: refs[l.id], price: m(l.cents), quantity: String(l.q) })),
    /* unpaid orders carry no payment: a payment would close the sale in Zelty */
    ...(o.payeLe && NOMS_PAIE[o.methode] ? { payments: [{ name: NOMS_PAIE[o.methode], amount: m(o.total), ...(c.refPaiement ? { ref: c.refPaiement } : {}) }] } : {}),
    ...(o.remise || o.remiseGroupe ? { discounts: [...(o.remise ? [{ name: (o.remise.points ? 'Points Club ' : o.remise.caisse ? 'Remise ' : 'Bonus membre ') + pctTxt(o.remise.pct), ref: o.remise.caisse ? 'REMISE' : 'MEMBRE', price_off: m(o.remise.cents) }] : []), ...(o.remiseGroupe ? [{ name: 'Remise de groupe ' + o.remiseGroupe.code, ref: 'GROUPE', price_off: m(o.remiseGroupe.cents) }] : [])] } : {}),
    ...(o.frais ? { charges: [{ type: 'delivery', name: 'Livraison', price: m(o.frais) }] } : {}),
    customer: { last_name: o.client.nom, email: o.client.email, phone: o.client.tel, ...(o.livraison ? { address_1: o.livraison.rue, postal_code: o.livraison.code, city: o.livraison.ville, country: 'FR', ...(o.livraison.acces ? { delivery_notes: o.livraison.acces } : {}) } : {}) } };
}
const envois = new Map();
const marquer = (id, envoi, texte) => { const o = lireCmd(id); o.envoi = { ...envoi, a: new Date().toISOString() }; journal(o, texte); ecrireCmd(o); return o; };
/** Never sends twice: one run at a time, and HubRise is asked for our own reference before each try. */
function envoyerZelty(id) {
  if (envois.has(id)) return envois.get(id);
  const p = (async () => {
    const o = lireCmd(id), s = reglages(), j = jetonHub(o.boutique, s);
    if (o.envoi?.etat === 'ok') return o;
    if (o.test) return marquer(id, { etat: 'non' }, 'Paiement de test : non envoyée à Zelty');
    if (o.statut === 'annulee') return o;
    if (!j) return marquer(id, { etat: 'erreur', message: 'Boutique non reliée à HubRise' }, 'Zelty : boutique non reliée');
    let dernier;
    for (let n = 0; n < 3; n++) {
      if (n) await new Promise(r => setTimeout(r, Number(env.MB_HUBRISE_ATTENTE || 5000) * n));
      try {
        const corps = corpsHub(lireCmd(id), s), vus = await hub(j, '/location/orders?private_ref=' + encodeURIComponent(id));
        const deja = Array.isArray(vus) && vus.find(x => x.private_ref === id), r = deja || await hub(j, '/location/orders', corps);
        return marquer(id, { etat: 'ok', hubrise: String(r?.id || '').slice(0, 60) }, 'Envoyée à Zelty par HubRise');
      } catch (e) { dernier = e; if (!e.reessayer) break; }
    }
    console.error(id, 'hubrise', dernier.message);
    return marquer(id, { etat: 'erreur', message: dernier.message }, 'Zelty : ' + dernier.message);
  })().finally(() => envois.delete(id));
  envois.set(id, p); return p;
}
const envoiAuto = (o, s) => { if (s.hubrise.actif && o.payeLe && o.statut === 'payee' && !o.envoi) envoyerZelty(o.id).catch(e => console.error(o.id, e.message)); };

/** Ask the provider whether an order is paid. Safe to call many times. */
const enCours = new Map(), vu = new Map();
async function verifier(id, force = false) {
  const o = lireCmd(id);
  if (o.qr) return CUISINE.qr.verifier(id, force); /* paid at the counter with the QR code */
  const fo = o.acompte ? o.acompte.fournisseur : o.methode;
  if (o.payeLe || !o.paiement?.ref || !FOURNISSEURS[fo] || (o.acompte && o.acompte.statut !== 'attente')) return o;
  if (!force && Date.now() - (vu.get(id) || 0) < 3000) return o;
  if (enCours.has(id)) return enCours.get(id);
  vu.set(id, Date.now()); if (vu.size > 5000) vu.clear();
  const p = (async () => {
    const ok = await FOURNISSEURS[fo].paye(o.acompte ? paieAcompte(o) : o, reglages());
    const n = lireCmd(id);
    /* deposit paid: the order is confirmed, the rest is paid at pickup */
    if (ok && n.acompte) { if (n.acompte.statut === 'attente') { n.acompte.statut = 'paye'; n.acompte.payeLe = new Date().toISOString(); journal(n, `Acompte de ${eur(n.acompte.cents)} € payé (${fo}), reste à payer au retrait`); if (n.statut === 'attente') n.statut = 'a_payer'; ecrireCmd(n); } return n; }
    if (ok && !n.payeLe) { n.payeLe = new Date().toISOString(); journal(n, n.statut === 'annulee' ? 'Payée APRÈS annulation : à rembourser' : 'Paiement confirmé par ' + n.methode); if (n.statut === 'attente') n.statut = 'payee'; ecrireCmd(n); envoiAuto(n, reglages()); }
    return n;
  })().finally(() => enCours.delete(id));
  enCours.set(id, p); return p;
}

/* ── validation ── */
const texte = (v, max, nom, oblig = true) => { const t = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : ''; if (oblig && !t) throw new Err(400, `${nom} : à remplir`); if (t.length > max) throw new Err(400, `${nom} : trop long`); return t; };
/* the basket check, shared by the V1 and V2 checkouts: prices and availability come from the server */
/* promo: only the V3 checkout and the counter sell « Last Minute Promotion » lines (owner, 24 Dec 2026) */
function validerPanier(b, s, promo = false) {
  if (!b.items || typeof b.items !== 'object' || Array.isArray(b.items)) throw new Err(400, 'Votre panier est vide.');
  const entrees = Object.entries(b.items); if (!entrees.length || entrees.length > 60) throw new Err(400, 'Votre panier est vide.');
  const mode = TARIFS.modeDe(b), bt = Object.hasOwn(JOURS, b.boutique || '') ? b.boutique : '', liste = produits(s, bt, mode), tva = p => TARIFS.tvaLigne(s, bt, (equipeDe(p.id)?.ids || [p.id]).map(id => liste.find(x => x.id === id) || p), mode);
  const lignes = entrees.map(([id, q]) => {
    if (/^lm-/.test(id)) { if (!promo) throw new Err(409, 'Les plats Last Minute Promotion ne se commandent pas ici. Retirez-les du panier.'); const l = PROMOS.ligne(id, q, b.boutique); return { ...l, ...tva(liste.find(x => x.id === l.id) || l), ...(LEGAL.alcool(s, l.id, l.nom) ? { alcool: true } : {}) }; }
    const p = liste.find(x => x.id === id);
    if (!p || p.masque || !venteOk(id, s)) throw new Err(409, `Plus en vente : ${p ? p.nom : 'un article'}. Retirez-le du panier.`);
    if (!Number.isInteger(q) || q < 1 || q > 99) throw new Err(400, 'Quantité invalide.');
    return { id, nom: p.nom, format: p.format, q, cents: cents(p.prix), ...CODES.indice(b.menus, id), ...tva(p), ...(LEGAL.alcool(s, id, p.nom) ? { alcool: true } : {}) };
  });
  if ((b.items[AJOUT.id] || 0) > NB_FORMULES(b.items)) throw new Err(409, 'Le dessert au prix formule : un par formule. Corrigez le panier.');
  if (!EQUIPE_OK(NB_EQUIPE(b.items))) throw new Err(409, 'Les menus équipe se commandent pour 4, 6, 8 ou 10 personnes.');
  if (!BOISSONS_EQUIPE_OK(b.items)) throw new Err(409, 'Menu équipe : une boisson, une entrée et un dessert par personne au maximum.');
  return lignes;
}
function nouvelleCommande(b, s, viaCoursier = false, membre = null) {
  if (!s.vente) throw new Err(403, 'La vente en ligne n’est pas encore ouverte.');
  /* Ticket Restaurant (owner, 14 Dec 2026): an order paid at pickup, with the voucher announced to the shop */
  const titreResto = b.methode === 'ticket', mix = b.methode === 'mixte'; if (mix && viaCoursier) throw new Err(400, 'Ce paiement n’est pas possible pour une livraison.'); if (titreResto || mix) b = { ...b, methode: 'boutique' };
  if (b.methode === 'boutique' && !viaCoursier && !titreResto && !surPlace(s)) throw new Err(400, 'Le paiement en espèces au retrait n’est plus proposé : payez par carte ou en Ticket Restaurant.');
  if (titreResto && !viaCoursier && !fournisseurAcompte(s) && !surPlace(s)) throw new Err(400, 'Le Ticket Restaurant papier au retrait ouvre bientôt, avec le paiement par carte (acompte de 50 %).');
  if (!methodesActives(s).includes(b.methode)) throw new Err(400, 'Choisissez un moyen de paiement.');
  if (!Object.hasOwn(JOURS, b.boutique)) throw new Err(400, 'Choisissez une boutique.');
  { const x = ENS.refus(s, b.boutique, viaCoursier ? 'livraison' : b.service === 'place' ? 'place' : 'retrait'); if (x) throw new Err(409, x); }
  if (b.cgv !== true) throw new Err(400, 'Acceptez les conditions de vente.');
  const lignes = validerPanier(b, s); LEGAL.exigerMajeur(lignes, b, Err);
  { const R = s.v2?.boutiques?.[b.boutique]?.indispo || [], hors = lignes.filter(l => (equipeDe(l.id)?.ids || [l.id, ...(l.id === AJOUT.id ? [AJOUT.base] : [])]).some(id => R.includes(id))); /* sold out at this shop: V1 and V4 too (25 Dec 2026) */
    if (hors.length) throw new Err(409, `Indisponible à ${BOUTIQUES[b.boutique].nom} : ${hors.map(l => l.nom).join(', ')}. Retirez-le du panier.`); }
  const brut = lignes.reduce((t, l) => t + l.cents * l.q, 0), bonus = BONUS.remise(membre, brut), total = brut - (bonus?.cents || 0);
  if (Number.isInteger(b.total) && b.total !== total) throw new Err(409, 'Un prix a changé. Rechargez la page pour voir le nouveau total.');
  if (total < 50 || total > 100000) throw new Err(400, 'Montant de commande non accepté en ligne.');
  const mixte = mix ? lireMixte(b.mixte, total, Err) : null, nom = texte(b.nom, 80, 'Nom'), email = texte(b.email, 120, 'E-mail'), tel = texte(b.tel, 25, 'Téléphone'), note = texte(b.note, 300, 'Message', false);
  /* company and address, optional (owner, 7 Dec 2026) */
  const societe = texte(b.societe, 100, 'Entreprise', false), adresse = texte(b.adresse, 200, 'Adresse', false);
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) throw new Err(400, 'E-mail invalide.');
  if (!/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) throw new Err(400, 'Choisissez un jour de retrait.');
  const j = new Date(b.date + 'T12:00:00Z'), auj = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }) + 'T12:00:00Z'), ecart = Math.round((j - auj) / 864e5);
  if (Number.isNaN(+j) || j.toISOString().slice(0, 10) !== b.date || ecart < 1 || ecart > 21) throw new Err(400, 'Choisissez un jour de retrait entre demain et dans trois semaines.');
  if (!JOURS[b.boutique].includes(j.getUTCDay()) || ENS.ferme(s, b.boutique, b.date)) throw new Err(400, 'La boutique est fermée ce jour-là.');
  if (!/^([01]\d|2[0-3]):(00|15|30|45)$/.test(b.heure || '') || !ENS.heuresLe(HEURES, b.boutique, b.date).some(([x, y]) => { const [h, mi] = y.split(':').map(Number), f = h * 60 + mi - ENS.AVANT_FERMETURE; return b.heure >= x && b.heure <= `${String(Math.floor(f / 60)).padStart(2, '0')}:${String(f % 60).padStart(2, '0')}`; })) throw new Err(400, 'Choisissez une heure de retrait pendant l’ouverture, au plus tard 15 minutes avant la fermeture.');
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = [...crypto.randomBytes(6)].map(x => A[x % 32]).join('');
  const d = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).replace(/-/g, '').slice(2);
  return { id: `MB-${d}-${code}`, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: new Date().toISOString(), statut: b.methode === 'boutique' ? 'a_payer' : 'attente', methode: b.methode, ...(titreResto ? { titreResto } : {}), ...(mixte ? { mixte } : {}), test: modeTest(b.methode, s), langue: b.langue === 'en' ? 'en' : 'fr', source: typeof b.source === 'string' && /^[a-z0-9._-]{1,40}$/.test(b.source) ? b.source : 'direct', boutique: b.boutique, date: b.date, heure: b.heure, ...(!viaCoursier && b.service === 'place' ? { service: 'place' } : {}), client: { nom, email, tel, ...(societe ? { societe } : {}), ...(adresse ? { adresse } : {}) }, note, lignes, ...(bonus ? { remise: bonus } : {}), total, journal: [] };
}
const vuePublique = o => ({ id: o.id, ...(o.num ? { num: o.num, appel: nomCourt(o), ...CODES.vueCodes(o) } : {}), statut: o.statut, payee: !!o.payeLe, methode: o.methode, ...(o.titreResto ? { titreResto: true } : {}), ...(o.mixte ? { mixte: partsMixte(o) } : {}), ...(o.acompte ? { acompte: { cents: o.acompte.cents, statut: o.acompte.statut } } : {}), test: o.test, boutique: BOUTIQUES[o.boutique].nom, adresse: BOUTIQUES[o.boutique].adresse, date: o.date, heure: o.heure, lignes: o.lignes, ...(o.remise ? { remise: o.remise } : {}), ...(o.remiseGroupe ? { remiseGroupe: o.remiseGroupe } : {}), total: o.total, ...(o.v2 ? { v2: true, mode: o.mode, frais: o.frais, suivi: o.suivi, ...(o.coursier ? { coursier: { nom: LIVREURS[o.suivi?.livreur] || LIVREURS[o.coursier.livreur], confirme: o.coursier.confirme, ...(o.coursier.prixFixe ? { prixFixe: true } : {}) } } : {}), ...(o.groupe ? { groupe: { code: o.groupe.code, ord: o.groupe.ord, confirme: o.groupe.confirme } } : {}), boutiqueId: o.boutique, client: { nom: o.client.nom, adresse: o.client.adresse || '' } } : {}) });
const toutes = () => fs.readdirSync(path.join(DATA, 'orders')).filter(f => ID.test(f.slice(0, -5)) && f.endsWith('.json')).map(f => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'orders', f), 'utf8')); } catch { return null; } }).filter(Boolean).sort((a, b) => b.creeLe.localeCompare(a.creeLe));

/* ── admin session ── */
const scrypt = (m, sel) => new Promise((ok, ko) => crypto.scrypt(m, sel, 64, { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }, (e, d) => e ? ko(e) : ok(d.toString('base64'))));
const cookieDe = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${SECURE ? '; Secure' : ''}`;
/* user accounts (owner, 3 Dec 2026): a login name + password per person, and the admin tabs each one may open.
   "admin" has every tab and manages the accounts. The first account is admin / dzien (owner's choice), flagged to be changed. */
const SECTIONS = ['site', 'pilotage', 'commandes', 'stock', 'atelier', 'equipe', 'ventes', 'compta', 'catalogue', 'croisiere', 'franchise', 'inscrits', 'avis', 'paiements', 'zelty', 'boutique', 'appcaisse'];
/* « Caissier » (owner, 19 Dec 2026): the counter and kitchen apps only, never the administration */
const caissier = u => !!u && u.role !== 'admin' && (u.sections || []).length === 1 && u.sections[0] === 'appcaisse';
const NOM_U = /^[a-z0-9][a-z0-9._-]{1,29}$/;
async function comptes(s) {
  if ((s.utilisateurs || []).length) return s.utilisateurs;
  const sel = crypto.randomBytes(16).toString('base64'), hash = await scrypt('dzien', sel);
  return sauver(x => { if (!(x.utilisateurs || []).length) x.utilisateurs = [{ id: 'admin', nom: 'admin', sel, hash, role: 'admin', sections: SECTIONS, actif: true, v: 1, defaut: true }]; }).utilisateurs;
}
const peut = (u, sec) => !!u && (u.role === 'admin' || (u.sections || []).includes(sec));
const peutUn = (u, l) => l.some(x => peut(u, x));
const THEMES_OS = ['pro', 'robot', 'mama']; /* look of the admin, « Boon OS », each account its own (owner, 30 Dec 2026) */
const vueU = u => ({ id: u.id, nom: u.nom, role: u.role, sections: u.role === 'admin' ? SECTIONS : u.sections || [], actif: u.actif !== false, defaut: !!u.defaut, boutique: boutiqueDe(u), os: THEMES_OS.includes(u.os) ? u.os : 'pro', langue: ['fr', 'en'].includes(u.langue) ? u.langue : '' });
/* a store manager = a user tied to one shop (owner, 5 Dec 2026): sees and changes only that shop's team, counts, losses, requests and sales */
const estBtq = b => Object.hasOwn(JOURS, b || ''), boutiqueDe = u => u && u.role !== 'admin' && estBtq(u.boutique) ? u.boutique : '';
const btqChoix = (v, role, avant = '') => role === 'admin' ? '' : typeof v === 'string' ? (estBtq(v) ? v : '') : avant;
/* rows that belong to the shop b; emps = ids of that shop's employees (and the ones working in both shops) */
const empsDe = (g, b) => new Set((g.employes || []).filter(e => e.boutique === b || e.boutique === 'deux').map(e => e.id));
const A_MOI = { employes: (x, b) => x.boutique === b || x.boutique === 'deux', heures: (x, b, E) => E.has(x.emp), pointages: (x, b, E) => E.has(x.emp), caisses: (x, b) => x.boutique === b,
  comptesPlats: (x, b) => x.boutique === b, ecarts: (x, b) => x.boutique === b, demandes: (x, b) => x.boutique === b };
const vueBoutique = (g, u) => { const b = boutiqueDe(u); if (!b) return g; const E = empsDe(g, b), v = { ...g };
  for (const k of ['employes', 'heures', 'pointages', 'caisses']) v[k] = (g[k] || []).filter(x => A_MOI[k](x, b, E));
  v.candidatures = []; if (!peutUn(u, ['compta'])) v.depenses = []; return v; };
/* a shop-scoped save keeps every row of the other shop as it was and takes only this shop's rows from the request */
const fusionBoutique = (k, nv, old, b, E) => { const f = A_MOI[k]; if (!f || !b) return nv; const fe = k === 'employes' ? x => x.boutique === b : x => f(x, b, E); return [...(old || []).filter(x => !fe(x)), ...nv.filter(fe)]; };
const session = (s, u) => { const t = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 36e5, u: u.id, v: u.v || 0 })).toString('base64url'); return cookieDe(`${t}.${signer(t)}`, 8 * 3600); };
function exigerAdmin(req, s) {
  const c = (req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '=')), [t, sig] = (c ? c.slice(COOKIE.length + 1) : '').split('.');
  if (!t || !sig || !egal(sig, signer(t))) throw new Err(401, 'Connectez-vous.');
  let d; try { d = JSON.parse(Buffer.from(t, 'base64url')); } catch { throw new Err(401, 'Connectez-vous.'); }
  const u = (s.utilisateurs || []).find(x => x.id === d.u);
  if (!(d.exp > Date.now()) || !u || u.actif === false || d.v !== (u.v || 0)) throw new Err(401, 'Session expirée, reconnectez-vous.');
  return u;
}
/* which tabs an admin API route belongs to (any one of them is enough); null = every signed-in user */
const SECTIONS_GESTION = { reception: ['atelier', 'stock'], demandes: ['boutique', 'atelier', 'pilotage'], comptesPlats: ['atelier', 'stock', 'boutique'], commandes: ['atelier', 'stock'], fournisseurs: ['stock'], pointages: ['equipe'], caisses: ['compta'], ingredients: ['stock', 'atelier'], preparations: ['stock', 'atelier'], recettes: ['stock', 'atelier'], destinations: ['atelier'], besoins: ['atelier'], lots: ['atelier', 'boutique'], ecarts: ['atelier', 'stock', 'boutique'], pics: ['pilotage'], employes: ['equipe'], heures: ['equipe'], candidatures: ['equipe'], depenses: ['compta', 'stock'], reglages: ['pilotage', 'stock', 'atelier', 'equipe', 'compta'] };
const GESTION = ['pilotage', 'stock', 'atelier', 'equipe', 'compta', 'boutique'];
const droitsRoute = (m, p) => {
  if (p === '/api/admin/ventes-jour' || p === '/api/admin/cloture') return ['compta']; /* daily sales: accounting right only */
  if (/^\/api\/admin\/(state|logout|moi)(\/|$)/.test(p)) return null;
  if (/^\/api\/admin\/utilisateurs/.test(p)) return 'admin';
  if (/^\/api\/admin\/(v2\/)?orders/.test(p) || p === '/api/admin/v2/promos') return ['commandes'];
  if (p === '/api/admin/gestion') return GESTION;
  if (/^\/api\/admin\/gestion\//.test(p)) return 'gestion';
  if (/^\/api\/admin\/ventes(\/import|\/retirer|\/jeton)$/.test(p)) return ['ventes'];
  if (/^\/api\/admin\/ventes$/.test(p)) return ['ventes', ...GESTION];
  if (p === '/api/admin/portions' || p === '/api/admin/ia/fiche' || p === '/api/admin/recette-url') return ['stock', 'atelier'];
  if (p === '/api/admin/ia/production') return ['atelier'];
  if (/^\/api\/admin\/ia/.test(p)) return ['ventes'];
  if (/^\/api\/admin\/suivi/.test(p)) return ['site'];
  if (/^\/api\/admin\/(abonnes|clients|club)/.test(p)) return ['inscrits'];
  if (/^\/api\/admin\/avis/.test(p)) return ['avis'];
  if (/^\/api\/admin\/cv\//.test(p)) return ['equipe'];
  if (/^\/api\/admin\/(hubrise|keys\/hubrise)/.test(p)) return ['zelty'];
  if (/^\/api\/admin\/keys\/(openai|anthropic)$/.test(p)) return ['ventes'];
  if (/^\/api\/admin\/(keys|test)\//.test(p)) return ['paiements'];
  if (/^\/api\/admin\/(lot|produit)$/.test(p)) return ['catalogue']; if (/^\/api\/admin\/(plat|rubrique)$/.test(p)) return ['croisiere', 'catalogue'];
  if (p === '/api/admin/photo') return ['catalogue', 'croisiere', 'franchise', 'stock', 'atelier'];
  if (p === '/api/admin/settings') return 'settings';
  return 'admin';
};
/* till and platforms, neutral for any client (owner, 3 Dec 2026): MamaBoon keeps Zelty selected */
const CAISSES = ['Zelty', 'MamaBoon Caisse', 'Lightspeed', 'SumUp / Tiller', 'Square', 'Innovorder', 'Autre'];
const CANAUX_IMPORT = ['zelty', 'lightspeed', 'sumup', 'square', 'innovorder', 'caisse', 'uber', 'deliveroo', 'autre'];
const CHAMPS_IMPORT = ['date', 'heure', 'produit', 'qte', 'montant', 'cmd'];
/* online meal-voucher cards (owner, 19 Dec 2026): the routes the owner studies, with progress, identifiers and a note.
   A record only: no route takes money until its contract is signed and its connector is coded. */
const TR_ROUTES = ['paygreen', 'passerelle', 'conecs', 'lyra', 'edenred', 'clickeat'], TR_ETATS = ['etudier', 'demande', 'contrat', 'identifiants', 'abandon'];
const SETTINGS_SECTION = { titresResto: 'paiements', caisse: 'zelty', presetsImport: 'ventes', croisiere: 'croisiere', menus: 'croisiere', franchise: 'franchise', market: 'catalogue', imagesPlats: 'croisiere', remiseEquipe: 'paiements', paieBoutique: 'paiements', vente: 'paiements', paypalMode: 'paiements', squareMode: 'paiements', myposMode: 'paiements', paygreenMode: 'paiements', methode: 'paiements' };
const etatAdmin = s => ({ boutiques: Object.fromEntries(Object.keys(JOURS).map(b => [b, BOUTIQUES[b].nom])), hubrise: { actif: !!s.hubrise.actif, configure: configure('hubrise', s), boutiques: Object.fromEntries(Object.keys(JOURS).map(b => { const c = s.hubrise.boutiques[b] || {}; return [b, { nom: BOUTIQUES[b].nom, relie: !!c.jeton, lieu: c.lieu || '', refs: c.refs || {}, refPaiement: c.refPaiement || '' }]; })) }, zelty: ZELTY, fort: true, inscrits: abonnes().length, avis: (() => { const l = avisL(), n = l.filter(a => a.note); return { n: l.length, notes: n.length, moyenne: n.length ? Math.round(n.reduce((t, a) => t + a.note, 0) / n.length * 10) / 10 : 0 }; })(), vente: s.vente, paypalMode: s.paypalMode, squareMode: s.squareMode, myposMode: s.myposMode, paygreenMode: s.paygreenMode || 'sandbox', paygreenMoyens: s.paygreenMoyens || [], base: BASE, methodes: METHODES.map(id => ({ id, actif: !!s.methodes[id], configure: configure(id, s), test: id !== 'boutique' && configure(id, s) && modeTest(id, s) })),
  cles: Object.fromEntries(Object.entries(CHAMPS).map(([p, fs]) => [p, fs.map(f => { const v = k(p, f, s); return { champ: f, defini: !!v, fin: v ? v.slice(-4) : '' }; })])),
  rayons: RAYONS.map(r => ({ id: r.id, nom: r.nom, sous: r.sous })), rubriques: s.rubriques || [], rubriquesOff: s.rubriquesOff || [], supprimes: Object.entries(s.produits).filter(([, q]) => q.supprime).map(([id, q]) => ({ id, nom: q.nom, rayon: q.rayon, avec: q.supprime.avec || '' })), fiches: LEGAL.publique(s, CARTE, PLATS), tarifs: TARIFS.publique(s),
  croisiere: s.croisiere, titresResto: s.titresResto || {}, franchise: s.franchise || {}, market: s.market || {}, imagesPlats: s.imagesPlats === 'dessins' ? 'dessins' : 'photos', menus: s.menus || [], caisse: s.caisse || {}, presetsImport: s.presetsImport || {}, remiseEquipe: remise(s), paieBoutique: s.paieBoutique !== false, produits: produits(s).filter(p => !equipeDe(p.id) && !p.supprime).map(p => ({ id: p.id, nom: p.nom, vn: p.vn, desc: p.desc, nomEn: p.nomEn || '', descEn: p.descEn || '', format: p.format, prix: p.prix, rayon: p.rayon, sous: p.sous, vegetal: !!p.vegetal, photo: p.photo || '', masque: !!p.masque, base: !!p.base, vendable: venteOk(p.id, s) })) });

/* ── sales analytics: the site's own orders + files imported from Zelty / Uber Eats. No personal data in these lines. ── */
const FV = path.join(DATA, 'ventes.json');
/* ── back office (owner, 2 Dec 2026): stock and recipes, team and hours, recruitment, spending. One private file, admin only. ── */
const FG = path.join(DATA, 'gestion.json');
const gestion = () => { try { return JSON.parse(fs.readFileSync(FG, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const G_ID = /^[a-z0-9][a-z0-9-]{0,39}$/, G_JOUR = /^\d{4}-\d{2}-\d{2}$/, G_HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const G_CH = {
  s: (v, o) => { if (v == null || v === '') { if (o.req) throw 0; return ''; } if (typeof v !== 'string') throw 0; const t = v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim(); if (t.length > (o.max || 120) || (o.req && !t)) throw 0; return t; },
  id: v => { if (typeof v !== 'string' || !G_ID.test(v)) throw 0; return v; },
  n: (v, o) => { if (v === '' || v == null) { if (o.req) throw 0; return 0; } const x = Number(v); if (typeof v === 'boolean' || !Number.isFinite(x) || x < (o.min ?? 0) || x > (o.max ?? 1e9)) throw 0; return Math.round(x * 1000) / 1000; },
  e: (v, o) => { if (!o.l.includes(v)) throw 0; return v; },
  eo: (v, o) => { if (v == null || v === '') return ''; if (!o.l.includes(v)) throw 0; return v; }, /* optional choice (older records have none) */
  b: v => v === true,
  c: v => { if (v == null || v === '') return ''; if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw 0; return v.toLowerCase(); }, /* planning colour (owner, 3 Dec 2026) */
  d: (v, o) => { if (!v && !o.req) return ''; if (typeof v !== 'string' || !G_JOUR.test(v)) throw 0; return v; },
  t: (v, o) => { if (!v && !o.req) return ''; if (typeof v !== 'string' || !G_HEURE.test(v)) throw 0; return v; },
  ph: v => { if (v == null || v === '') return ''; if (typeof v !== 'string' || !(/^\/api\/photos\/[0-9a-f]{24}\.(webp|jpg|png)$/.test(v) || /^assets\/[\w/-]{1,120}\.(webp|jpg|jpeg|png)$/.test(v))) throw 0; return v; }, /* dish photo: uploaded or site asset */
  u: v => { if (v == null || v === '') return ''; if (typeof v !== 'string' || v.length > 300 || !/^https:\/\/[^\s<>"'`\\]+$/.test(v)) throw 0; return v; }, /* https link (supplier payment page) */
  st: v => { const o = {}; for (const b of ['sophia', 'antibes']) o[b] = G_CH.n(v && typeof v === 'object' ? v[b] : 0, {}); return o; }, /* stocks par boutique */
  l: v => { if (v == null) return []; if (!Array.isArray(v) || v.length > 60) throw 0; return v.map(x => { if (!Array.isArray(x) || !G_ID.test(x[0]) || !(Number(x[1]) > 0 && Number(x[1]) < 1e6)) throw 0; return [x[0], Math.round(Number(x[1]) * 1000) / 1000]; }); },
  /* [point, quantity] where 0 is allowed: portions a shop confirmed it received (owner, 4 Dec 2026) */
  lz: v => { if (v == null) return []; if (!Array.isArray(v) || v.length > 60) throw 0; return v.map(x => { if (!Array.isArray(x) || !G_ID.test(x[0]) || !(Number(x[1]) >= 0 && Number(x[1]) < 1e6)) throw 0; return [x[0], Math.round(Number(x[1]) * 1000) / 1000]; }); },
  /* weekdays (0 = Monday … 6 = Sunday), each once */
  jw: v => { if (v == null) return []; if (!Array.isArray(v) || v.length > 7) throw 0; const o = [...new Set(v.map(Number))]; if (o.some(x => !Number.isInteger(x) || x < 0 || x > 6)) throw 0; return o.sort(); },
  /* weekdays per shop (fixed delivery days) */
  jl: v => { const o = {}; for (const b of ['sophia', 'antibes']) o[b] = G_CH.jw(v && typeof v === 'object' ? v[b] : []); return o; }
};
const G_UN = ['g', 'ml', 'piece'], G_BOUT = ['sophia', 'antibes', 'deux'];
const G_SCH = {
  ingredients: { id: ['id'], historique: ['l'], nom: ['s', { req: 1, max: 80 }], unite: ['e', { l: G_UN }], stock: ['n'], stocks: ['st'], prix: ['n', { max: 1e5 }], fournisseur: ['s', { max: 80 }], delai: ['n', { max: 60 }], lot: ['n'], rendement: ['n', { min: 1, max: 100 }], dlc: ['d'], boutique: ['e', { l: G_BOUT }], cycle: ['eo', { l: ['sec', 'frais'] }] },
  preparations: { id: ['id'], nom: ['s', { req: 1, max: 80 }], qte: ['n', { min: 0.001 }], unite: ['e', { l: G_UN }], lignes: ['l'], minutes: ['n', { max: 1440 }], attente: ['n', { max: 2880 }] },
  recettes: { id: ['id'], nom: ['s', { req: 1, max: 80 }], prix: ['n', { max: 1e4 }], lot: ['n', { max: 1e5 }], parJour: ['n', { max: 1e5 }], mots: ['s', { max: 120 }], lignes: ['l'], conservation: ['n', { max: 60 }], minutes: ['n', { max: 1440 }], attente: ['n', { max: 2880 }], photo: ['ph'] },
  /* suppliers (owner, 3 Dec 2026): contact, delivery delay and days, backup supplier and plan B */
  fournisseurs: { id: ['id'], nom: ['s', { req: 1, max: 80 }], tel: ['s', { max: 30 }], email: ['s', { max: 120 }], delai: ['n', { max: 60 }], jours: ['s', { max: 60 }], secours: ['s', { max: 80 }], plan: ['s', { max: 400 }], note: ['s', { max: 400 }], lienPaiement: ['u'], conges: ['s', { max: 400 }] },
  /* dish stock per location (evening count of portions on the shelf) and supplier orders made by "Commander" (owner, 3 Dec 2026) */
  /* closing count (owner, 4 Dec 2026): h = time of the count (ISO), att = expected stock before removals, ret = removals logged since the last count; all optional, older counts have none */
  comptesPlats: { id: ['id'], jour: ['d', { req: 1 }], boutique: ['e', { l: ['sophia', 'antibes'] }], recette: ['id'], qte: ['n', { max: 1e5 }], h: ['s', { max: 30 }], att: ['n', { min: -1e5, max: 1e5 }], ret: ['n', { max: 1e5 }] },
  commandes: { id: ['id'], jour: ['d', { req: 1 }], fournisseur: ['s', { max: 80 }], lignes: ['l'], statut: ['e', { l: ['panier', 'envoyee', 'recue', 'annulee'] }], recue: ['d'], prevue: ['d'], source: ['s', { max: 200 }], confirme: ['d'], par: ['s', { max: 30 }], paiement: ['eo', { l: ['carte', 'virement', 'livraison'] }], paye: ['d'] },
  /* clock-in / clock-out and cash counts (Boon Brain phase 2, owner, 3 Dec 2026) */
  pointages: { id: ['id'], emp: ['id'], jour: ['d', { req: 1 }], entree: ['t', { req: 1 }], sortie: ['t'] },
  caisses: { id: ['id'], jour: ['d', { req: 1 }], boutique: ['e', { l: ['sophia', 'antibes'] }], fond: ['n', { max: 1e5 }], especes: ['n', { max: 1e6 }], compte: ['n', { max: 1e6 }], par: ['s', { max: 60 }], note: ['s', { max: 200 }] },
  /* Atelier / Hub (owner's Boon OS document, 3 Dec 2026): distribution points, needs per point and day, production lots and where they went */
  destinations: { id: ['id'], nom: ['s', { req: 1, max: 60 }], type: ['e', { l: ['bistro', 'express', 'traiteur', 'fridge'] }], boutique: ['e', { l: G_BOUT }], actif: ['b'] },
  besoins: { id: ['id'], jour: ['d', { req: 1 }], dest: ['id'], lignes: ['l'] },
  /* Boon OS seasonal peaks set by the owner (e.g. summer +40 %), applied to every forecast */
  pics: { id: ['id'], nom: ['s', { req: 1, max: 60 }], debut: ['d', { req: 1 }], fin: ['d', { req: 1 }], boutique: ['e', { l: G_BOUT }], coef: ['n', { min: -90, max: 300 }] },
  /* h = time (ISO) of a shop removal or count gap; etat = review of an unexplained count gap (ouvert, resolu); note = how it was explained (owner, 4 Dec 2026) */
  ecarts: { id: ['id'], jour: ['d', { req: 1 }], type: ['e', { l: ['perte', 'inventaire'] }], boutique: ['e', { l: G_BOUT }], ref: ['id'], qte: ['n', { min: -1e7, max: 1e7 }], valeur: ['n', { min: -1e7, max: 1e7 }], motif: ['s', { max: 80 }], h: ['s', { max: 30 }], etat: ['eo', { l: ['ouvert', 'resolu'] }], note: ['s', { max: 200 }] },
  lots: { id: ['id'], recette: ['id'], qte: ['n', { min: 0.001, max: 1e5 }], jour: ['d', { req: 1 }], dlc: ['d'], operateur: ['s', { max: 60 }], envois: ['l'], recus: ['lz'], statut: ['e', { l: ['produit', 'envoye', 'perdu'] }], note: ['s', { max: 200 }], jourEnvoi: ['d'] },
  /* urgent delivery request from a shop to the Atelier chef (owner, 5 Dec 2026): lines = [dish, portions], avant = needed by (date and time) */
  demandes: { id: ['id'], jour: ['d', { req: 1 }], h: ['s', { max: 30 }], boutique: ['e', { l: ['sophia', 'antibes'] }], lignes: ['l'], avant: ['s', { max: 20 }], note: ['s', { max: 200 }], etat: ['e', { l: ['ouverte', 'acceptee', 'livree', 'refusee'] }], par: ['s', { max: 30 }], rep: ['s', { max: 200 }] },
  /* Boon Brain projects (owner, 8 Dec 2026): status and note per project; no SECTIONS_GESTION entry = admin only */
  chantiers: { id: ['id'], etat: ['e', { l: ['afaire', 'encours', 'fait'] }], note: ['s', { max: 400 }], maj: ['d'] },
  employes: { id: ['id'], couleur: ['c'], nom: ['s', { req: 1, max: 80 }], poste: ['s', { max: 60 }], boutique: ['e', { l: G_BOUT }], contrat: ['e', { l: ['CDI', 'CDD', 'Extra', 'Apprenti', 'Stage'] }], taux: ['n', { max: 500 }], heures: ['n', { max: 60 }], debut: ['d'], fin: ['d'], tel: ['s', { max: 30 }], email: ['s', { max: 120 }], actif: ['b'] },
  heures: { id: ['id'], emp: ['id'], jour: ['d', { req: 1 }], debut: ['t', { req: 1 }], fin: ['t', { req: 1 }] },
  candidatures: { id: ['id'], nom: ['s', { req: 1, max: 80 }], poste: ['s', { max: 80 }], email: ['s', { max: 120 }], tel: ['s', { max: 30 }], source: ['s', { max: 40 }], etape: ['e', { l: ['recue', 'entretien', 'essai', 'offre', 'embauche', 'refus'] }], date: ['d'], note: ['s', { max: 600 }] },
  depenses: { id: ['id'], date: ['d', { req: 1 }], cat: ['e', { l: ['achats', 'salaires', 'charges', 'loyer', 'energie', 'emballages', 'marketing', 'banque', 'assurance', 'entretien', 'impots', 'autre'] }], libelle: ['s', { req: 1, max: 120 }], fournisseur: ['s', { max: 80 }], ht: ['n', { max: 1e7 }], tva: ['e', { l: [0, 2.1, 5.5, 10, 20] }], paye: ['b'], echeance: ['d'], boutique: ['eo', { l: G_BOUT }] }
};
const G_REG = { marge: ['n', { max: 50 }], charges: ['n', { max: 100 }], demo: ['b'], auto: ['b'], partSophia: ['n', { max: 100 }], plats: ['b'], nouveau: ['b'], modulesOff: ['b'], seuilCaisse: ['n', { max: 1000 }], margePlats: ['n', { max: 50 }], joursBoutique: ['n', { max: 30 }], joursAtelier: ['n', { max: 30 }], stockMin: ['b'], minOff: ['b'], livraisons: ['st'], seuils: ['st'], joursCentral: ['n', { max: 30 }], jourCommande: ['n', { max: 7 }], joursLivr: ['jl'], joursFrais: ['jw'], cycleMax: ['n', { max: 30 }], v6Tour: ['jw'], v6Cuisine: ['jw'], v6Pret: ['n', { min: 0, max: 12 }], v6Trajet: ['n', { max: 240 }], v6MargeH: ['n', { max: 24 }], atelier: ['e', { l: ['sophia', 'antibes'] }] };
const G_MAX = { demandes: 5000, comptesPlats: 30000, commandes: 5000, pointages: 30000, caisses: 30000, fournisseurs: 200, heures: 30000, depenses: 30000, besoins: 30000, lots: 30000, ecarts: 30000, destinations: 100, pics: 200, chantiers: 20 };
/* automatic stock deduction from sales (owner, 2 Dec 2026): each sale matched to a recipe by its keywords removes
   the recipe's raw ingredients (shared preparations expanded, usable weight applied). Only sales from the day it is
   switched on; site orders after the last run, imported lines when their file arrives after the last run. Each sale once. */
const gNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const gBesoin = (g, lignes, k = 1, acc = {}, prof = 0) => { if (prof > 6) return acc;
  for (const [ref, q] of lignes || []) { const i = g.ingredients.find(x => x.id === ref); if (i) { acc[ref] = (acc[ref] || 0) + q * k / ((i.rendement || 100) / 100); continue; } const p = (g.preparations || []).find(x => x.id === ref); if (p && p.qte) gBesoin(g, p.lignes, k * q / p.qte, acc, prof + 1); }
  return acc; };
function deduireStock() {
  const g = gestion(); if (!g || !g.reglages?.auto || !g.reglages.depuis) return null;
  const depuis = g.reglages.depuis, debut = g.reglages.debut, maintenant = new Date().toISOString(), v = ventesImportees();
  const nouveauxImports = new Set(v.imports.filter(i => i.le > depuis).map(i => i.id));
  /* the kitchen's own deduction (server/remise.mjs) already counts the site, the kiosk and the counter: only the delivery platforms are left */ const parCuisine = !!g.reglages.cuisine;
  const lignes = [...(parCuisine ? [] : lignesSite().filter(l => l.c !== 'pos' /* taken by the kitchen, or by the imported till file */ && l.d > depuis && l.d <= maintenant)), ...v.lignes.filter(l => nouveauxImports.has(l.imp) && jourParis(l.d) >= debut && (!parCuisine || ['uber', 'deliveroo'].includes(l.c)))].filter(l => !estBtq(l.b) || ENS.OFFICIELLES.includes(l.b)); /* Boon Brain's stock covers Sophia and Antibes; a shop added later takes nothing from it */
  g.reglages.depuis = maintenant;
  if (!lignes.length) { ecrire(FG, g); return { lignes: 0 }; }
  const recs = (g.recettes || []).map(r => ({ r, mots: (r.mots || '').split(',').map(x => gNorm(x).trim()).filter(Boolean) })).filter(x => x.mots.length && (x.r.lignes || []).length);
  const portions = {}, inconnus = {}, parBout = { sophia: {}, antibes: {} };
  for (const l of lignes) { const n = gNorm(l.p); let best = null, len = 0; for (const x of recs) for (const m of x.mots) if (n.includes(m) && m.length > len) { best = x.r; len = m.length; }
    if (best) { const b = l.b === 'antibes' ? 'antibes' : 'sophia'; portions[best.id] = (portions[best.id] || 0) + l.q; parBout[b][best.id] = (parBout[b][best.id] || 0) + l.q; } else inconnus[l.p] = (inconnus[l.p] || 0) + l.q; }
  const ing = {}, manque = [];
  for (const [b, P] of Object.entries(parBout)) for (const [rid, n] of Object.entries(P)) { const r = g.recettes.find(x => x.id === rid);
    for (const [id, q] of Object.entries(gBesoin(g, r.lignes))) { const i = g.ingredients.find(x => x.id === id); i.stocks = i.stocks || { sophia: i.stock || 0, antibes: 0 }; const reste = i.stocks[b] - q * n;
      if (reste < 0 && !manque.includes(b + ':' + id)) manque.push(b + ':' + id); i.stocks[b] = Math.max(0, Math.round(reste * 1000) / 1000); i.stock = Math.round((i.stocks.sophia + i.stocks.antibes) * 1000) / 1000; ing[id] = Math.round(((ing[id] || 0) + q * n) * 1000) / 1000; } }
  const mv = { id: 'mv-' + Date.now().toString(36), date: maintenant, ventes: lignes.length, portions, parBoutique: parBout, ingredients: ing, inconnus: Object.fromEntries(Object.entries(inconnus).sort((a, b) => b[1] - a[1]).slice(0, 30)), manque };
  g.mouvements = [mv, ...(g.mouvements || [])].slice(0, 200); ecrire(FG, g); return mv;
}
setInterval(() => { try { deduireStock(); } catch (e) { console.error('deduction', e.message); } }, 10 * 60 * 1000).unref();
/** A supplier order arrives, whole or in part (31 Dec 2026). The stock moves here, once: a second press finds the order already received.
    What did not arrive becomes a new order on its way, so the plan still counts it, once. The invoice line counts only what arrived. */
function recevoirAchat(d) {
  const g = gestion(), c = (g?.commandes || []).find(x => x.id === d.id); if (!c) throw new Err(404, 'Commande fournisseur inconnue.'); const rendu = deja => ({ ingredients: g.ingredients, commandes: g.commandes, depenses: g.depenses, ...(deja ? { deja: true } : {}) });
  if (c.statut === 'recue') return rendu(true); if (c.statut !== 'envoyee') throw new Err(409, 'Cette commande n’est pas confirmée.'); const L = d.lignes && typeof d.lignes === 'object' && !Array.isArray(d.lignes) ? d.lignes : {}, at = g.reglages?.atelier === 'antibes' ? 'antibes' : 'sophia', r3 = x => Math.round(x * 1000) / 1000, recu = [], reste = [];
  for (const [id, q] of c.lignes) { const v = Object.hasOwn(L, id) ? L[id] : q; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > q + 1e-6) throw new Err(400, 'Quantité reçue : entre 0 et la quantité commandée.'); if (v > 0) recu.push([id, r3(v)]); if (q - v > 1e-6) reste.push([id, r3(q - v)]); }
  if (!recu.length) throw new Err(400, 'Rien n’est arrivé : changez plutôt la date de livraison.'); const auj = jourParis(Date.now()); let ht = 0;
  for (const [id, q] of recu) { const i = g.ingredients.find(x => x.id === id); if (!i) continue; i.stocks ||= { sophia: i.stock || 0, antibes: 0 }; i.stocks[at] = r3((i.stocks[at] || 0) + q); i.stock = r3((i.stocks.sophia || 0) + (i.stocks.antibes || 0)); ht += q * (i.unite === 'piece' ? i.prix || 0 : (i.prix || 0) / 1000); }
  if (reste.length) g.commandes.push({ ...c, id: 'cmd-' + crypto.randomBytes(5).toString('hex'), lignes: reste, source: `Reste de la commande du ${c.jour.split('-').reverse().join('/')}`.slice(0, 200) });
  Object.assign(c, { statut: 'recue', recue: auj, lignes: recu }); (g.depenses ||= []).push({ id: 'dep-' + crypto.randomBytes(5).toString('hex'), date: auj, cat: 'achats', libelle: 'Commande ' + (c.fournisseur || 'sans fournisseur'), fournisseur: c.fournisseur || '', ht: Math.round(ht * 100) / 100, tva: 5.5, paye: !!c.paye, echeance: jourParis(Date.now() + 30 * 864e5), boutique: at });
  ecrire(FG, g); return rendu(false);
}
/* order basket (owner, 3 Dec 2026): staff put supplier orders in the basket; only an admin confirms, cancels or records a payment.
   Staff may add, edit or remove basket orders and mark a confirmed order as received; any other change is refused. */
const gardeCommandes = (moi, nv, old) => { if (moi.role === 'admin') return; const refus = () => { throw new Err(403, 'Seul un administrateur peut confirmer, annuler ou payer une commande fournisseur.'); };
  const nrm = c => { try { return gValider(G_SCH.commandes, c); } catch { return c; } }, O = new Map(old.map(c => [c.id, nrm(c)])), N = new Set(nv.map(c => c.id)), J = JSON.stringify, libre = c => c.statut === 'panier' && !c.confirme && !c.paye && !c.paiement && !c.par;
  for (const c of nv) { const o = O.get(c.id);
    if (!o || o.statut === 'panier') { if (!libre(c)) refus(); continue; }
    if (o.statut === 'envoyee' && c.statut === 'recue') { if (J({ ...c, statut: '', recue: '' }) !== J({ ...o, statut: '', recue: '' })) refus(); continue; }
    if (J(c) !== J(o)) refus(); }
  for (const o of O.values()) if (!N.has(o.id) && o.statut !== 'panier') refus(); };
const gValider = (sch, o) => { if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; const r = {}; for (const [k, [t, opt = {}]] of Object.entries(sch)) r[k] = G_CH[t](o[k], opt); return r; };
const gSection = (sec, v, old = {}) => { if (sec === 'reglages') { if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; const r = { ...old }; for (const [k, [t, opt = {}]] of Object.entries(G_REG)) if (v[k] !== undefined) r[k] = G_CH[t](v[k], opt); if (r.auto && !old.auto) { r.debut = jourParis(Date.now()); r.depuis = new Date().toISOString(); } if (!r.auto) { delete r.debut; delete r.depuis; } return r; } if (!Array.isArray(v) || v.length > (G_MAX[sec] || 2000)) throw 0; const l = v.map(x => { const r = gValider(G_SCH[sec], x); if (sec === 'ingredients') { if (!x.stocks) r.stocks = { sophia: r.stock, antibes: 0 }; r.stock = Math.round((r.stocks.sophia + r.stocks.antibes) * 1000) / 1000; } return r; }); if (new Set(l.map(x => x.id)).size !== l.length) throw 0; return l; };
/* sales lines from a file (Ventes tab) or from a till's automatic sending: checked, de-duplicated, then the stock deduction runs */
const importerVentes = (canal, boutique, fichier, lignes) => {
  if (!Array.isArray(lignes) || !lignes.length || lignes.length > 20000) throw new Err(400, 'Entre 1 et 20 000 lignes par envoi : découpez le fichier.');
  const v = ventesImportees(), vus = new Set(v.lignes.map(x => x.h)), id = 'I' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
  let ajoutees = 0, doublons = 0, ignorees = 0;
  for (const x of lignes) {
    const t = typeof x?.d === 'string' ? Date.parse(x.d) : NaN, nom = typeof x?.p === 'string' ? x.p.replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, 120) : '', q = Number(x?.q), mt = x?.m, cmd = typeof x?.cmd === 'string' ? x.cmd.replace(/[^\w.:/-]/g, '').slice(0, 60) : '';
    if (!Number.isFinite(t) || t < Date.UTC(2015, 0, 1) || t > Date.now() + 864e5 || !nom || !(q > 0 && q <= 1000) || !Number.isInteger(mt) || mt < 0 || mt > 1e7) { ignorees++; continue; }
    const l = { d: new Date(t).toISOString(), b: boutique, c: canal, p: nom, q: Math.round(q * 100) / 100, m: mt, cmd, imp: id };
    l.h = crypto.createHash('sha1').update([l.c, l.b, l.d, l.p, l.q, l.m, l.cmd].join('|')).digest('base64url');
    if (vus.has(l.h)) { doublons++; continue; }
    vus.add(l.h); v.lignes.push(l); ajoutees++;
  }
  if (v.lignes.length > 300000) throw new Err(400, 'Trop de ventes enregistrées : retirez d’anciens fichiers.');
  if (ajoutees) { v.imports.push({ id, canal, boutique, fichier, le: new Date().toISOString(), nb: ajoutees }); ecrire(FV, v); try { deduireStock(); } catch (e) { console.error('deduction', e.message); } }
  return { ajoutees, doublons, ignorees }; };
const ventesImportees = () => { try { return JSON.parse(fs.readFileSync(FV, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { imports: [], lignes: [] }; throw e; } };
const jourParis = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
/* counted: paid orders and pay-in-shop orders; never test payments or cancelled orders */
/* sales of the POS app count too (owner, 31 Dec 2026: « count the POS sales in boon os »), channel « pos »: paid, not refunded (a part paid back is taken off).
   Never twice: on a day when another till's sales were imported for the same shop, that file is the reference and the POS app's sales of that day are left out */
const TILLS = ['zelty', 'lightspeed', 'sumup', 'square', 'innovorder', 'caisse'];
const venteComptee = o => !o.test && o.statut !== 'annulee' && (o.pos ? !!o.payeLe && !o.rembourseLe : !!o.payeLe || o.methode === 'boutique' || o.methode === 'facture');
const lignesSite = () => { const L = toutes().filter(venteComptee), importes = L.some(o => o.pos) ? new Set(ventesImportees().lignes.filter(l => TILLS.includes(l.c)).map(l => l.b + jourParis(l.d))) : null;
  return L.filter(o => !o.pos || !importes.has(o.boutique + jourParis(o.creeLe))).flatMap(o => o.lignes.map(l => ({ d: o.creeLe, b: o.boutique, c: o.pos ? 'pos' : 'site', id: l.id, p: l.nom, q: l.q, m: Math.round(l.cents * l.q * (1 - (l.promo ? 0 : o.remise?.pct || 0) / 100) * (o.pos && o.total ? 1 - (o.remboursements || []).reduce((t, x) => t + x.cents, 0) / o.total : 1)), cmd: o.id, src: o.source || 'direct', lg: o.langue }))); };
/* AI analyst: the owner's own OpenAI or Anthropic key, encrypted like the payment keys */
const IA_API = { openai: env.MB_OPENAI_API || 'https://api.openai.com', anthropic: env.MB_ANTHROPIC_API || 'https://api.anthropic.com' };
/* ── recipe page import (owner, 3 Dec 2026): https only, public hosts only (address checked, then the connection is pinned to it),
   3 redirects at most (each one checked again), 10 s, 3 MB; only the schema.org Recipe data (name, servings, ingredient lines) is returned ── */
const ipPrivee = ip => { if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127); }
  const x = ip.toLowerCase(); if (x.startsWith('::ffff:')) return ipPrivee(x.slice(7)); return x === '::' || x === '::1' || /^f[cd]/.test(x) || /^fe[89ab]/.test(x); };
const lirePage = async (adr, sauts = 0) => {
  let u; try { u = new URL(adr); } catch { throw new Err(400, 'Adresse invalide.'); }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) throw new Err(400, 'Adresse https:// d’un site public uniquement.');
  if (net.isIP(u.hostname.replace(/^\[|\]$/g, ''))) throw new Err(400, 'Donnez l’adresse du site, pas une adresse IP.');
  let a; try { a = await dns.lookup(u.hostname); } catch { throw new Err(400, 'Site introuvable.'); }
  if (ipPrivee(a.address)) throw new Err(400, 'Adresse non autorisée.');
  return new Promise((ok, ko) => {
    const rq = https.get(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; recipe-import)', accept: 'text/html,application/xhtml+xml' }, timeout: 10000,
      lookup: (h, o, cb) => (o && o.all ? cb(null, [{ address: a.address, family: a.family }]) : cb(null, a.address, a.family)) }, rs => {
      if ([301, 302, 303, 307, 308].includes(rs.statusCode) && rs.headers.location) { rs.resume(); if (sauts >= 3) return ko(new Err(400, 'Trop de redirections.')); return lirePage(new URL(rs.headers.location, u).href, sauts + 1).then(ok, ko); }
      if (rs.statusCode !== 200) { rs.resume(); return ko(new Err(400, `Le site a répondu ${rs.statusCode}.`)); }
      let n = 0; const m = []; rs.on('data', c => { n += c.length; if (n > 3e6) { rq.destroy(); ko(new Err(400, 'Page trop lourde.')); } else m.push(c); });
      rs.on('end', () => ok(Buffer.concat(m).toString('utf8'))); rs.on('error', () => ko(new Err(400, 'Page inaccessible.'))); });
    rq.on('timeout', () => rq.destroy()); rq.on('error', e => ko(e instanceof Err ? e : new Err(400, 'Page inaccessible ou trop lente.'))); }); };
const recetteDepuisUrl = async adr => { const h = await lirePage(adr.trim().slice(0, 500)), L = [];
  const visite = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(visite); if ([].concat(o['@type'] || []).includes('Recipe')) L.push(o); if (o['@graph']) visite(o['@graph']); };
  for (const m of h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) { try { visite(JSON.parse(m[1])); } catch { /* not JSON: ignored */ } }
  const r = L.find(x => Array.isArray(x.recipeIngredient) && x.recipeIngredient.length);
  if (!r) throw new Err(422, 'Aucune recette lisible sur cette page (pas de données « Recipe »). Copiez la liste des ingrédients dans la zone de texte.');
  const propre = s => String(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;|&#8217;/g, '’').replace(/&quot;|&#8221;|&#8220;/g, '"').replace(/&nbsp;|&#160;/g, ' ').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  const y = [].concat(r.recipeYield || []).map(x => parseInt(String(x), 10)).find(x => x > 0);
  return { nom: propre(r.name || '').slice(0, 120), portions: y && y <= 1000 ? y : null, lignes: r.recipeIngredient.slice(0, 80).map(x => propre(x).slice(0, 160)).filter(Boolean), source: new URL(adr).hostname }; };
const IA_SYS ='Tu es l’analyste des ventes de MamaBoon, traiteur vietnamien avec deux boutiques (Antibes et Sophia Antipolis) et trois canaux (site MamaBoon, caisse Zelty, Uber Eats). Réponds dans la langue de la question, court et concret : d’abord les constats chiffrés, puis 2 à 4 actions à tester avec la façon de mesurer le résultat. Utilise uniquement les données fournies ; si une donnée manque, dis-le et dis quoi importer. Si les données sont marquées démonstration, rappelle qu’elles sont fictives. Ne juge jamais des personnes ou des employés. Montants en euros TTC.';
async function appelIA(s, f, chemin, corpsIA) {
  const cleIA = k(f, 'apiKey', s); if (!cleIA) throw new Err(400, 'Enregistrez d’abord la clé.');
  const h = f === 'openai' ? { authorization: 'Bearer ' + cleIA } : { 'x-api-key': cleIA, 'anthropic-version': '2023-06-01' };
  let r; try { r = await fetch(IA_API[f] + chemin, { method: corpsIA ? 'POST' : 'GET', headers: { ...h, ...(corpsIA ? { 'content-type': 'application/json' } : {}) }, body: corpsIA ? JSON.stringify(corpsIA) : undefined, signal: AbortSignal.timeout(90000), redirect: 'error' }); }
  catch { throw new Err(502, 'Le service d’IA ne répond pas. Réessayez.'); }
  const b = await r.json().catch(() => ({}));
  if (r.status === 401 || r.status === 403) throw new Err(400, 'Clé refusée par ' + (f === 'openai' ? 'OpenAI' : 'Anthropic') + '.');
  if (/credit balance is too low|insufficient_quota|exceeded your current quota/i.test(b?.error?.message || '')) throw new Err(402, `L’IA est en pause : le compte ${f === 'openai' ? 'OpenAI' : 'Anthropic'} n’a plus de crédit. Rechargez-le sur leur site, page Billing. Le reste de la page marche sans l’IA.`); /* owner's screen, 31 Dec 2026 */
  if (!r.ok) throw new Err(502, 'IA : ' + String(b?.error?.message || 'erreur ' + r.status).slice(0, 200));
  return b;
}

/* ── website audience: no cookie, no IP stored; the visitor id is a hash whose salt changes every day ── */
const DS = path.join(DATA, 'suivi'); fs.mkdirSync(DS, { recursive: true, mode: 0o700 });
const ROBOTS = /bot|crawl|spider|slurp|headless|preview|scrape|curl|wget|python|go-http|java\/|axios|node-fetch|lighthouse|monitor|uptime|puppeteer/i;
/* visitor country from the browser time zone (no IP lookup); table built from the tz database zone.tab (owner asked for a visitor map, 3 Dec 2026) */
const TZ_PAYS = (() => { try { return JSON.parse(fs.readFileSync(new URL('./tz-pays.json', import.meta.url), 'utf8')); } catch { return {}; } })();
/* owner, 27 Dec 2026 (« why so many visits from Thailand ? »): Windows has one zone for Hanoi and Bangkok, and browsers call it Asia/Bangkok.
   With a Vietnamese language or region it is Vietnam. A clock on UTC is a server, not a country: unknown, not the country of the language. */
const VIETNAM = lg => /^vi\b|-VN$/i.test(typeof lg === 'string' ? lg : ''), deVietnam = (pays, lg) => pays === 'TH' && VIETNAM(lg) ? 'VN' : pays;
const paysDe = (tz, lg) => { const z = typeof tz === 'string' ? tz.slice(0, 60) : ''; if (/^(UTC|GMT|Etc\/|Universal$|Zulu$)/i.test(z)) return '?'; return deVietnam(TZ_PAYS[z] || ((/^[a-z]{2}-([A-Z]{2})$/.exec(typeof lg === 'string' ? lg : '') || [])[1]) || '?', lg); };
/* a device that has opened the back office is the team's: it gets a mark, shared by all the site's addresses, and is not counted any more, even
   signed out (the session itself stays on the admin address, so the owner's own visits to the shop were counted). Visitors never get it. */
const MARQUE = 'mb_equipe', marquee = req => (req.headers.cookie || '').split(/;\s*/).includes(MARQUE + '=1');
const domaineCommun = h => { h = String(h || '').split(':')[0].toLowerCase(); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) && /[a-z]$/.test(h) ? h.split('.').slice(h.endsWith('.sslip.io') ? -3 : -2).join('.') : ''; };
const marquerEquipe = (req, res) => { if (marquee(req)) return; const d = domaineCommun(req.headers.host); res.setHeader('set-cookie', `${MARQUE}=1; Path=/; HttpOnly; SameSite=Lax; Max-Age=34560000${d ? '; Domain=' + d : ''}${SECURE ? '; Secure' : ''}`); };
/* before this date the automatic tests of the site were counted: this PC's zone, a US English browser, no source. Left out of the report, kept in the file */
const FIN_TESTS = Date.parse('2026-12-27T07:00:00Z'), ancienTest = e => e.ts < FIN_TESTS && e.pays === 'TH' && e.lg === 'en-US' && e.src === 'direct';
/* addresses the owner chose not to count: kept only as a salted hash, never the address itself */
const hashIp = ip => crypto.createHmac('sha256', SECRET + ':exclus').update(String(ip)).digest('base64url').slice(0, 22);
const visiteur = (ip, ua) => crypto.createHash('sha256').update(crypto.createHmac('sha256', SECRET + ':suivi').update(new Date().toISOString().slice(0, 10)).digest()).update(ip + '|' + ua).digest('base64url').slice(0, 16);
const cheminSuivi = v => typeof v === 'string' && /^\/[\w./-]{0,120}$/.test(v) && !/^\/(admin|api)/.test(v) && !v.includes('..') ? v : null;
const court = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n) : '';
const entier = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : null;
let nettoyeLe = '';
function noterSuivi(b, ip, ua) {
  const sid = typeof b?.sid === 'string' && /^[a-z0-9]{8,32}$/.test(b.sid) ? b.sid : null;
  if (!sid || !Array.isArray(b.ev) || b.ev.length > 100) throw new Err(400, 'Illisible');
  const w = entier(b.w, 10000) ?? 0, base = { ts: Date.now(), sid, vid: visiteur(ip, ua), dev: w && w < 700 ? 'mobile' : w && w < 1100 ? 'tablette' : 'ordinateur', w,
    src: court(b.src, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'direct', lg: court(b.lg, 12).replace(/[^A-Za-z-]/g, '') || '?', pays: paysDe(b.tz, court(b.lg, 12)) };
  const l = [], u = v => typeof v === 'number' && v >= 0 && v <= 1 ? Math.round(v * 1000) / 1000 : 0;
  for (const e of b.ev) {
    const p = cheminSuivi(e?.path); if (!p) continue;
    if (e.t === 'view') l.push({ ...base, t: 'view', path: p });
    else if (e.t === 'click') { const x = entier(e.x, 50000), y = entier(e.y, 300000); if (x === null || y === null) continue; l.push({ ...base, t: 'click', path: p, x, y, sel: typeof e.sel === 'string' && e.sel.length <= 400 && /^[\w#>:(). -]*$/.test(e.sel) ? e.sel : '', ox: u(e.ox), oy: u(e.oy), lab: court(e.lab, 60), href: court(e.href, 160) }); }
    else if (e.t === 'stat') { const dur = entier(e.dur, 86400), dep = entier(e.dep, 100); if (dur !== null && dep !== null) l.push({ ...base, t: 'stat', path: p, dur, dep }); }
  }
  if (l.length) fs.appendFileSync(path.join(DS, new Date().toISOString().slice(0, 7) + '.jsonl'), l.map(x => JSON.stringify(x)).join('\n') + '\n', { mode: 0o600 });
  /* kept 13 months */
  const j = new Date().toISOString().slice(0, 10);
  if (nettoyeLe !== j) { nettoyeLe = j; const lim = new Date(); lim.setUTCMonth(lim.getUTCMonth() - 13); const m = lim.toISOString().slice(0, 7); for (const n of fs.readdirSync(DS)) if (/^\d{4}-\d{2}\.jsonl$/.test(n) && n.slice(0, 7) < m) fs.rmSync(path.join(DS, n), { force: true }); }
}
function rapportSuivi(jours) {
  const auj = jourParis(Date.now()), d0 = new Date(auj + 'T12:00:00Z'); d0.setUTCDate(d0.getUTCDate() - (jours - 1)); const de = d0.toISOString().slice(0, 10);
  const mois = new Set(); for (let t = Date.parse(de) - 2 * 864e5; t <= Date.now() + 864e5; t += 864e5 * 20) mois.add(new Date(t).toISOString().slice(0, 7)); mois.add(new Date().toISOString().slice(0, 7));
  const ev = []; for (const m of [...mois].sort()) { let t = ''; try { t = fs.readFileSync(path.join(DS, m + '.jsonl'), 'utf8'); } catch { continue; } for (const l of t.split('\n')) { if (!l) continue; try { const e = JSON.parse(l); if (jourParis(e.ts) >= de) ev.push(e); } catch { /* skip */ } } }
  const visites = new Map(), vis = new Set(), pages = {}, profond = {}, parJour = {}, boutons = {}, clics = [], tests = new Set(); let vues = 0;
  for (const e of ev) {
    if (ancienTest(e)) { tests.add(e.sid); continue; }
    const v = visites.get(e.sid) || visites.set(e.sid, { src: e.src, lg: e.lg, dev: e.dev, pays: deVietnam(e.pays || '?', e.lg), vues: 0, dur: {}, jour: jourParis(e.ts) }).get(e.sid);
    vis.add(jourParis(e.ts) + e.vid);
    if (e.t === 'view') { v.vues++; vues++; pages[e.path] = (pages[e.path] || 0) + 1; }
    else if (e.t === 'stat') { const k = e.path; v.dur[k] = Math.max(v.dur[k] || 0, e.dur); profond[k] = profond[k] || {}; profond[k][e.sid] = Math.max(profond[k][e.sid] || 0, e.dep); }
    else if (e.t === 'click') { clics.push({ path: e.path, dev: e.dev, w: e.w, x: e.x, y: e.y, sel: e.sel, ox: e.ox, oy: e.oy }); const k = e.lab || e.href; if (k) boutons[k] = (boutons[k] || 0) + 1; }
  }
  const top = (o, n = 12) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, n2]) => ({ k, n: n2 }));
  const par = f => { const o = {}; for (const v of visites.values()) o[f(v)] = (o[f(v)] || 0) + 1; return top(o); };
  for (const v of visites.values()) parJour[v.jour] = (parJour[v.jour] || 0) + 1;
  const n = visites.size, durs = [...visites.values()].map(v => Object.values(v.dur).reduce((a, b) => a + b, 0));
  return { tests: tests.size, visites: n, visiteurs: vis.size, pagesVues: vues, dureeMoy: n ? durs.reduce((a, b) => a + b, 0) / n : 0, rebond: n ? [...visites.values()].filter(v => v.vues <= 1).length / n : 0, parJour,
    pages: top(pages, 20).map(p => { const d = Object.values(profond[p.k] || {}); return { ...p, dep: d.length ? Math.round(d.reduce((a, b) => a + b, 0) / d.length) : 0 }; }),
    sources: par(v => v.src), langues: par(v => v.lg), appareils: par(v => v.dev), pays: (() => { const o = {}; for (const v of visites.values()) o[v.pays] = (o[v.pays] || 0) + 1; return top(o, 250); })(), boutons: top(boutons, 15), clics: clics.slice(-5000) };
}

/* ── limits ── */
const seaux = new Map();
function limite(cle, max, ms) { const t = Date.now(); if (seaux.size > 20000) seaux.clear(); const b = (seaux.get(cle) || []).filter(x => t - x < ms); if (b.length >= max) throw new Err(429, 'Trop de tentatives. Patientez quelques minutes.'); b.push(t); seaux.set(cle, b); }

async function corps(req, max = 60000) { const b = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw new Err(413, 'Demande trop grande'); b.push(c); } return Buffer.concat(b); }
const lireJson = async (req, max) => { if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Err(415, 'Format non accepté'); let o; try { o = JSON.parse((await corps(req, max)).toString('utf8')); } catch (e) { if (e instanceof Err) throw e; throw new Err(400, 'Demande illisible'); } if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Err(400, 'Demande illisible'); req.corpsLu = o; return o; };
/* extra site addresses allowed to call the API (MB_ORIGINS, comma/space separated https origins), e.g. the shop's own
   domains while MB_BASE still names the old address (owner, 7 Dec 2026) */
const ORIGINES = new Set([BASE, ...String(env.MB_ORIGINS || '').split(/[\s,]+/).map(x => x.replace(/\/$/, '')).filter(x => /^https:\/\/[a-z0-9.-]+$/i.test(x))]);
const origineOk = o => !o || ORIGINES.has(o);
const memeSite = req => { const o = req.headers.origin; if (!origineOk(o)) throw new Err(403, 'Origine refusée'); if (req.headers['x-mb'] !== '1') throw new Err(403, 'Demande refusée'); };

const BONUS = creerBonus({ Err, toutes, reglages, sauver, offre: id => CAMPAGNES.pour(id) });
const MARGES = creerMarges({ Err, reglages, sauver, gestion, gNorm, gBesoin, produits, venteOk, tva: (s, b, p) => TARIFS.tva(s, b, p, 'retrait').taux });
const POINTS = creerPoints({ Err, SECRET, toutes, reglages, comptes: () => COMPTES.lire(), maintenant: () => Date.now() + DECALE });
const CLUB = creerClub({ solde: (id, L) => POINTS.solde(id, L), toutes, ventesImportees, reglages, sauver, Err, DATA, CARTE, FORMULES, MENUS_EQUIPE });
const COMPTES = creerComptes({ POINTS, BONUS, Err, DATA, ecrire, texte, limite, memeSite, lireJson, scrypt, egal, signer, EMAIL, SECURE, toutes, BOUTIQUES, reglages });
const SOLUTION = creerSolution({ Err, DATA, ecrire, limite, JS: env.MB_CATALOGUE ? path.dirname(env.MB_CATALOGUE) : new URL('../gourmet/js', import.meta.url).pathname, SITE: env.MB_SITE || (env.MB_CATALOGUE && !env.MB_STATIC ? '/var/www/mamaboon-gourmet/current' : env.MB_STATIC || new URL('../gourmet', import.meta.url).pathname) }); /* Boon OS Factory › La solution (owner, 31 Dec 2026) */
const STUDIO = creerStudio({ Err, reglages, sauver, maintenant: () => Date.now() });
const V2 = creerV2({ STUDIO, INGREDIENTS: (b, l, s) => REMISE.verifier(b, l, s), MARGES, PROMO: () => PROMOS, BONUS, surPlace, clientDe: req => COMPTES.qui(req), Err, reglages, sauver, ecrire, DATA, BASE, EMAIL, toutes, lireCmd, ecrireCmd, journal, verifier, FOURNISSEURS, methodesActives, fournisseurAcompte, lancerAcompte, paieAcompte, ACOMPTE_PART, modeTest, texte, validerPanier, retour, limite, memeSite, origineOk, lireJson, corps, exigerAdmin, egal, HEURES, JOURS, BOUTIQUES, envoyerZelty,
  composants: id => equipeDe(id)?.ids || [id === AJOUT.id ? AJOUT.base : id], euros: c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) });

const IMP = creerImpression({ Err, DATA, BASE, BOUTIQUES, reglages, sauver, ecrire, texte, limite, lireJson });
const V3_CARTE = new Function(src + '\nreturn { reelles: PHOTOS_REELLES, absents: CARTE.flatMap(x => x.plats.filter(p => p.indispo).map(p => p.id)) };')();
const SANTE = creerSante({ DATA, ecrire, BOUTIQUES, JOURS, HEURES, reglages, IMP, adresses: [...new Set([process.env.MB_BASE, ...(process.env.MB_ORIGINS || '').split(',')].map(x => { try { const u = new URL(x.trim()); return u.protocol === 'https:' ? u.hostname : ''; } catch { return ''; } }).filter(Boolean))], envoyer: (a, sujet, corps, html) => envoyerCourriel(a, sujet, corps, '', html) });
/* opening and closing checklists of both apps; MB_HEURE_ESSAI = fixed start time, for tests only */
const DECALE = process.env.MB_HEURE_ESSAI ? Date.parse(process.env.MB_HEURE_ESSAI) - Date.now() : 0;
const ROUTINES = creerRoutines({ DATA, ecrire, BOUTIQUES, JOURS, HEURES, reglages, SANTE, Err, maintenant: () => Date.now() + DECALE, envoyer: (a, sujet, corps) => envoyerCourriel(a, sujet, corps), ingredients: b => ((gestion() || {}).ingredients || []).map(i => ({ id: i.id, nom: i.nom, unite: i.unite || '', stock: i.stocks?.[b] ?? (b === 'sophia' ? i.stock : 0) ?? 0 })), equipe: b => ((gestion() || {}).employes || []).filter(e => e.actif !== false && e.nom && (!Object.hasOwn(BOUTIQUES, e.boutique || '') || e.boutique === b)).map(e => String(e.nom)) });
const QUOTIDIEN = creerQuotidien({ DATA, ecrire, BOUTIQUES, JOURS, HEURES, reglages, toutes, SANTE, ROUTINES, maintenant: () => Date.now() + DECALE, envoyer: (a, sujet, corps, html) => envoyerCourriel(a, sujet, corps, '', html) });
const CAMPAGNES = creerCampagnes({ Err, DATA, BASE, ecrire, reglages, sauver, toutes, marque: ENS.marque, actif: courrielActif, maintenant: () => Date.now() + DECALE, envoyer: (a, sujet, corps) => envoyerCourriel(a, sujet, corps) });
const refusVus = new Map(); /* one line a minute per person and page */
const ACTIVITE = creerActivite({ DATA, maintenant: () => Date.now() + DECALE });
const ENQUETES = creerEnquetes({ DATA, BASE, BOUTIQUES, ecrire, reglages, toutes, marque: ENS.marque, actif: courrielActif, maintenant: () => Date.now() + DECALE, envoyer: (a, sujet, corps) => envoyerCourriel(a, sujet, corps) });
const CLOTURES = creerClotures({ Err, DATA, ecrire, ventes: (d, b) => QUOTIDIEN.ventes(d, b), maintenant: () => Date.now() + DECALE });
const nomEquipe = n => { const [p, ...q] = String(n).trim().split(/\s+/); return q.length ? `${p} ${q.at(-1)[0]}.` : p; };
const VISAGES = creerVisages({ Err, DATA, lireCmd, ecrireCmd, toutes, journal, egal, corps, limite, memeSite, PAUSE: Number(env.MB_VISAGES_PAUSE) || undefined }); /* the kiosk's selfie on the pickup screen (owner, 31 Dec 2026) */
const CUISINE = creerCuisine({ POINTS, INSTA: () => INSTA, VISAGES, PROMO: () => PROMOS, SANTE, ROUTINES, STOCK: V2, V3_CARTE, FORMULES, MENUS_EQUIPE, remise, Err, DATA, BASE, BOUTIQUES, LIVREURS, FAISABLE: s => REMISE.faisable(s), ORDRE_RUB: s => s.ordreRubriques ? ordreTout(s) : [], composants: id => equipeDe(id)?.ids || [id === AJOUT.id ? AJOUT.base : id], reglages, sauver, ecrire, toutes, lireCmd, ecrireCmd, journal, texte, memeSite, lireJson, limite, scrypt, egal, signer, SECURE, EMAIL, comptes, peut, boutiqueDe, retour, rembourserAcompte, envoyerCourriel, PLATS, IMP, produits, venteOk, validerPanier, AJOUT, F: FOURNISSEURS.paygreen, configure, modeTest });
const INSTA = creerInstagram({ Err, DATA, BASE, SECURE, reglages, sauver, chiffrer, dechiffrer, signer, egal, limite, memeSite, corps, lireJson, equipe: (req, s) => { try { return CUISINE.qui(req, s); } catch { return null; } }, API: env.MB_INSTAGRAM_API, PAUSE: Number(env.MB_INSTAGRAM_PAUSE) || undefined }); /* kiosk selfies (owner, 30 Dec 2026) */
const GROUPES = creerGroupes({ promos: () => PROMOS, Err, DATA, BASE, SECURE, EMAIL, BOUTIQUES, LIVREURS, V2, BONUS, reglages, sauver, ecrire, toutes, lireCmd, ecrireCmd, journal, verifier, FOURNISSEURS, modeTest, texte, validerPanier, limite, memeSite, lireJson, signer, egal, origineOk, clientDe: req => COMPTES.qui(req), admin: (req, s) => { try { return exigerAdmin(req, s); } catch { return null; } } });
CUISINE.brancherGroupes(GROUPES);
const PROMOS = creerPromos({ reserves: () => GROUPES.reserves(), Err, DATA, BOUTIQUES, HEURES, JOURS, reglages, ecrire, toutes, ecrireCmd, journal, verifier, produits, venteOk, texte, V2: () => V2 });
const CAL = creerCalendrier({ DATA, reglages, sauver, Err });
suivreStock = V2.suivreStock;
/* « Tout remettre à zéro », and the ingredients taken out of the stock when the kitchen starts an order (owner, 31 Dec 2026) */
const AISIGHT = creerAisight({ Err, CLUB, visites: rapportSuivi, avis: avisL, membres: () => CLUB.comptes(), campagnes: () => CAMPAGNES.etat(), enquetes: () => ENQUETES.etat(), reglages, sauver, FORMULES, carte: b => { const s = reglages(), vus = new Map(); for (const x of b ? [b] : Object.keys(BOUTIQUES).filter(k => ENS.OFFICIELLES.includes(k) || ENS.visible(s, k))) for (const p of produits(s, x)) if (!vus.has(p.id) && !p.masque && p.prix > 0 && venteOk(p.id, s)) { const c = equipeDe(p.id); vus.set(p.id, { id: p.id, nom: p.nom, sous: p.sous, photo: p.photo || (c && produits(s).find(y => y.id === c.ids[0])?.photo) || '' }); } return [...vus.values()]; } /* what is on sale in this shop, or in at least one */, maintenant: () => Date.now() + DECALE });
const COMPOSANTS = id => equipeDe(id)?.ids || [id === AJOUT.id ? AJOUT.base : id];
const CANAUX = creerCanaux({ Err, reglages, sauver, toutes, importees: () => ventesImportees(), coutPlat: (s, id, nom) => MARGES.cout(s, id, nom), composants: COMPOSANTS, produits: () => produits(reglages()), maintenant: () => Date.now() + DECALE });
poserCouts = o => { try { CANAUX.poser(o); } catch (e) { console.error('couts', o.id, e.message); /* a payment is never held up by a cost */ } };
/* Boon Objectif (owner, 2 Jan 2027): its own private file, administrator only (droitsRoute's default) */ const FOBJ = path.join(DATA, 'objectif.json');
const OBJECTIF = creerObjectif({ Err, lire: () => { try { return JSON.parse(fs.readFileSync(FOBJ, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }, ecrire: d => ecrire(FOBJ, d), boutiques: () => Object.keys(BOUTIQUES).filter(b => ENS.OFFICIELLES.includes(b) || ENS.visible(reglages(), b)), nom: b => BOUTIQUES[b].nom, ventes30: b => { const k = AISIGHT.tableau({ jours: 30, b }).kpi; return { ca: k.ca, commandes: k.commandes }; }, maintenant: () => Date.now() + DECALE });
const RESEAU = creerReseau({ Err, boutiques: () => Object.keys(BOUTIQUES).filter(b => ENS.OFFICIELLES.includes(b) || ENS.visible(reglages(), b)), nom: b => BOUTIQUES[b].nom, tableau: x => AISIGHT.tableau(x), marges: x => CANAUX.tableau(x), ventes: () => CLUB.ventes(), vendus: b => { const s = reglages(); return new Set(produits(s, b).filter(p => !p.masque && p.prix > 0 && venteOk(p.id, s)).map(p => p.id)); }, nomPlat: id => produits(reglages()).find(p => p.id === id)?.nom || id, maintenant: () => Date.now() + DECALE });
const PREVISIONS = creerPrevisions({ Err, toutes, BOUTIQUES, JOURS, heures: (b, d) => ENS.heuresLe(HEURES, b, d), ferme: (b, d) => ENS.ferme(reglages(), b, d), plats: b => produits(reglages(), b).filter(p => p.rayon === 'trattoria' && p.sous !== 'menus' && !p.masque && venteOk(p.id, reglages()) && COMPOSANTS(p.id).length === 1).map(p => ({ id: p.id, nom: p.nom, sous: p.sous })), composants: COMPOSANTS, maintenant: () => Date.now() + DECALE });
const REMISE = creerRemise({ Err, DATA, BOUTIQUES, OFFICIELLES: ENS.OFFICIELLES, reglages, sauver, ecrire, toutes, fichier, lireCmd, journal, gestion, ecrireGestion: g => ecrire(FG, g), gNorm, gBesoin, egal, scrypt, limite, produits: () => produits(reglages()),
  FICHES: env.MB_FICHES || (env.MB_CATALOGUE ? path.join(path.dirname(env.MB_CATALOGUE), 'fiches.js') : new URL('../gourmet/js/fiches.js', import.meta.url)), enVente: s => produits(s).filter(p => !p.masque && p.prix > 0 && p.id !== AJOUT.id && venteOk(p.id, s)),
  composants: id => equipeDe(id)?.ids || [id === AJOUT.id ? AJOUT.base : id], groupes: () => GROUPES, aujourdhui: () => jourParis(Date.now()) });
/* Admin › Stock: portions of every dish, and batches of 100 (owner, 31 Dec 2026) */
const REAPPRO = creerReappro({ Err, vif: () => VENTES_VIF.n, DATA, BOUTIQUES, OFFICIELLES: ENS.OFFICIELLES, SOUS: RAYONS.find(r => r.id === 'trattoria').sous, reglages, sauver, ecrire, gestion, ecrireGestion: g => ecrire(FG, g), gBesoin, REMISE, limite, gNorm, classement: (par, b) => AISIGHT.meilleures({ par, recul: 0, b }), composants: id => equipeDe(id)?.ids || [id === AJOUT.id ? AJOUT.base : id], ventes: () => [...lignesSite(), ...ventesImportees().lignes], indispo: (s, b) => s.v2?.boutiques?.[b]?.indispo || [],
  photo: (x, s) => !/^(\/|https:)/.test(x.photo || '') && s.imagesPlats !== 'dessins' && V3_CARTE.reelles.includes(x.id) ? `assets/carte-photo/${x.id}.webp` : x.photo || '' });
suivreIngredients = o => { try { REMISE.suivre(o); } catch (e) { console.error('ingredients', o.id, e.message); /* an order is never held up by the stock */ } };
if (env.NODE_ENV === 'production') { CAL.lireEcoles(); setInterval(() => CAL.lireEcoles(), 24 * 36e5).unref(); } /* school holidays: once a day */
const EQUIPE = creerEquipe({ toutes, ventesImportees, lignesSite, CAL, gestion, reglages, STOCK: V2, BOUTIQUES, CARTE, FORMULES, MENUS_EQUIPE, CLUB, DATA, JOURS, HEURES, produits, vendable: venteOk, avis: avisL, abonnes, Err, egal, limite, env });
/** An order that comes with no basket on the site: a company's regular order, a partner's API. Same menu, same stock reservation, same kitchen.
    No await inside: the caller has just checked that the order does not exist yet. */
function commandeInterne({ boutique, items, prix = {}, date, heure, methode, payeLe, attendu, client, frais = 0, note = '', source, plus = {}, mot }) {
  const s = reglages(), lignes = validerPanier({ items, boutique }, s).map(l => Number.isInteger(prix[l.id]) ? { ...l, cents: prix[l.id], tarif: l.cents } : l); LEGAL.exigerMajeur(lignes, {}, Err);
  const total = lignes.reduce((t, l) => t + l.cents * l.q, 0) + frais; if (attendu !== undefined && attendu !== null && attendu !== total) throw new Err(409, `Total différent : ${attendu} reçu, ${total} calculé, en centimes.`);
  const stk = V2.prendre(boutique, lignes, s, false, { date, heure, mode: 'retrait' }), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', livre = !!client.adresse;
  const o = { id: `MB-${jourParis(Date.now()).replace(/-/g, '').slice(2)}-${[...crypto.randomBytes(6)].map(x => A[x % 32]).join('')}`, v2: true, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: new Date().toISOString(), statut: payeLe ? 'payee' : 'a_payer', methode, ...(payeLe ? { payeLe } : {}), test: false, langue: 'fr', source, boutique, date, heure, mode: livre ? 'entreprise' : 'retrait', client, note, lignes, frais, total,
    ...(livre ? { livraison: { zone: 'Livraison entreprise', km: 0, rue: client.adresse, code: '', ville: '', acces: '' } } : {}), suivi: { cuisine: 'recue', ...(livre ? { livraison: 'a_prevoir', livreur: '', lien: '' } : {}) }, ...plus, journal: [] };
  V2.garderPris(o, stk); journal(o, mot); ecrireCmd(o); return o;
}
const ENTREPRISES = creerEntreprises({ Err, DATA, ecrire, BOUTIQUES, comptes: () => reglages().v2?.entreprises || [], reglages, sauver, toutes, lireCmd, ecrireCmd, journal, commander: commandeInterne, ouvert: (b, d) => JOURS[b].includes(new Date(d + 'T12:00:00Z').getUTCDay()) && !ENS.ferme(reglages(), b, d), produits: () => { const s = reglages(); return produits(s).filter(p => p.rayon === 'trattoria' && !/^e[a-z]-/.test(p.id) && !p.masque).map(p => ({ id: p.id, nom: p.nom, prix: p.prix, vente: venteOk(p.id, s) && p.prix > 0 && !LEGAL.alcool(s, p.id, p.nom) })); }, texte, maintenant: () => Date.now() + DECALE });
const PARTENAIRES = creerPartenaires({ Err, DATA, ecrire, BOUTIQUES, toutes, lireCmd, ecrireCmd, journal, commander: commandeInterne, menu: b => { const s = reglages(), hors = s.v2?.boutiques?.[b]?.indispo || [], reste = s.stock?.[b] || {}, faisable = (REMISE.faisable(s) || {})[b] || {} /* what the ingredients still allow */; return produits(s, b).filter(p => p.rayon === 'trattoria' && !/^e[a-z]-/.test(p.id) && !p.masque && p.prix > 0 && venteOk(p.id, s) && !LEGAL.alcool(s, p.id, p.nom) && COMPOSANTS(p.id).length === 1).map(p => ({ id: p.id, nom: p.nom, prix: Math.round(p.prix * 100), /* same stock as the site, the kiosk and the counter (31 Dec 2026) */ disponible: !hors.includes(p.id) && reste[p.id] !== 0 && faisable[p.id] !== 0 })); }, jourOuvert: (b, d) => JOURS[b].includes(new Date(d + 'T12:00:00Z').getUTCDay()) && !ENS.ferme(reglages(), b, d) && ENS.visible(reglages(), b), texte, essai: env.MB_ESSAI_PARTENAIRES === '1', maintenant: () => Date.now() + DECALE });
let tourB2b = 0; /* regular orders and partner updates, at most every 10 seconds; the idle A/B copy receives no request */
const passageB2b = () => { if (Date.now() - tourB2b < 1e4) return; if (!tourB2b) try { ENTREPRISES.reparer(); } catch (e) { console.error('entreprises', e.message); } tourB2b = Date.now(); try { ENTREPRISES.tournee(); } catch (e) { console.error('entreprises', e.message); } PARTENAIRES.envoyer().catch(e => console.error('partenaires', e.message)); };
apresCmd = o => { CUISINE.apresCmd(o); try { PARTENAIRES.suivre(o); } catch (e) { console.error('partenaires', o.id, e.message); } };

async function route(req, res, u) {
  const p = u.pathname, m = req.method, ip = req.headers['x-real-ip'] || req.socket.remoteAddress, s = reglages();
  const envoyer = (o, code = 200, h = {}) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h }); res.end(JSON.stringify(o)); };
  let r;
  if (p !== '/api/health') { SANTE.passage(); QUOTIDIEN.passage(); CAMPAGNES.passage(); ENQUETES.passage(); passageB2b(); try { ROUTINES.passage(); } catch (e) { console.error('contrôles', e.message); } } /* faults and morning check, at most once a minute; the idle A/B copy receives no request, so it never writes */
  /* templates of the counter, kitchen and pickup apps (Boon Factory): colours only, nothing private */
  if (m === 'GET' && p === '/api/studio.js') { res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); return res.end(STUDIO.scriptApplis(reglages())); }
  if (m === 'GET' && p === '/api/health') return envoyer({ ok: true, produits: BASE_PRODUITS.length });
  if (/^\/api\/(ui\.js|version$|bascule\.js|v2\/|pay\/simu\/)/.test(p) && await V2.route(req, res, u, s, ip, envoyer)) return;
  if (p !== '/api/health') { GROUPES.passage(); PROMOS.passage().catch(e => console.error('promos', e.message)); }
  if (m === 'GET' && p === '/api/promos') { limite('promo' + ip, 1200, 6e5); const b = u.searchParams.get('b'), id = u.searchParams.get('id'); if (id) return envoyer(PROMOS.une(id)); if (!Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Choisissez une boutique.'); return envoyer({ offres: ENS.visible(s, b) ? PROMOS.offres(b) : [] }); }
  if (GROUPES.avancerHorloge && m === 'POST' && p === '/api/g/horloge') { GROUPES.avancerHorloge((await lireJson(req)).ms); await GROUPES.tournee(); return envoyer({ ok: true }); } /* automated tests only (MB_ESSAI_GROUPES=1) */
  if (p.startsWith('/api/partenaire/')) { limite('parten' + ip, 600, 6e4); const r = await PARTENAIRES.route(m, p, req.headers.authorization, () => lireJson(req), u.searchParams); if (!r) throw new Err(404, 'Adresse inconnue.'); return envoyer(r[1], r[0]); }
  if (p.startsWith('/api/g/')) return GROUPES.route(req, u, s, ip, envoyer);
  if (INSTA.concerne(p)) return INSTA.route(req, u, s, ip, envoyer, res);
  if (VISAGES.concerne(p)) return VISAGES.route(req, u, ip, envoyer, res);
  if (p.startsWith('/api/cuisine/')) return CUISINE.route(req, u, s, ip, envoyer);
  if (p.startsWith('/api/imprimante/')) return IMP.route(req, u, s, ip, envoyer);
  if (/^\/api\/compte(\/|$)/.test(p)) return COMPTES.route(req, u, ip, envoyer);
  /* « Configurer » links next to each payment option in the basket, for a signed-in account that may open Paiements (owner, 19 Dec 2026) */
  const reglagesPaie = () => { try { const u = exigerAdmin(req, s); return u.role === 'admin' || (u.sections || []).includes('paiements'); } catch { return false; } };
  if (m === 'GET' && p === '/api/config') return envoyer({ reglages: reglagesPaie(), zelty: ZELTY, vente: !ZELTY && s.vente && methodesActives(s).length > 0 && s.vendables.length > 0, methodes: methodesActives(s), titresEnLigne: titresEnLigne(s), surPlace: surPlace(s), acompte: fournisseurAcompte(s) ? ACOMPTE_PART * 100 : 0, coursiers: Object.fromEntries(Object.keys(JOURS).map(b => [b, V2.coursiersOuverts(s, b)])), prix: s.prix, tarifs: TARIFS.publique(s), formulesMidi: TARIFS.formulesPubliques(s), menusBudget: TARIFS.budgetsPublics(s), ruptures: Object.fromEntries(Object.keys(JOURS).map(b => [b, s.v2?.boutiques?.[b]?.indispo || []])), vendables: s.vendables, rubriques: s.rubriques || [], rubriquesNoms: s.rubriquesNoms || {}, ordreRubriques: s.ordreRubriques ? ordreTout(s) : [], produits: s.produits, fiches: LEGAL.publique(s, CARTE, PLATS), remiseEquipe: remise(s), croisiere: s.croisiere, franchise: s.franchise || {}, market: s.market || {}, entete: ENTETE.pub(s), barre: Object.fromEntries(Object.keys(JOURS).map(b => [b, barreDe(s, b).filter(x => x === 'livraison' ? !ENS.refus(s, b, 'livraison') : x === 'groupe' ? !ENS.refus(s, b, 'retrait') : true)])) /* no button for a mode that is closed */, imagesPlats: s.imagesPlats === 'dessins' ? 'dessins' : 'photos', menus: (s.menus || []).filter(mn => mn.publie), caisse: s.caisse || {} });
  /* one address for the current logo: apps, admin, link previews */
  { const r = m === 'GET' && p.match(/^\/api\/icone\/(app|caisse|cuisine|fav)-(180|192|512|masque)\.png$/); if (r) { res.writeHead(302, { location: ENS.iconeDe(s, r[1], r[2]), 'cache-control': 'no-cache' }); return res.end(); } }
  if (m === 'GET' && p === '/api/logo') { res.writeHead(302, { location: ENS.logoDe(s), 'cache-control': 'no-cache' }); return res.end(); }
  if (m === 'GET' && (r = p.match(/^\/api\/videos\/([0-9a-f]{24})\.mp4$/))) return CARROUSEL.servir(req, res, r[1] + '.mp4', DATA, Err); /* carousel videos (Jeff, 26 Dec 2026) */
  if (m === 'GET' && (r = p.match(CHANSON.SON))) return CARROUSEL.servir(req, res, r[1], DATA, Err); /* MamaBoon song */
  if (m === 'GET' && (r = p.match(/^\/api\/photos\/([^/]+)$/))) {
    if (!PHOTO.test(r[1])) throw new Err(404, 'Introuvable');
    let d; try { d = fs.readFileSync(path.join(DATA, 'photos', r[1])); } catch { throw new Err(404, 'Introuvable'); }
    res.writeHead(200, { 'content-type': { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' }[r[1].split('.')[1]], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }); return res.end(d);
  }
  if (m === 'POST' && p === '/api/suivi') {
    if (!origineOk(req.headers.origin)) throw new Err(403, 'Origine refusée');
    limite('suivi' + ip, 150, 6e5); limite('suivi*', 30000, 36e5);
    const ua = String(req.headers['user-agent'] || ''); let admin = false; try { exigerAdmin(req, s); admin = true; } catch { /* a visitor */ }
    if (!admin && marquee(req)) admin = true; /* a device of the team */
    if (!admin && (s.suiviExclus || []).length && s.suiviExclus.some(x => x.h === hashIp(ip))) admin = true; /* an address the owner excluded */
    if (!ROBOTS.test(ua) && !admin) { let b; try { b = JSON.parse((await corps(req, 40000)).toString('utf8')); } catch (e) { if (e instanceof Err) throw e; throw new Err(400, 'Illisible'); } noterSuivi(b, ip, ua); }
    res.writeHead(204, { 'cache-control': 'no-store' }); return res.end();
  }
  /* a shop's till (or its export tool) sends its sales: Authorization: Bearer <the shop's key>, body { lignes: [{ d, p, q, m, cmd }] } */
  if (m === 'POST' && p === '/api/caisse/ventes') {
    limite('cv' + ip, 120, 36e5);
    const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim(); if (!/^mbc_[A-Za-z0-9_-]{20,80}$/.test(t)) throw new Err(401, 'Clé de caisse manquante ou invalide.');
    const h = crypto.createHash('sha256').update(t).digest(), bt = Object.keys(BOUTIQUES).find(k => { const x = (s.caissePush || {})[k]; if (!x || !/^[0-9a-f]{64}$/.test(x.h || '')) return false; return crypto.timingSafeEqual(Buffer.from(x.h, 'hex'), h); });
    if (!bt) throw new Err(401, 'Clé de caisse inconnue.');
    const b = await lireJson(req, 4e6), out = importerVentes(CANAUX_IMPORT.includes(b.canal) ? b.canal : 'caisse', bt, 'Envoi automatique de la caisse', b.lignes);
    sauver(x => { if ((x.caissePush || {})[bt]) x.caissePush[bt].dernier = new Date().toISOString(); }); return envoyer(out);
  }
  /* CV file of a job application (owner, 6 Dec 2026): PDF/DOC/DOCX up to 5 MB, private, deleted after 180 days */
  if (m === 'POST' && p === '/api/candidature/cv') {
    memeSite(req); limite('cvf' + ip, 6, 36e5); limite('cvf*', 300, 36e5);
    const d = await corps(req, 5e6), z = d.subarray(0, 4);
    const ext = z.toString('latin1') === '%PDF' ? 'pdf' : z.equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0])) ? 'doc' : z.equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) && d.includes('word/') ? 'docx' : null;
    if (!ext) throw new Err(400, 'Le CV doit être un fichier PDF ou Word.');
    const dir = path.join(DATA, 'cv'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    try { const t = Date.now(); for (const f of fs.readdirSync(dir)) { const q = path.join(dir, f); if (t - fs.statSync(q).mtimeMs > 180 * 864e5) fs.unlinkSync(q); } } catch { /* cleanup is best effort */ }
    const n = crypto.randomBytes(12).toString('hex') + '.' + ext; fs.writeFileSync(path.join(dir, n), d, { mode: 0o600 });
    return envoyer({ cv: n });
  }
  if (m === 'POST' && p === '/api/inscription') {
    memeSite(req); limite('ins' + ip, 10, 36e5); limite('ins*', 600, 36e5);
    const b = await lireJson(req);
    if (b.site) return envoyer({ ok: true }); // trap field: robots fill it, people never see it
    const email = texte(b.email, 120, 'E-mail').toLowerCase(), prenom = texte(b.prenom, 60, 'Prénom', false);
    if (!EMAIL.test(email)) throw new Err(400, 'E-mail invalide.');
    if (/[<>]/.test(prenom)) throw new Err(400, 'Prénom invalide.');
    if (b.accord !== true) throw new Err(400, 'Cochez la case pour recevoir nos e-mails.');
    const l = abonnes(); if (l.length >= 20000) throw new Err(503, 'Inscriptions complètes pour le moment.');
    if (!l.some(a => a.email === email)) { l.push({ email, prenom, langue: b.langue === 'en' ? 'en' : 'fr', le: new Date().toISOString(), accord: 'dégustations et promotions, v1', jeton: crypto.randomBytes(18).toString('base64url') }); ecrire(FA, l); }
    return envoyer({ ok: true }); // same answer for a known address
  }
  if (m === 'POST' && p === '/api/avis') {
    memeSite(req); limite('avis' + ip, 6, 36e5); limite('avis*', 600, 36e5);
    const b = await lireJson(req, 12000);
    if (b.site) return envoyer({ ok: true }); // trap field: robots fill it, people never see it; nothing is kept
    /* merged form (owner, 10 Dec 2026): a rating (stars + message) and a wish list (dish wanted, idea); every field is
       optional, but the customer must say at least one thing, and asking for a reply needs an e-mail */
    const note = b.note === undefined || b.note === null || b.note === '' ? null : Number(b.note);
    if (note !== null && (!Number.isInteger(note) || note < 1 || note > 5)) throw new Err(400, 'Choisissez une note de 1 à 5 étoiles.');
    const message = texte(b.message, 1500, 'Message', false), plats = texte(b.plats, 600, 'Plat', false), idees = texte(b.idees, 600, 'Idée', false);
    const email = texte(b.email, 120, 'E-mail', false).toLowerCase(), prenom = texte(b.prenom, 60, 'Prénom', false), rappel = b.rappel === true;
    if (note === null && !message && !plats && !idees) throw new Err(400, 'Donnez une note, ou écrivez-nous un message, un plat ou une idée.');
    if (email && !EMAIL.test(email)) throw new Err(400, 'E-mail invalide.');
    if (/[<>]/.test(prenom)) throw new Err(400, 'Prénom invalide.');
    if (rappel && !email) throw new Err(400, 'Indiquez votre e-mail pour que nous puissions vous répondre.');
    const page = texte(b.page, 200, 'Page', false);
    const commande = b.enquete ? ENQUETES.repondre(b.enquete, note) : ''; /* the answer to « votre repas était comment ? » */
    if (commande === null) throw new Err(409, 'Vous avez déjà répondu pour cette commande. Merci !');
    const l = avisL(); l.push({ ...(commande ? { commande } : {}), ...(note !== null && note <= 2 ? { rappel2: 'a_faire' } : {}), id: crypto.randomBytes(8).toString('hex'), le: new Date().toISOString(), note, boutique: estBtq(b.boutique) ? b.boutique : 'site', message, plats, idees, prenom, email, rappel, page: /^\/[\w./?=&%-]*$/.test(page) ? page : '', langue: b.langue === 'en' ? 'en' : 'fr' });
    const vieux = new Date(Date.now() - 730 * 864e5).toISOString(); // kept 2 years at most (privacy page)
    ecrire(FAV, l.filter(a => a.le >= vieux).slice(-5000));
    return envoyer({ ok: true });
  }
  /* self-order kiosk: one sign of life every 30 s (the other apps already call the server all the time) */
  /* names of the shops for the pickup screen; a shop not opened yet is only named to the screen that asks for it */
  if (m === 'GET' && p === '/api/boutiques') { limite('btq' + ip, 600, 36e5); const q = u.searchParams.get('b'); return envoyer(Object.fromEntries(Object.keys(JOURS).filter(b => b === q || ENS.OFFICIELLES.includes(b) || ENS.visible(s, b)).map(b => [b, BOUTIQUES[b].nom]))); }
  if (m === 'GET' && p === '/api/sante/borne') { limite('borne' + ip, 400, 36e5); const b = u.searchParams.get('b'); if (!Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Choisissez une boutique.'); SANTE.battre('borne:' + b); return envoyer({ ok: true }); }
  { const r = EQUIPE.route(m, p, req, u, ip, { ...SANTE, etat: () => ({ ...SANTE.etat(), controles: ROUTINES.bilan(nomEquipe), routines: QUOTIDIEN.routines() }) }); if (r) return envoyer(r); } /* the team app's read-only feed (equipe.mjs) */
  /* the owner's WhatsApp alert (owner, 10 Dec 2026): a job on the owner's PC asks for feedback newer than its last one and
     sends it through OpenClaw. Bearer key MB_ALERTES_JETON (32+ chars) in the env; no key = route absent. No e-mail sent out. */
  if (m === 'GET' && p === '/api/alertes/avis') {
    const j = env.MB_ALERTES_JETON || ''; if (j.length < 32) throw new Err(404, 'Introuvable');
    limite('alerte' + ip, 240, 36e5);
    const h = String(req.headers.authorization || ''); if (!h.startsWith('Bearer ') || !egal(h.slice(7), j)) throw new Err(401, 'Clé refusée');
    const apres = String(u.searchParams.get('apres') || '').slice(0, 40), c = (v, n) => String(v || '').slice(0, n);
    return envoyer(avisL().filter(a => a.le > apres).slice(-20).map(a => ({ id: a.id, le: a.le, note: a.note ?? null, boutique: a.boutique, message: c(a.message, 300), plats: c(a.plats, 200), idees: c(a.idees, 200), prenom: c(a.prenom, 60), rappel: !!a.rappel, email: !!a.email })));
  }
  if (m === 'POST' && p === '/api/desinscription') {
    memeSite(req); limite('des' + ip, 30, 36e5);
    const j = texte((await lireJson(req)).jeton, 60, 'Lien'), l = abonnes(), r2 = l.filter(a => !egal(a.jeton, j));
    if (r2.length !== l.length) ecrire(FA, r2); COMPTES.desabonner(j); ENQUETES.stop(j);
    return envoyer({ ok: true });
  }
  if (m === 'POST' && p === '/api/orders') {
    if (ZELTY) throw new Err(403, 'Les commandes se font sur la caisse de la boutique.');
    memeSite(req); limite('cmd' + ip, 20, 6e5);
    let b = await lireJson(req), liv = null;
    /* V1 with a courier: same order as V2, paid after the shop confirmed the delivery price */
    if (b?.coursier) { if (b.methode !== 'coursier') throw new Err(400, 'Ce paiement n’est pas possible pour une livraison par coursier.'); if (!s.vente) throw new Err(403, 'La vente en ligne n’est pas encore ouverte.'); liv = await V2.coursierDe(b, s); b = { ...b, methode: 'boutique', adresse: liv.adresse }; }
    const client = COMPTES.qui(req), o = nouvelleCommande(b, s, !!liv, client); if (client) o.compte = client.id; if (liv) Object.assign(o, V2.champsCoursier(liv, texte(b.acces, 300, 'Accès', false)));
    { const fa = o.titreResto && !liv && fournisseurAcompte(s); if (fa) { journal(o, 'Commande à payer en boutique, en Ticket Restaurant'); await lancerAcompte(o, s, fa); return envoyer({ id: o.id, url: o.paiement.url }, 201); } }
    if (o.methode === 'boutique') { journal(o, (liv ? 'Livraison demandée : ' + LIVREURS[liv.livreur] + ', prix à confirmer au client' : 'Commande à payer en boutique') + (o.titreResto ? ', en Ticket Restaurant' : '')); ecrireCmd(o); return envoyer({ id: o.id, url: retour(o) }, 201); }
    ecrireCmd(o);
    try { o.paiement = await FOURNISSEURS[o.methode].creer(o, s); journal(o, 'Page de paiement créée : ' + o.methode); ecrireCmd(o); return envoyer({ id: o.id, url: o.paiement.url }, 201); }
    catch (e) { console.error(o.id, o.methode, e.detail || e.message); o.statut = 'annulee'; journal(o, 'Échec création paiement : ' + (e.detail || e.message)); ecrireCmd(o); throw e; }
  }
  if (m === 'POST' && (r = p.match(/^\/api\/orders\/([^/]+)\/imprimer$/))) { memeSite(req); limite('impb' + ip, 40, 6e5); const b = await lireJson(req), o = lireCmd(r[1]);
    if (typeof b.k !== 'string' || !egal(b.k, o.jeton)) throw new Err(404, 'Commande introuvable'); return envoyer({ ok: true, impression: CUISINE.imprimerBorne(o.id) }); }
  if (m === 'GET' && (r = p.match(/^\/api\/orders\/([^/]+)$/))) {
    limite('lire' + ip, 240, 6e5);
    let o = lireCmd(r[1]); if (!egal(u.searchParams.get('k') || '', o.jeton)) throw new Err(404, 'Commande introuvable');
    try { o = await verifier(o.id); } catch (e) { console.error(o.id, e.detail || e.message); }
    /* kiosk (owner, 30 Dec 2026: « QR code for payment, Google Pay, Apple Pay »): the unpaid order's payment code, next to the ticket; nothing while PayGreen has no keys */
    if (o.source === 'kiosque' && !o.payeLe) { try { if (o.qr) o = await CUISINE.qr.verifier(o.id); } catch (e) { console.error(o.id, 'qr', e.detail || e.message); } return envoyer({ ...vuePublique(o), ...CUISINE.qr.vue(o) }); }
    return envoyer(vuePublique(o));
  }
  if (m === 'GET' && (r = p.match(/^\/api\/pay\/qr\/([^/]+)$/))) { limite('qr' + ip, 60, 6e5); return CUISINE.qr.scanner(r[1], u.searchParams.get('k'), res); }
  if (m === 'GET' && p === '/api/pay/mypos/start') {
    const o = lireCmd(u.searchParams.get('id')); if (o.methode !== 'mypos' || !egal(u.searchParams.get('k') || '', o.jeton)) throw new Err(404, 'Commande introuvable');
    if (o.payeLe || o.statut === 'annulee') { res.writeHead(302, { location: retour(o) }); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(formulaireMypos(o, s));
  }
  if (m === 'POST' && (r = p.match(/^\/api\/pay\/(stancer|square|mypos|stripe|paypal|mollie|paygreen)\/webhook$/))) {
    limite('wh' + ip, 600, 6e5);
    const brut = (await corps(req, 300000)).toString('utf8'), f = r[1]; let id;
    if (f === 'mollie') { const ref = new URLSearchParams(brut).get('id'); id = ref && toutes().find(o => o.methode === 'mollie' && o.paiement?.ref === ref)?.id; }
    else if (f === 'mypos') id = new URLSearchParams(brut).get('OrderID');
    else if (f === 'stancer') { const ref = brut.match(/pi_[A-Za-z0-9]{24}/)?.[0]; id = ref && toutes().find(o => o.methode === f && o.paiement?.ref === ref)?.id; }
    else if (f === 'paygreen') { const ref = brut.match(/\bpo_[A-Za-z0-9]{8,64}\b/)?.[0]; id = ref && toutes().find(o => o.qr?.ref === ref || (o.methode === f || o.acompte?.fournisseur === f) && o.paiement?.ref === ref)?.id; }
    else if (f === 'square') { const ref = brut.match(/"order_id"\s*:\s*"([\w-]{6,192})"/)?.[1]; id = ref && toutes().find(o => o.methode === f && o.paiement?.ref === ref)?.id; }
    else {
      if (f === 'stripe') {
        const sec = k('stripe', 'webhookSecret', s); if (!sec) throw new Err(400, 'Webhook non configuré');
        const parts = String(req.headers['stripe-signature'] || '').split(',').map(x => x.split('=')), t = parts.find(x => x[0] === 't')?.[1], att = crypto.createHmac('sha256', sec).update(`${t}.${brut}`).digest('hex');
        if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300 || !parts.some(x => x[0] === 'v1' && egal(x[1], att))) throw new Err(400, 'Signature invalide');
      }
      let e; try { e = JSON.parse(brut); } catch { throw new Err(400, 'Illisible'); }
      const x = e?.resource || e?.data?.object || {}; id = x.client_reference_id || x.metadata?.commande || x.custom_id || x.purchase_units?.[0]?.custom_id;
    }
    if (id && ID.test(id)) { try { await verifier(id, f === 'stripe' || f === 'mollie' || f === 'paygreen'); } catch (e) { if (e.status !== 404) throw e; } }
    if (f === 'mypos') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('OK'); }
    return envoyer({ ok: true });
  }
  if (m === 'GET' && p === '/api/hubrise/retour') {
    limite('hub' + ip, 20, 6e5);
    const a = s.hubrise.attente, st = u.searchParams.get('state') || '';
    if (!a || a.exp < Date.now() || !egal(st, a.etat)) throw new Err(400, 'Demande expirée : recommencez depuis l’administration.');
    sauver(x => { delete x.hubrise.attente; });
    let ok = false;
    if (u.searchParams.get('code')) {
      try {
        const r2 = await fetch(HUB.auth + '/token', { method: 'POST', headers: { authorization: basicHub(s), 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: u.searchParams.get('code') }).toString(), signal: AbortSignal.timeout(15000), redirect: 'error' });
        const b = await r2.json().catch(() => ({}));
        if (r2.ok && typeof b.access_token === 'string' && b.location_id) { sauver(x => { x.hubrise.boutiques[a.boutique] = { ...(x.hubrise.boutiques[a.boutique] || {}), jeton: chiffrer(b.access_token), lieu: String(b.location_name || b.location_id).slice(0, 80) }; }); ok = true; }
      } catch (e) { console.error('hubrise', e.message); }
    }
    res.writeHead(302, { location: BASE + '/admin.html#zelty=' + (ok ? 'ok' : 'echec') }); return res.end();
  }
  if (p.startsWith('/api/admin/')) {
    if (m !== 'GET') memeSite(req);
    if (m === 'POST' && p === '/api/admin/setup') {
      limite('setup' + ip, 10, 9e5); const b = await lireJson(req);
      const ok = s.admin.lien && s.admin.lienExp > Date.now() && egal(crypto.createHash('sha256').update(String(b.lien)).digest('hex'), s.admin.lien);
      if (!ok) throw new Err(403, 'Ce lien n’est plus valable. Créez-en un nouveau sur le serveur.');
      if (typeof b.motdepasse !== 'string' || b.motdepasse.length < 3 || b.motdepasse.length > 200) throw new Err(400, 'Mot de passe : 3 caractères minimum.');
      /* the one-time link (lien-admin.sh) resets the "admin" account's password */
      await comptes(s); const sel = crypto.randomBytes(16).toString('base64'), hash = await scrypt(b.motdepasse, sel);
      const n = sauver(x => { x.admin = { ...x.admin, lien: '', lienExp: 0 }; x.utilisateurs = x.utilisateurs.map(u => u.id === 'admin' ? { ...u, sel, hash, v: (u.v || 0) + 1, actif: true, defaut: false } : u); });
      return envoyer({ ok: true }, 200, { 'set-cookie': session(n, n.utilisateurs.find(u => u.id === 'admin')) });
    }
    if (m === 'POST' && p === '/api/admin/login') {
      /* owner, 11 Dec 2026: no attempt limit on the admin login — it locked the owner out ("remove password time limit") */
      const b = await lireJson(req), L = await comptes(s);
      const nom = String(b.nom || 'admin').trim().toLowerCase().slice(0, 30), u = L.find(x => x.nom === nom && x.actif !== false);
      const h = await scrypt(String(b.motdepasse || '').slice(0, 200), u ? u.sel : 'x');
      if (!u || !egal(h, u.hash)) throw new Err(401, 'Nom d’utilisateur ou mot de passe incorrect.');
      if (caissier(u)) throw new Err(403, 'Compte caissier : il ouvre seulement les applis Caisse et Cuisine.');
      req.moi = u; return envoyer({ ok: true }, 200, { 'set-cookie': session(s, u) });
    }
    if (m === 'POST' && p === '/api/admin/logout') return envoyer({ ok: true }, 200, { 'set-cookie': cookieDe('', 0) });
    const moi = req.moi = exigerAdmin(req, s); marquerEquipe(req, res);
    /* tab permissions, checked on the server for every admin route (owner, 3 Dec 2026) */
    { const dr = droitsRoute(m, p), refus = () => { throw new Err(403, 'Accès réservé : demandez à l’administrateur d’ouvrir cet onglet pour votre compte.'); };
      if (dr === 'admin' && moi.role !== 'admin') refus();
      if (Array.isArray(dr) && !peutUn(moi, dr)) refus();
      if (dr === 'gestion') { const sec = p.split('/').pop(); if (sec !== 'tout' && !peutUn(moi, SECTIONS_GESTION[sec] || ['admin'])) refus(); if (sec === 'reglages' && boutiqueDe(moi)) refus(); /* a store manager never changes company-wide settings */ if (sec === 'tout' && !peutUn(moi, GESTION)) refus(); } }
    if (p === '/api/admin/sante') { if (m === 'POST') { const a = texte((await lireJson(req)).mail, 120, 'E-mail', false).toLowerCase(); if (a && !EMAIL.test(a)) throw new Err(400, 'Adresse e-mail invalide.'); if (a) { limite('santemail' + moi.id, 10, 36e5); try { await envoyerCourriel(a, 'MamaBoon : adresse enregistrée', 'Cette adresse recevra les ventes du jour, le contrôle avant ouverture, le bilan de la semaine et les listes non terminées. Les e-mails de panne sont arrêtés : les pannes s’affichent dans le back office, section Architecture.'); } catch (e) { console.error('santé, essai', e.message); throw new Err(502, 'L’e-mail d’essai n’est pas parti : adresse non enregistrée.'); } } sauver(x => { x.alerteMail = a; }); }
      return envoyer({ ...SANTE.etat(), controles: ROUTINES.bilan(), routines: QUOTIDIEN.routines(), mail: reglages().alerteMail || '' }); }
    if (p === '/api/admin/cuisine') return CUISINE.routeAdmin(req, s, envoyer);
    if (p === '/api/admin/portions') return envoyer(m === 'POST' ? REAPPRO.agir(await lireJson(req), moi, boutiqueDe(moi) || '') : u.searchParams.has('vif') ? REAPPRO.vif(boutiqueDe(moi) || '') : REAPPRO.etat(boutiqueDe(moi) || ''));
    if (p === '/api/admin/remise') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); return envoyer(m === 'POST' ? await REMISE.agir(await lireJson(req), moi) : REMISE.etat()); }
    if (p === '/api/admin/instagram') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); return INSTA.admin(req, m, envoyer); }
    /* home page carousel (Jeff, 26 Dec 2026): Admin › Site web › Site */
    if (p === '/api/admin/v2/carrousel') { const n = m === 'POST' ? CARROUSEL.lire(await lireJson(req), Object.keys(THEMES), DATA, Err) : null, s2 = n ? sauver(x => { x.carrousel = n; }) : s, th = etatThemes(s2, new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())); return envoyer({ liste: CARROUSEL.liste(s2), themes: Object.entries(THEMES).map(([id, t]) => ({ id, nom: t.nom })), theme: th.actif, allume: th.video, max: CARROUSEL.MAX, morceau: CARROUSEL.MORCEAU }); }
    /* « Nos best sellers », the rolling strip (owner, 1 Jan 2027): Admin › Site web › Site */
    if (p === '/api/admin/v2/bande') { const V = reglagesV2(s).vedettes, n = m === 'POST' ? BANDE.lire(await lireJson(req), V, Object.keys(THEMES), DATA, Err, Object.keys(SOUS_T).filter(c => !FIXES_T.includes(c))) : null, s2 = n ? sauver(x => { x.bande = n; }) : s, P = produits(s2); return envoyer({ liste: BANDE.liste(s2, V), rubriques: Object.entries(SOUS_T).filter(([c]) => !FIXES_T.includes(c) && P.some(q => q.rayon === 'trattoria' && q.sous === c && !q.masque)).map(([id, nom]) => ({ id, nom })), plats: V.map(id => { const q = P.find(y => y.id === id); return { id, nom: q?.nom || id, photo: q?.photo || '' }; }), themes: Object.entries(THEMES).map(([id, t]) => ({ id, nom: t.nom })), theme: etatThemes(s2, new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())).actif, max: BANDE.MAX, morceau: CARROUSEL.MORCEAU }); }
    /* the menu row at the top of the site (owner, 1 Jan 2027, red box): Admin › Site web › Menu du haut */
    if (p === '/api/admin/v2/entete') { const n = m === 'POST' ? ENTETE.lire(await lireJson(req), s, Err) : null; return envoyer(ENTETE.etat(n ? sauver(x => { x.entete = n; }) : s)); }
    if (p === '/api/admin/v2/chanson') { const n = m === 'POST' ? await CHANSON.lire(await lireJson(req), s, DATA, Err) : null; return envoyer({ ...CHANSON.reglage(n ? sauver(x => { x.sons = n; }) : s), origine: CHANSON.DEFAUT.src, poids: CHANSON.POIDS }); }
    if (m === 'POST' && p === '/api/admin/v2/son') return envoyer(await CARROUSEL.recevoir(u.searchParams, max => corps(req, max), DATA, Err, CHANSON.POIDS));
    if (m === 'POST' && p === '/api/admin/v2/video') return envoyer(await CARROUSEL.recevoir(u.searchParams, max => corps(req, max), DATA, Err));
    if (p === '/api/admin/v2/promos') { const l = boutiqueDe(moi), q = { nom: moi.nom, boutique: l, publie: true }; if (m === 'POST') return envoyer(PROMOS.agir(await lireJson(req), q)); const b = u.searchParams.get('b'); if (l && l !== b) throw new Err(403, 'Vous gérez une autre boutique.'); return envoyer(PROMOS.etat(b, u.searchParams.get('date'), q)); }
    if (m === 'POST' && p === '/api/admin/v2/offres') { const b = await lireJson(req), l = boutiqueDe(moi); if (l && l !== b.boutique) throw new Err(403, 'Vous gérez une autre boutique.'); return envoyer(GROUPES.offres(b, moi.nom)); }
    if (m === 'POST' && p === '/api/admin/v2/barre') { const b = await lireJson(req), l = boutiqueDe(moi), n = lireBarre(b.boutique, b.liste); if (!n) throw new Err(400, 'Liste de boutons invalide.'); if (l && l !== b.boutique) throw new Err(403, 'Vous gérez une autre boutique.'); sauver(x => { x.barre = { ...(x.barre || {}), [b.boutique]: n }; }); return envoyer({ ok: true, barre: n }); }
    /* name, logo, shops (founder's request, 25 Dec 2026): full administrators only, by droitsRoute's default */
    if (p.startsWith('/api/admin/v2/tarifs') || (m === 'POST' && p === '/api/admin/plat')) { const C = { produits, venteOk, enMenu: new Set(FORMULES.flatMap(f => f.choix.flatMap(c => [...c.ids]))), boutiques: Object.keys(JOURS), sous: RAYONS.find(r => r.id === 'trattoria').sous, allergenes: id => (CARTE.flatMap(x => x.plats).find(x => x.id === id)?.allergenes || '').split(',').map(x => x.trim()).filter(Boolean) }, d = m === 'POST' ? await lireJson(req, 400000) : {}, bt = m === 'POST' ? d.boutique : u.searchParams.get('b'), k = p.slice('/api/admin/v2/tarifs'.length);
      /* a new dish on the menu (owner, 1 Jan 2027): Admin › Menus › Menu Gourmet › « Ajouter un plat » */
      if (p === '/api/admin/plat') { const l = boutiqueDe(moi); if (l && (d.boutiques || []).some(b => b !== l)) throw new Err(403, 'Vous gérez une autre boutique.'); let id = ''; const n = sauver(x => { x.produits ||= {}; id = TARIFS.creer(x, d, f => typeof f === 'string' && f.startsWith('/api/photos/') && PHOTO.test(f.slice(12)) && fs.existsSync(path.join(DATA, 'photos', f.slice(12))), C, Err); }); return envoyer({ ...etatAdmin(n), id }); }
      if (m === 'GET' && k === '/tva') { const de = u.searchParams.get('de') || '', a = u.searchParams.get('a') || ''; if (![de, a].every(x => /^\d{4}-\d{2}-\d{2}$/.test(x)) || de > a) throw new Err(400, 'Choisissez deux dates dans l’ordre.'); const L = TARIFS.journalTva(toutes(), de, a, jourParis); return envoyer({ lignes: L.length, csv: TARIFS.csvTva(L) }); }
      if (!Object.hasOwn(JOURS, bt || '')) throw new Err(400, 'Choisissez une boutique.');
      const etatT = z => ({ ...TARIFS.etat(z, bt, C), liens: MENUS_EXT.liens(z, bt, BOUTIQUES[bt]) });
      if (m === 'GET' && !k) return envoyer(etatT(s)); if (m === 'POST' && k === '/liens') return envoyer(etatT(sauver(x => MENUS_EXT.ecrireLiens(x, bt, d.liens, Err)))); if (m === 'GET' && k === '/export') return envoyer({ csv: TARIFS.exporter(s, bt, C) });
      if (m === 'POST' && k === '/budgets') return envoyer(etatT(sauver(x => TARIFS.ecrireBudgets(x, bt, d.budgets, C, Err))));
      if (m === 'POST' && k === '/formules') return envoyer(etatT(sauver(x => TARIFS.ecrireFormules(x, bt, d.formules, C, Err))));
      if (m === 'POST' && k === '/menu') { if (typeof d.texte !== 'string' || d.texte.length > 300000) throw new Err(400, 'Texte manquant ou trop long.'); const l = MENUS_EXT.lireMenu(d.texte); if (!l.length) throw new Err(400, 'Aucun plat trouvé. Copiez toute la page du menu : les noms et les prix en euros doivent être dans le texte.'); if (l.length > 300) throw new Err(400, 'Plus de 300 plats : copiez le menu en plusieurs fois.');
        const E = TARIFS.etat(s, bt, C).plats, A = TARIFS.apercu(s, bt, MENUS_EXT.enCsv(l, E), C, Err), pris = new Set(A.lignes.map(x => x.id)); for (const x of A.lignes) if (MENUS_EXT.pareil(x, E.find(p => p.id === x.id))) { x.pareil = true; x.coche = false; } return envoyer({ ...A, menu: true, source: Object.hasOwn(MENUS_EXT.PLATEFORMES, d.source || '') ? d.source : '', horsMenu: E.filter(p => p.vendu && p.enVente && p.retrait !== null && !p.menus && !/^menu-/.test(p.id) && !pris.has(p.id)).map(p => ({ ...p, enMenu: C.enMenu.has(p.id) })) }); }
      if (m === 'POST' && !k) return envoyer(etatT(sauver(x => TARIFS.ecrire(x, bt, d.plats, C, Err)))); if (m === 'POST' && k === '/apercu') return envoyer(TARIFS.apercu(s, bt, d.csv, C, Err)); if (m === 'POST' && k === '/publier') return envoyer(etatT(sauver(x => { TARIFS.publier(x, bt, d.lignes, C, Err); MENUS_EXT.noter(x, bt, d.source); }))); }
    if (p === '/api/admin/v2/fiches') { if (m === 'POST') { const d = await lireJson(req); return envoyer(LEGAL.etat(sauver(x => LEGAL.ecrire(x, d, CARTE, PLATS, Err)), CARTE, PLATS)); } return envoyer(LEGAL.etat(s, CARTE, PLATS)); }
    if (p === '/api/admin/v2/codes') { if (m === 'POST') { const d = await lireJson(req); return envoyer(CODES.etat(sauver(x => CODES.regler(x, d, BOUTIQUES, Err)), BOUTIQUES)); } return envoyer(CODES.etat(s, BOUTIQUES)); }
    if (p === '/api/admin/v2/enseigne') { if (m === 'POST') { const n = ENS.lireEnseigne(await lireJson(req), Err); return envoyer(ENS.etat(sauver(x => { x.enseigne = n; }), BOUTIQUES)); } return envoyer(ENS.etat(s, BOUTIQUES)); }
    /* add, change or remove a shop (Jeff, 25 Dec 2026). The address is looked up on the national address base for the delivery distances. */
    if (m === 'POST' && p === '/api/admin/v2/adresses') { const d = await lireJson(req); return envoyer({ lieux: await V2.chercherLieux(d.q, d.ville) }); }
    if (m === 'POST' && p === '/api/admin/v2/boutique') { const d = await lireJson(req), b = d.boutique || '', lieu = async a => (await V2.localiser(a, 'sophia')).point || null; let id = b;
      if (d.action === 'ajouter') { const c = ENS.lireCoordonnees(d, Err), pt = await lieu(c.adresse); sauver(x => { id = ENS.ajouterBoutique(x, c, pt, BOUTIQUES, Err); }); }
      else if (!estBtq(b)) throw new Err(400, 'Boutique inconnue.');
      else if (d.action === 'modifier') { const offi = ENS.OFFICIELLES.includes(b), c = ENS.lireCoordonnees(d, Err, !offi), meme = c.adresse === BOUTIQUES[b].adresse && ENS.COORD[b], pt = meme || await lieu(c.adresse) || null;
        if (!offi && Object.entries(BOUTIQUES).some(([k, y]) => k !== b && y.nom.toLowerCase() === c.nom.toLowerCase())) throw new Err(409, 'Une boutique porte déjà ce nom.');
        if (offi && !pt) throw new Err(400, 'Adresse introuvable sur la carte. Vérifiez le numéro, la rue, le code postal et la ville.'); sauver(x => ENS.modifierBoutique(x, b, c, pt)); }
      else if (d.action === 'retirer') { if (ENS.OFFICIELLES.includes(b)) throw new Err(400, 'Cette boutique ne peut pas être retirée. Masquez-la.');
        if (toutes().some(o => o.boutique === b) || ventesImportees().lignes.some(l => l.b === b)) throw new Err(409, 'Cette boutique a déjà des commandes ou des ventes : elles doivent être gardées. Masquez-la plutôt.');
        if ((s.utilisateurs || []).some(u => u.boutique === b)) throw new Err(409, 'Un compte est rattaché à cette boutique. Changez-le d’abord dans Utilisateurs.');
        if ((s.menus || []).some(mn => mn.boutique === b)) throw new Err(409, 'Un menu est rattaché à cette boutique. Changez-le d’abord dans Menus.'); sauver(x => ENS.retirerBoutique(x, b)); }
      else throw new Err(400, 'Action inconnue.');
      return envoyer({ ...ENS.etat(reglages(), BOUTIQUES), id }); }
    if (m === 'POST' && p === '/api/admin/v2/point') { const b = await lireJson(req); return envoyer(ENS.etat(sauver(x => ENS.ecrirePoint(x, b.boutique, b, Err)), BOUTIQUES)); }
    if (m === 'POST' && p === '/api/admin/v2/groupes') return envoyer({ ok: true, reglages: GROUPES.regler(await lireJson(req)) });
    if (p.startsWith('/api/admin/v2/') && await V2.routeAdmin(req, res, u, s, envoyer)) return;
    if (m === 'POST' && p === '/api/admin/moi/langue') { const b = await lireJson(req); if (!['fr', 'en'].includes(b.langue)) throw new Err(400, 'Langue inconnue.'); sauver(x => { x.utilisateurs = x.utilisateurs.map(u => u.id === moi.id ? { ...u, langue: b.langue } : u); }); return envoyer({ langue: b.langue }); }
    if (m === 'POST' && p === '/api/admin/moi/theme') { const b = await lireJson(req); if (!THEMES_OS.includes(b.os)) throw new Err(400, 'Thème inconnu.'); sauver(x => { x.utilisateurs = x.utilisateurs.map(u => u.id === moi.id ? { ...u, os: b.os } : u); }); return envoyer({ os: b.os }); }
    /* own account: change one's password (clears the "default password" flag) */
    if (m === 'POST' && p === '/api/admin/moi/motdepasse') {
      const b = await lireJson(req), h = await scrypt(String(b.ancien || '').slice(0, 200), moi.sel);
      if (!egal(h, moi.hash)) throw new Err(400, 'Mot de passe actuel incorrect.');
      if (typeof b.nouveau !== 'string' || b.nouveau.length < 3 || b.nouveau.length > 200) throw new Err(400, 'Nouveau mot de passe : 3 caractères minimum.');
      const sel = crypto.randomBytes(16).toString('base64'), hash = await scrypt(b.nouveau, sel);
      const n = sauver(x => { x.utilisateurs = x.utilisateurs.map(u => u.id === moi.id ? { ...u, sel, hash, v: (u.v || 0) + 1, defaut: false } : u); });
      return envoyer({ ok: true }, 200, { 'set-cookie': session(n, n.utilisateurs.find(u => u.id === moi.id)) });
    }
    /* accounts (admin only): create, change tabs, activate, reset password, delete */
    if (m === 'GET' && p === '/api/admin/utilisateurs') return envoyer(s.utilisateurs.map(vueU));
    if (m === 'POST' && p === '/api/admin/utilisateurs') {
      const b = await lireJson(req), L = s.utilisateurs, cible = L.find(u => u.id === b.id), secs = l => Array.isArray(l) ? [...new Set(l.filter(x => SECTIONS.includes(x)))] : null;
      const admins = l => l.filter(u => u.role === 'admin' && u.actif !== false).length;
      if (b.action === 'creer') {
        const nom = String(b.nom || '').trim().toLowerCase(); if (!NOM_U.test(nom)) throw new Err(400, 'Nom : 2 à 30 lettres minuscules, chiffres, point, tiret.'); if (L.some(u => u.nom === nom)) throw new Err(400, 'Ce nom existe déjà.');
        if (typeof b.motdepasse !== 'string' || b.motdepasse.length < 3 || b.motdepasse.length > 200) throw new Err(400, 'Mot de passe : 3 caractères minimum.');
        const role = b.role === 'admin' ? 'admin' : 'utilisateur', sections = secs(b.sections) || []; if (role !== 'admin' && !sections.length) throw new Err(400, 'Cochez au moins un onglet.');
        const sel = crypto.randomBytes(16).toString('base64'), hash = await scrypt(b.motdepasse, sel);
        sauver(x => { x.utilisateurs.push({ id: crypto.randomBytes(6).toString('hex'), nom, sel, hash, role, sections: role === 'admin' ? SECTIONS : sections, boutique: btqChoix(b.boutique, role), actif: true, v: 1, defaut: false }); });
      } else {
        if (!cible) throw new Err(404, 'Compte introuvable.');
        if (b.action === 'modifier') { const sections = secs(b.sections), role = b.role === 'admin' ? 'admin' : b.role === 'utilisateur' ? 'utilisateur' : cible.role, actif = typeof b.actif === 'boolean' ? b.actif : cible.actif !== false;
          const apres = L.map(u => u.id === cible.id ? { ...u, role, actif } : u); if (!admins(apres)) throw new Err(400, 'Il faut garder au moins un administrateur actif.'); if (cible.id === moi.id && (!actif || role !== 'admin')) throw new Err(400, 'Vous ne pouvez pas retirer vos propres droits d’administrateur.');
          sauver(x => { x.utilisateurs = x.utilisateurs.map(u => u.id === cible.id ? { ...u, role, actif, sections: role === 'admin' ? SECTIONS : (sections || u.sections || []), boutique: btqChoix(b.boutique, role, u.boutique || ''), v: (u.v || 0) + 1 } : u); }); }
        else if (b.action === 'motdepasse') { if (typeof b.motdepasse !== 'string' || b.motdepasse.length < 3 || b.motdepasse.length > 200) throw new Err(400, 'Mot de passe : 3 caractères minimum.');
          const sel = crypto.randomBytes(16).toString('base64'), hash = await scrypt(b.motdepasse, sel); sauver(x => { x.utilisateurs = x.utilisateurs.map(u => u.id === cible.id ? { ...u, sel, hash, v: (u.v || 0) + 1, defaut: false } : u); }); }
        else if (b.action === 'supprimer') { if (cible.id === moi.id) throw new Err(400, 'Vous ne pouvez pas supprimer votre propre compte.'); if (!admins(L.filter(u => u.id !== cible.id))) throw new Err(400, 'Il faut garder au moins un administrateur actif.'); sauver(x => { x.utilisateurs = x.utilisateurs.filter(u => u.id !== cible.id); }); }
        else throw new Err(400, 'Action inconnue.');
      }
      return envoyer(reglages().utilisateurs.map(vueU));
    }
    // customers' data and money need a password of 12+ characters (set with the one-time link)
    /* owner's choice (2 Dec 2026): any password of 3+ characters unlocks everything; only "no password at all" is refused */
    const exigerFort = () => { /* every account has a password; tab rights are checked above */ };
    if (/^\/api\/admin\/clients(\/|$)/.test(p)) return COMPTES.routeAdmin(req, u, envoyer);
    /* MamaBoon Club dashboard (owner, 20 Dec 2026): customers, statuses, points, covers, basket, channels; a shop account sees its shop only */
    if (m === 'GET' && p === '/api/admin/club') { const de = u.searchParams.get('de') || '2000-01-01', a = u.searchParams.get('a') || '2999-12-31', bq = boutiqueDe(moi) || u.searchParams.get('b') || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(de) || !/^\d{4}-\d{2}-\d{2}$/.test(a) || (bq && !BOUTIQUES[bq])) throw new Err(400, 'Période ou boutique invalide.'); return envoyer(CLUB.tableau({ de, a, b: bq })); }
    /* Boon Brain calendar (calendrier.mjs): read by everyone signed in; adding and removing events is for the administrator */
    if (m === 'GET' && p === '/api/admin/calendrier') { const de = u.searchParams.get('de') || new Date().toISOString().slice(0, 10), a = u.searchParams.get('a') || '2999-12-31';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(de) || !/^\d{4}-\d{2}-\d{2}$/.test(a)) throw new Err(400, 'Dates invalides.'); return envoyer({ ...CAL.etat(), evenements: CAL.liste({ de, a }) }); }
    if (m === 'POST' && p === '/api/admin/calendrier') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); return envoyer(CAL.ajouter(await lireJson(req))); }
    if (m === 'POST' && p === '/api/admin/calendrier/retirer') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); CAL.retirer(String((await lireJson(req)).id || '')); return envoyer({ ok: true }); }
    /* automatic e-mails to members, and suggestions by margin (owner, 31 Dec 2026) */
    if (p === '/api/admin/club/campagnes') { if (m === 'POST') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); return envoyer(CAMPAGNES.regler(await lireJson(req))); } return envoyer(CAMPAGNES.etat()); }
    /* AIsight and Boon Factory (owner, 31 Dec 2026): administrator only, see droitsRoute */
    if (p === '/api/admin/canaux') { if (m === 'POST') { const d = await lireJson(req); if (d.couts) CANAUX.noterCouts(d.couts); else CANAUX.regler(d); return envoyer({ ok: true }); } const bq = u.searchParams.get('b') || ''; if (bq && !Object.hasOwn(BOUTIQUES, bq)) throw new Err(400, 'Boutique inconnue.'); return envoyer(CANAUX.tableau({ jours: Number(u.searchParams.get('jours') || 30), b: bq })); }
    if (p === '/api/admin/entreprises') return envoyer(m === 'POST' ? ENTREPRISES.agir(await lireJson(req), moi) : ENTREPRISES.etat(u.searchParams.get('mois') || ''));
    if (m === 'GET' && p === '/api/admin/entreprises/facture') { const h = ENTREPRISES.page(u.searchParams.get('num') || ''); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' }); return res.end(h); }
    if (p === '/api/admin/partenaires') return envoyer(m === 'POST' ? PARTENAIRES.agir(await lireJson(req)) : PARTENAIRES.etat());
    if (p === '/api/admin/objectif') return envoyer(m === 'POST' ? OBJECTIF.noter(await lireJson(req)) : OBJECTIF.etat());
    if (m === 'GET' && p === '/api/admin/reseau') return envoyer(RESEAU.comparer({ jours: Number(u.searchParams.get('jours') || 30) }));
    if (m === 'GET' && p === '/api/admin/previsions') return envoyer(PREVISIONS.etat(u.searchParams.get('b') || '', u.searchParams.get('jour') || ''));
    if (m === 'GET' && p === '/api/admin/aisight') { const bq = u.searchParams.get('b') || ''; if (bq && !Object.hasOwn(BOUTIQUES, bq)) throw new Err(400, 'Boutique inconnue.'); return envoyer({ ...AISIGHT.tableau({ jours: Number(u.searchParams.get('jours') || 30), b: bq }), ia: !!(s.ia?.fournisseur && s.ia?.modele && k(s.ia.fournisseur, 'apiKey', s)) }); }
    if (m === 'GET' && p === '/api/admin/aisight/meilleures') { const bq = u.searchParams.get('b') || ''; if (bq && !Object.hasOwn(BOUTIQUES, bq)) throw new Err(400, 'Boutique inconnue.'); return envoyer(AISIGHT.meilleures({ par: u.searchParams.get('par') || 'mois', recul: Number(u.searchParams.get('recul') || 0), b: bq })); }
    if (m === 'POST' && p === '/api/admin/aisight/pub') return envoyer(AISIGHT.reglerPub(await lireJson(req)));
    if (m === 'POST' && p === '/api/admin/aisight/ia') { const b = await lireJson(req), f = s.ia?.fournisseur, mod = s.ia?.modele; if (!f || !mod || !k(f, 'apiKey', s)) throw new Err(400, 'Réglez d’abord la clé et le modèle (Réglages de l’IA).'); if (b.b && !Object.hasOwn(BOUTIQUES, b.b)) throw new Err(400, 'Boutique inconnue.'); limite('ia', 80, 864e5);
      const q = `Chiffres marketing :\n${AISIGHT.resume(AISIGHT.tableau({ jours: b.jours, b: b.b || '' })).slice(0, 20000)}\n\nQue dois-je faire en premier ?`; let t = '';
      if (f === 'anthropic') { const r2 = await appelIA(s, f, '/v1/messages', { model: mod, max_tokens: 1500, system: AISIGHT_SYS, messages: [{ role: 'user', content: q }] }); t = (r2.content || []).filter(x => x?.type === 'text').map(x => x.text).join('\n'); }
      else { const r2 = await appelIA(s, f, '/v1/chat/completions', { model: mod, messages: [{ role: 'system', content: AISIGHT_SYS }, { role: 'user', content: q }] }); t = r2.choices?.[0]?.message?.content || ''; }
      return envoyer({ texte: String(t).slice(0, 8000) || 'Pas de réponse.' }); }
    if (env.MB_NOM && p.startsWith('/api/admin/solution')) throw new Err(404, 'Page introuvable.'); /* the Factory belongs to MamaBoon, not to the restaurants it makes */
    if (p === '/api/admin/solution') return envoyer(m === 'POST' ? SOLUTION.agir(await lireJson(req), moi) : SOLUTION.etat());
    if (m === 'GET' && p === '/api/admin/solution/site') { const f = u.searchParams.get('fichier') === '1', x = SOLUTION.site(u.searchParams.get('id') || '', f);
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...(f ? { 'content-disposition': `attachment; filename="${x.nom}"` } : {}), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' }); return res.end(x.html); }
    if (p === '/api/admin/studio') return envoyer(m === 'POST' ? STUDIO.agirSite(await lireJson(req), moi) : STUDIO.etat());
    if (m === 'POST' && p === '/api/admin/studio/applis') return envoyer(STUDIO.agirApplis(await lireJson(req), moi));
    if (p === '/api/admin/ingredients-reserves') { if (m === 'POST') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); return envoyer(REMISE.reglerReserves(await lireJson(req))); } return envoyer(REMISE.reserves()); }
    if (p === '/api/admin/marges') { const d = m === 'POST' ? await lireJson(req) : null, bt = d ? d.boutique : u.searchParams.get('b'); if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.'); return envoyer(d ? MARGES.regler(d, bt) : MARGES.etat(s, bt)); }
    if (m === 'POST' && p === '/api/admin/club/regles') { if (moi.role !== 'admin') throw new Err(403, 'Réservé à l’administrateur.'); return envoyer(CLUB.regler(await lireJson(req))); }
    if (m === 'GET' && p === '/api/admin/abonnes') { exigerFort(); return envoyer(abonnes().map(({ jeton, ...a }) => a).reverse()); }
    if (m === 'GET' && p === '/api/admin/abonnes.csv') {
      exigerFort(); const cel = v => '"' + String(v ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
      const t = '\ufeff' + [['email', 'prenom', 'langue', 'inscrit_le', 'lien_desinscription'], ...abonnes().map(a => [a.email, a.prenom, a.langue, a.le, BASE + '/inscription.html?d=' + a.jeton])].map(l => l.map(cel).join(';')).join('\r\n');
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="inscrits-mamaboon.csv"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); return res.end(t);
    }
    /* a rating of 1 or 2 = one customer to call back, until somebody says it is done */
    if (m === 'POST' && p === '/api/admin/avis/rappele') { exigerFort(); const id = String((await lireJson(req)).id || ''), l = avisL(), x = l.find(a => a.id === id); if (!x?.rappel2) throw new Err(404, 'Avis introuvable'); if (x.rappel2 === 'a_faire') { x.rappel2 = { le: new Date().toISOString(), par: moi.nom }; ecrire(FAV, l); } return envoyer({ ok: true }); }
    if (p === '/api/admin/avis/enquete') { if (m === 'POST') { const b = await lireJson(req); if (typeof b.actif !== 'boolean') throw new Err(400, 'Réglage incorrect.'); sauver(x => { x.enquete = { actif: b.actif }; }); } return envoyer({ ...ENQUETES.etat(), courriel: courrielActif() }); }
    if (m === 'GET' && p === '/api/admin/activite') { const j = u.searchParams.get('jour') || ''; if (!/^\d{4}-\d\d-\d\d$/.test(j)) throw new Err(400, 'Jour incorrect.'); return envoyer(ACTIVITE.liste(j, u.searchParams.get('qui') || '')); }
    if (p === '/api/admin/cloture') { const q = m === 'POST' ? await lireJson(req) : { boutique: u.searchParams.get('b') || '', mois: u.searchParams.get('mois') || '' }, bm = boutiqueDe(moi); if (!Object.hasOwn(BOUTIQUES, q.boutique || '') || bm && bm !== q.boutique) throw new Err(400, 'Jour ou boutique incorrect.');
      if (m === 'POST') return envoyer(CLOTURES.fermer(q, moi), 201); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(q.mois)) throw new Err(400, 'Mois incorrect.'); return envoyer(CLOTURES.mois(q.mois, q.boutique)); }
    if (m === 'GET' && p === '/api/admin/avis') { exigerFort(); return envoyer(avisL().reverse()); }
    if (m === 'GET' && p === '/api/admin/avis.csv') {
      exigerFort(); const cel = v => '"' + String(v ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
      const t = '﻿' + [['recu_le', 'note', 'boutique', 'message', 'plat_souhaite', 'idee', 'prenom', 'email', 'reponse_souhaitee', 'page'], ...avisL().reverse().map(a => [a.le, a.note ?? '', a.boutique, a.message, a.plats, a.idees, a.prenom, a.email, a.rappel ? 'oui' : '', a.page])].map(l => l.map(cel).join(';')).join('\r\n');
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="avis-mamaboon.csv"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); return res.end(t);
    }
    if (m === 'POST' && p === '/api/admin/avis/retirer') { exigerFort(); const id = String((await lireJson(req)).id || ''); ecrire(FAV, avisL().filter(a => a.id !== id)); return envoyer({ ok: true }); }
    if (m === 'POST' && p === '/api/admin/abonnes/retirer') { exigerFort(); const e = String((await lireJson(req)).email || ''); ecrire(FA, abonnes().filter(a => a.email !== e)); return envoyer({ ok: true }); }
    if (m === 'POST' && (r = p.match(/^\/api\/admin\/hubrise\/(connecter|deconnecter|refs|actif|envoyer)$/))) {
      exigerFort(); const b = await lireJson(req), bt = b.boutique;
      if (['connecter', 'deconnecter', 'refs'].includes(r[1]) && !Object.hasOwn(JOURS, bt)) throw new Err(400, 'Boutique inconnue');
      if (r[1] === 'connecter') {
        if (!configure('hubrise', s)) throw new Err(400, 'Enregistrez d’abord les identifiants HubRise.');
        const etat = crypto.randomBytes(24).toString('base64url'); sauver(x => { x.hubrise.attente = { etat, boutique: bt, exp: Date.now() + 6e5 }; });
        return envoyer({ url: HUB.auth + '/authorize?' + new URLSearchParams({ redirect_uri: BASE + '/api/hubrise/retour', client_id: k('hubrise', 'clientId', s), scope: 'location[orders.write]', state: etat, country: 'FR', name: ENS.marque() + ' ' + BOUTIQUES[bt].nom }) });
      }
      if (r[1] === 'deconnecter') {
        const j = jetonHub(bt, s); if (j) { try { await fetch(HUB.auth + '/revoke', { method: 'POST', headers: { authorization: basicHub(s), 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: j }).toString(), signal: AbortSignal.timeout(10000) }); } catch { /* removed here anyway */ } }
        return envoyer(etatAdmin(sauver(x => { const c = x.hubrise.boutiques[bt]; if (c) { delete c.jeton; delete c.lieu; } if (!Object.values(x.hubrise.boutiques).some(q => q.jeton)) x.hubrise.actif = false; })));
      }
      if (r[1] === 'refs') {
        if (!b.refs || typeof b.refs !== 'object' || Array.isArray(b.refs)) throw new Err(400, 'Liste invalide');
        const ok = new Set(produits(s).map(q => q.id)), l = {}; for (const [id, v] of Object.entries(b.refs)) { const t = texte(v, 40, 'Code', false); if (!ok.has(id)) continue; if (t && !/^[\w.:-]+$/.test(t)) throw new Err(400, 'Code invalide : ' + t); if (t) l[id] = t; }
        const rp = texte(b.refPaiement, 40, 'Code paiement', false); if (rp && !/^[\w.:-]+$/.test(rp)) throw new Err(400, 'Code paiement invalide');
        return envoyer(etatAdmin(sauver(x => { x.hubrise.boutiques[bt] = { ...(x.hubrise.boutiques[bt] || {}), refs: l, refPaiement: rp }; })));
      }
      if (r[1] === 'actif') { if (b.actif === true && !Object.values(s.hubrise.boutiques).some(q => q.jeton)) throw new Err(400, 'Reliez d’abord une boutique.'); return envoyer(etatAdmin(sauver(x => { x.hubrise.actif = b.actif === true; }))); }
      const o = lireCmd(b.id); if (!['boutique', 'facture'].includes(o.methode) && !o.payeLe) throw new Err(400, 'Cette commande n’est pas payée.');
      const { jeton, ...x } = await envoyerZelty(o.id); return envoyer(x);
    }
    if (m === 'GET' && p === '/api/admin/state') return envoyer({ ...etatAdmin(s), moi: vueU(moi) });
    if (m === 'GET' && p === '/api/admin/orders') return envoyer(toutes().slice(0, 300).map(({ jeton, ...o }) => o));
    if (m === 'POST' && p === '/api/admin/settings') {
      const b = await lireJson(req, 1e6); /* all the owner's menus travel together, with long introductions */
      for (const k of Object.keys(b)) if (!SETTINGS_SECTION[k] || !peut(moi, SETTINGS_SECTION[k])) throw new Err(403, 'Accès réservé : demandez à l’administrateur d’ouvrir cet onglet pour votre compte.');
      if (b.remiseEquipe !== undefined && !(Number.isInteger(b.remiseEquipe) && b.remiseEquipe >= 0 && b.remiseEquipe <= 50)) throw new Err(400, 'Remise : un nombre entier entre 0 et 50.');
      if (b.croisiere !== undefined) { const c = b.croisiere;
        if (!c || typeof c !== 'object' || Array.isArray(c) || (c.theme !== undefined && !CR_THEMES.includes(c.theme)) || (c.fond !== undefined && c.fond !== '' && !IMG_UP.test(String(c.fond))) || (c.bande !== undefined && c.bande !== '' && c.bande !== 'off' && !IMG_UP.test(String(c.bande)))
          || (c.photos !== undefined && (!c.photos || typeof c.photos !== 'object' || Array.isArray(c.photos) || Object.keys(c.photos).length > 30 || Object.entries(c.photos).some(([k, v]) => !/^[a-z][a-z-]{1,30}$/.test(k) || (v !== '' && !IMG_UP.test(String(v))))))) throw new Err(400, 'Réglage Menu Croisière invalide.'); }
      if (b.franchise !== undefined) { const f = b.franchise, S = (v, n) => v === undefined || (typeof v === 'string' && v.length <= n && !/[<>\u0000-\u0008]/.test(v));
        if (!f || typeof f !== 'object' || Array.isArray(f) || (f.actif !== undefined && typeof f.actif !== 'boolean') || !S(f.titre, 80) || !S(f.accroche, 240) || !S(f.intro, 1200) || !S(f.question, 240) || !S(f.bouton, 40) || !S(f.email, 120) || (f.photo !== undefined && f.photo !== '' && !IMG_UP.test(String(f.photo))) || (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email))
          || (f.atouts !== undefined && (!Array.isArray(f.atouts) || f.atouts.length > 4 || f.atouts.some(a => !Array.isArray(a) || a.length !== 2 || !S(a[0], 80) || !S(a[1], 800))))
          || [f.apports, f.delais, f.experiences].some(l => l !== undefined && (!Array.isArray(l) || l.length > 8 || l.some(a => !a || !S(a, 60))))
          /* every text of the franchise section editable (owner, 7 Dec 2026) */
          || !S(f.sur, 40) || !S(f.legende, 120) || !S(f.recrute, 40) || !S(f.formTitre, 80) || !(f.pack === undefined || (typeof f.pack === 'string' && f.pack.length <= 8000 && !/[<\u0000-\u0008]/.test(f.pack)))
          /* takeover proposals: Antibes (ant) and Sophia Antipolis (soph, owner 8 Dec 2026), same fields and limits */
          || ['ant', 'soph'].some(s => { const a = f[s]; return a !== undefined && (!a || typeof a !== 'object' || Array.isArray(a) || Object.keys(a).some(k => !['badge', 'titre', 'accroche', 'bouton', 'post', 'visible', 'menu'].includes(k)) || (a.visible !== undefined && typeof a.visible !== 'boolean') /* show / hide the offer (owner 8 Dec 2026) */ || !S(a.menu, 40) /* menu entry text (owner 11 Dec 2026) */ || !S(a.badge, 40) || !S(a.titre, 100) || !S(a.accroche, 240) || !S(a.bouton, 40) || !(a.post === undefined || (typeof a.post === 'string' && a.post.length <= 8000 && !/[<\u0000-\u0008]/.test(a.post)))); })) throw new Err(400, 'Réglage Franchise invalide.'); }
      /* Boon Market menu entry on/off (owner, 4 Dec 2026: "make boon market hidable and hide it for now"): hidden unless visible === true */
      if (b.market !== undefined && (!b.market || typeof b.market !== 'object' || Array.isArray(b.market) || Object.keys(b.market).some(k => k !== 'visible') || typeof b.market.visible !== 'boolean')) throw new Err(400, 'Réglage Boon Market invalide.');
      if (b.imagesPlats !== undefined && !['dessins', 'photos'].includes(b.imagesPlats)) throw new Err(400, 'Images des plats : dessins ou photos.');
      /* Menus tab (owner, 3 Dec 2026): menus created by the owner, and changes to the Croisière dishes (name, price, description, hidden) */
      const TXT = (v, n, req) => (v === undefined && !req) || (typeof v === 'string' && v.length <= n && !/[<>\u0000-\u0008]/.test(v) && (!req || v.trim()));
      const PRIX = v => v === null || v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10000);
      const IMG = v => v === undefined || v === '' || IMG_UP.test(String(v)) || /^assets\/[\w/-]{1,120}\.(webp|jpg|png)$/.test(String(v));
      if (b.menus !== undefined) { const l = b.menus;
        if (!Array.isArray(l) || l.length > 20 || new Set(l.map(x => x && x.id)).size !== l.length || l.some(mn => !mn || typeof mn !== 'object' || !/^m-[a-z0-9]{4,20}$/.test(mn.id) || !TXT(mn.titre, 80, true) || !TXT(mn.accroche, 20000) /* owner, 1 Jan 2027: no character limit; this only stops a runaway paste */ || !(mn.boutique === 'deux' || estBtq(mn.boutique)) || typeof mn.publie !== 'boolean' || !IMG(mn.photo)
          || !Array.isArray(mn.groupes) || mn.groupes.length > 12 || mn.groupes.some(g => !g || !TXT(g.titre, 80, true) || !Array.isArray(g.plats) || g.plats.length > 40 || g.plats.some(d => !d || !TXT(d.nom, 100, true) || !TXT(d.desc, 600) || !PRIX(d.prix) || !IMG(d.photo)))))
          throw new Err(400, 'Menu invalide : vérifiez les titres, les noms de plats et les prix.'); }
      if (b.croisiere?.plats !== undefined) { const o = b.croisiere.plats;
        if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).length > 60 || Object.entries(o).some(([k, v]) => !/^[a-z][a-z-]{1,30}$/.test(k) || !v || typeof v !== 'object' || !TXT(v.nom, 100) || !TXT(v.desc, 800) || (v.prix !== undefined && !PRIX(v.prix)) || (v.masque !== undefined && typeof v.masque !== 'boolean')))
          throw new Err(400, 'Plats du Menu Croisière invalides.'); }
      if (b.caisse !== undefined) { const c = b.caisse, url = v => v === '' || (typeof v === 'string' && v.length <= 300 && /^https:\/\/[^\s<>"]+$/.test(v));
        if (!c || typeof c !== 'object' || Array.isArray(c) || (c.nom !== undefined && !CAISSES.includes(c.nom)) || (c.liens !== undefined && (!c.liens || typeof c.liens !== 'object' || Object.entries(c.liens).some(([k, v]) => !Object.hasOwn(BOUTIQUES, k) || !url(v))))) throw new Err(400, 'Réglage caisse invalide : liens en https://…'); }
      if (b.titresResto !== undefined) { const t = b.titresResto, court = (v, n) => typeof v === 'string' && v.length <= n && !/[<>]/.test(v);
        if (!t || typeof t !== 'object' || !TR_ROUTES.includes(t.route) || !TR_ETATS.includes(t.etat) || !court(t.ids ?? '', 300) || !court(t.note ?? '', 600)) throw new Err(400, 'Titres-restaurant : réglage invalide (pas de < ni >, textes courts).'); }
      if (b.presetsImport !== undefined) { const o = b.presetsImport;
        if (!o || typeof o !== 'object' || Array.isArray(o) || Object.entries(o).some(([k, v]) => !CANAUX_IMPORT.includes(k) || !v || typeof v !== 'object' || Object.entries(v).some(([c, h]) => !CHAMPS_IMPORT.includes(c) || typeof h !== 'string' || h.length > 80 || /[<>]/.test(h)))) throw new Err(400, 'Modèle d’import invalide.'); }
      const n = sauver(x => {
        if (b.caisse) x.caisse = { ...(x.caisse || {}), ...b.caisse, liens: { ...((x.caisse || {}).liens || {}), ...(b.caisse.liens || {}) } };
        if (b.presetsImport) x.presetsImport = { ...(x.presetsImport || {}), ...b.presetsImport };
        if (b.titresResto) x.titresResto = { ...(x.titresResto || {}), [b.titresResto.route]: { etat: b.titresResto.etat, ids: (b.titresResto.ids || '').trim(), note: (b.titresResto.note || '').trim(), le: new Date().toISOString() } };
        if (b.menus) x.menus = b.menus.map(mn => ({ id: mn.id, titre: mn.titre.trim(), accroche: (mn.accroche || '').trim(), boutique: mn.boutique, publie: mn.publie, photo: mn.photo || '', groupes: mn.groupes.map(g => ({ titre: g.titre.trim(), plats: g.plats.map(d => ({ nom: d.nom.trim(), desc: (d.desc || '').trim(), prix: d.prix ?? null, photo: d.photo || '' })) })) }));
        if (b.croisiere?.plats) { x.croisiere = { theme: 'azur', fond: '', photos: {}, ...(x.croisiere || {}) }; x.croisiere.plats = Object.fromEntries(Object.entries(b.croisiere.plats).map(([k, v]) => [k, Object.fromEntries(Object.entries({ nom: v.nom?.trim() || undefined, desc: v.desc?.trim() || undefined, prix: v.prix, masque: v.masque || undefined }).filter(([, y]) => y !== undefined))]).filter(([, v]) => Object.keys(v).length)); }
        if (b.franchise) x.franchise = { ...(x.franchise || {}), ...b.franchise };
        if (b.market) x.market = { visible: b.market.visible };
        if (b.imagesPlats) x.imagesPlats = b.imagesPlats;
        if (b.croisiere) { const c = { theme: 'azur', fond: '', photos: {}, ...(x.croisiere || {}) }; if (b.croisiere.theme) c.theme = b.croisiere.theme; if (b.croisiere.fond !== undefined) c.fond = b.croisiere.fond; if (b.croisiere.bande !== undefined) c.bande = b.croisiere.bande; if (b.croisiere.photos) c.photos = Object.fromEntries(Object.entries(b.croisiere.photos).filter(([, v]) => v)); x.croisiere = c; }
        if (b.remiseEquipe !== undefined) x.remiseEquipe = b.remiseEquipe; if (typeof b.paieBoutique === 'boolean') x.paieBoutique = b.paieBoutique;
        if (typeof b.vente === 'boolean') { if (b.vente) exigerFort(); x.vente = b.vente; }
        if (b.paypalMode === 'live' || b.paypalMode === 'sandbox') x.paypalMode = b.paypalMode;
        for (const c of ['squareMode', 'myposMode', 'paygreenMode']) if (b[c] === 'live' || b[c] === 'sandbox') { if (c === 'paygreenMode' && x[c] !== b[c]) delete x.paygreenMoyens; x[c] = b[c]; }
        if (b.methode && METHODES.includes(b.methode.id) && typeof b.methode.actif === 'boolean') { if (b.methode.actif && !configure(b.methode.id, x)) throw new Err(400, 'Enregistrez d’abord les clés.'); x.methodes[b.methode.id] = b.methode.actif; }
      });
      return envoyer({ ...etatAdmin(n), moi: vueU(moi) });
    }
    if (m === 'POST' && (r = p.match(/^\/api\/admin\/keys\/(hubrise|stancer|square|mypos|stripe|paypal|mollie|paygreen|openai|anthropic)$/))) {
      const b = await lireJson(req), f = r[1]; if (['hubrise', 'openai', 'anthropic'].includes(f)) exigerFort();
      const n = sauver(x => { const cl = { ...(x.keys[f] || {}) };
        for (const c of CHAMPS[f]) { if (b[c] === null) delete cl[c]; else if (typeof b[c] === 'string' && b[c].trim()) { const v = b[c].trim(); if ((c !== 'configPack' && /\s/.test(v)) || v.length > (c === 'configPack' ? 12000 : 400)) throw new Err(400, 'Clé illisible : recopiez-la sans espace.');
          if (f === 'stancer' && !/^s(prod|test)_/.test(v)) throw new Err(400, 'Une clé secrète Stancer commence par stest_ ou sprod_.');
          if (c === 'configPack' && !pack(v.replace(/\s/g, ''))) throw new Err(400, 'Pack de configuration myPOS illisible. Recopiez-le en entier.');
          if (f === 'stripe' && c === 'secretKey' && !/^(sk|rk)_(test|live)_/.test(v)) throw new Err(400, 'Une clé secrète Stripe commence par sk_test_ ou sk_live_.');
          if (c === 'webhookSecret' && !v.startsWith('whsec_')) throw new Err(400, 'Un secret de webhook commence par whsec_.');
          if (f === 'mollie' && c === 'apiKey' && !/^(test|live)_/.test(v)) throw new Err(400, 'Une clé Mollie commence par test_ ou live_.');
          if (f === 'paygreen' && c === 'shopId' && !/^sh_[A-Za-z0-9]{8,64}$/.test(v)) throw new Err(400, 'L’identifiant de boutique PayGreen commence par sh_.');
          if (f === 'paygreen' && c === 'secretKey' && !/^sk_[\w-]{8,}$/.test(v)) throw new Err(400, 'La clé secrète PayGreen commence par sk_ (pas la clé publique pk_).');
          if (f === 'openai' && !/^sk-[\w-]{16,}$/.test(v)) throw new Err(400, 'Une clé OpenAI commence par sk-.');
          if (f === 'anthropic' && !/^sk-ant-[\w-]{16,}$/.test(v)) throw new Err(400, 'Une clé Anthropic commence par sk-ant-.');
          cl[c] = chiffrer(c === 'configPack' ? v.replace(/\s/g, '') : v); } }
        x.keys[f] = cl; if (f === 'paygreen') delete x.paygreenMoyens; if (!configure(f, x)) x.methodes[f] = false; });
      return envoyer({ ...etatAdmin(n), moi: vueU(moi) });
    }
    if (m === 'POST' && (r = p.match(/^\/api\/admin\/test\/(stancer|square|mypos|stripe|paypal|mollie|paygreen)$/))) {
      if (!configure(r[1], s)) return envoyer({ ok: false, message: 'Clés manquantes.' });
      try { if (r[1] === 'paygreen') { const e = await FOURNISSEURS.paygreen.essai(s); sauver(x => { x.paygreenMoyens = e.moyens; }); return envoyer({ ok: e.moyens.length > 0, message: e.message }); } return envoyer({ ok: true, message: await FOURNISSEURS[r[1]].test(s) }); } catch (e) { return envoyer({ ok: false, message: e.detail || e.message }); }
    }
    if (m === 'GET' && p === '/api/admin/suivi') { const moi = hashIp(ip); return envoyer({ ...rapportSuivi(Math.min(400, Math.max(1, parseInt(u.searchParams.get('jours'), 10) || 30))), exclus: (s.suiviExclus || []).map(x => ({ id: x.h.slice(0, 8), le: x.le, moi: x.h === moi })) }); }
    /* "don't count my address" and "erase the recorded visits" (owner, 3 Dec 2026) */
    if (m === 'POST' && p === '/api/admin/suivi/exclus') {
      const b = await lireJson(req), moi = hashIp(ip);
      if (b.action === 'effacer') { for (const n of fs.readdirSync(DS)) if (/^\d{4}-\d{2}\.jsonl$/.test(n)) fs.rmSync(path.join(DS, n), { force: true }); return envoyer({ ok: true }); }
      if (!['ajouter', 'retirer'].includes(b.action) || (b.action === 'retirer' && (typeof b.id !== 'string' || !/^[\w-]{8}$/.test(b.id)))) throw new Err(400, 'Demande illisible');
      const s2 = sauver(x => { const l = (x.suiviExclus || []).filter(e => b.action === 'ajouter' ? e.h !== moi : !e.h.startsWith(b.id)); if (b.action === 'ajouter') l.push({ h: moi, le: new Date().toISOString().slice(0, 10) }); x.suiviExclus = l.slice(-20); });
      return envoyer({ exclus: (s2.suiviExclus || []).map(x => ({ id: x.h.slice(0, 8), le: x.le, moi: x.h === moi })) }); }
    if (m === 'GET' && p === '/api/admin/ventes-jour') { const mo = u.searchParams.get('mois') || '', j = u.searchParams.get('jour') || '', b = u.searchParams.get('b'), bm = boutiqueDe(moi); if (j) { if (!/^\d{4}-\d\d-\d\d$/.test(j) || !Object.hasOwn(BOUTIQUES, b || '') || bm && bm !== b) throw new Err(400, 'Jour ou boutique incorrect.'); return envoyer(QUOTIDIEN.ventes(j, b)); } if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mo)) throw new Err(400, 'Mois incorrect.'); return envoyer({ jours: QUOTIDIEN.mois(mo).filter(x => !bm || x.boutique === bm) }); }
    if (m === 'GET' && p === '/api/admin/gestion') { deduireStock(); const g = gestion(); if (!g) return envoyer({ vide: true });
      /* people without Équipe/Comptabilité/Tableau de bord do not receive salaries and hours; without Comptabilité/Stock/Tableau de bord, no bills */
      const v = vueBoutique({ ...g }, moi); if (!peutUn(moi, ['equipe', 'compta', 'pilotage'])) { v.employes = []; v.heures = []; v.candidatures = []; } if (!peutUn(moi, ['compta', 'stock', 'pilotage'])) v.depenses = []; return envoyer(v); }
    if (m === 'POST' && p === '/api/admin/gestion/reception') return envoyer(recevoirAchat(await lireJson(req)));
    if (m === 'POST' && (r = p.match(/^\/api\/admin\/gestion\/(ingredients|preparations|recettes|employes|heures|candidatures|depenses|destinations|besoins|lots|ecarts|pics|fournisseurs|pointages|caisses|comptesPlats|commandes|demandes|reglages|tout)$/))) {
      const b = await lireJson(req, 6e6), sec = r[1], g = gestion() || { v: 1 }, bq = boutiqueDe(moi);
      try { if (sec === 'tout') { const n = {}; for (const k of [...Object.keys(G_SCH), 'reglages']) if (b[k] !== undefined && peutUn(moi, SECTIONS_GESTION[k] || ['admin']) && !(bq && k === 'reglages')) n[k] = gSection(k, b[k], g[k] || {}); if (bq) { const E = empsDe({ employes: n.employes ? fusionBoutique('employes', n.employes, g.employes, bq) : g.employes }, bq); for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k] = fusionBoutique(k, n[k], g[k], bq, E); } if (n.commandes) gardeCommandes(moi, n.commandes, g.commandes || []); Object.assign(g, n); }
        else { let v = gSection(sec, sec === 'reglages' ? b.valeur : b.liste, g[sec] || {}); if (bq && Array.isArray(v)) v = fusionBoutique(sec, v, g[sec], bq, empsDe(g, bq)); if (sec === 'commandes') gardeCommandes(moi, v, g.commandes || []); g[sec] = v; } }
      catch (e) { if (e instanceof Err) throw e; throw new Err(400, `Données « ${sec} » invalides : vérifiez les champs.`); }
      g.maj = new Date().toISOString(); ecrire(FG, g); return envoyer(vueBoutique(g, moi));
    }
    if (m === 'GET' && p === '/api/admin/ventes') {
      const de = u.searchParams.get('de') || '2000-01-01', a = u.searchParams.get('a') || '2999-12-31';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(de) || !/^\d{4}-\d{2}-\d{2}$/.test(a)) throw new Err(400, 'Dates invalides.');
      const v = ventesImportees(), cle = f => { const x = k(f, 'apiKey', s); return { defini: !!x, fin: x ? x.slice(-4) : '' }; };
      const bv = boutiqueDe(moi), lignes = [...lignesSite(), ...v.lignes.map(({ h, ...x }) => x)].filter(x => { const j = jourParis(x.d); return j >= de && j <= a && (!bv || x.b === bv); });
      return envoyer({ lignes: lignes.slice(-150000), imports: v.imports, caisseAuto: Object.fromEntries(Object.keys(BOUTIQUES).map(bt => { const x = (s.caissePush || {})[bt]; return [bt, x ? { fin: x.fin, le: x.le, dernier: x.dernier || '' } : null]; })), url: BASE + '/api/caisse/ventes', ia: { fournisseur: s.ia?.fournisseur || '', modele: s.ia?.modele || '', cles: { openai: cle('openai'), anthropic: cle('anthropic') } } });
    }
    if (m === 'POST' && p === '/api/admin/ventes/import') {
      const b = await lireJson(req, 4e6);
      if (!CANAUX_IMPORT.includes(b.canal)) throw new Err(400, 'Canal inconnu.');
      if (!Object.hasOwn(BOUTIQUES, b.boutique || '')) throw new Err(400, 'Choisissez une boutique.');
      return envoyer(importerVentes(b.canal, b.boutique, texte(b.fichier, 120, 'Fichier', false).replace(/[<>"]/g, '') || 'import.csv', b.lignes));
    }
    /* automatic daily sales from each shop's till (owner, 4 Dec 2026): one secret key per shop, shown once; the server keeps only its hash */
    if (m === 'POST' && p === '/api/admin/ventes/jeton') {
      if (moi.role !== 'admin') throw new Err(403, 'Seul un administrateur peut créer ou retirer la clé d’une caisse.');
      const b = await lireJson(req), bt = b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
      if (b.retirer) { sauver(x => { x.caissePush = { ...(x.caissePush || {}) }; delete x.caissePush[bt]; }); return envoyer({ ok: true }); }
      const jeton = 'mbc_' + crypto.randomBytes(24).toString('base64url');
      sauver(x => { x.caissePush = { ...(x.caissePush || {}), [bt]: { h: crypto.createHash('sha256').update(jeton).digest('hex'), fin: jeton.slice(-4), le: new Date().toISOString(), dernier: '' } }; });
      return envoyer({ jeton, url: BASE + '/api/caisse/ventes' });
    }
    if (m === 'POST' && p === '/api/admin/ventes/retirer') {
      const id = String((await lireJson(req)).id || ''), v = ventesImportees();
      ecrire(FV, { imports: v.imports.filter(i => i.id !== id), lignes: v.lignes.filter(l => l.imp !== id) }); return envoyer({ ok: true });
    }
    if (m === 'POST' && p === '/api/admin/ia/modeles') {
      exigerFort(); const f = (await lireJson(req)).fournisseur; if (!['openai', 'anthropic'].includes(f)) throw new Err(400, 'Fournisseur inconnu.');
      const b = await appelIA(s, f, '/v1/models' + (f === 'anthropic' ? '?limit=100' : ''));
      const l = (Array.isArray(b?.data) ? b.data : []).map(x => String(x?.id || '')).filter(x => /^[\w.:-]{2,80}$/.test(x) && (f === 'anthropic' || /^(gpt|o\d|chatgpt)/.test(x)) && !/(audio|realtime|transcribe|tts|image|search|embedding|moderation)/.test(x));
      return envoyer({ modeles: f === 'openai' ? l.sort() : l });
    }
    if (m === 'POST' && p === '/api/admin/ia/reglage') {
      exigerFort(); const b = await lireJson(req);
      if (!['openai', 'anthropic'].includes(b.fournisseur) || typeof b.modele !== 'string' || !/^[\w.:-]{2,80}$/.test(b.modele)) throw new Err(400, 'Choisissez un fournisseur et un modèle.');
      if (!k(b.fournisseur, 'apiKey', s)) throw new Err(400, 'Enregistrez d’abord la clé.');
      sauver(x => { x.ia = { fournisseur: b.fournisseur, modele: b.modele }; }); return envoyer({ ok: true });
    }
    /* dish sheet from a recipe web page (schema.org Recipe), public https hosts only (owner, 3 Dec 2026) */
    if (m === 'POST' && p === '/api/admin/recette-url') {
      const b = await lireJson(req); limite('recette-url', 60, 36e5); return envoyer(await recetteDepuisUrl(String(b.url || '')));
    }
    /* dish sheet written by the AI set in Ventes (same key, model and daily limit as the analyst) */
    if (m === 'POST' && p === '/api/admin/ia/fiche') {
      const b = await lireJson(req, 60000), f = s.ia?.fournisseur, mod = s.ia?.modele; if (!f || !mod || !k(f, 'apiKey', s)) throw new Err(400, 'Aucune IA réglée : enregistrez une clé et un modèle dans l’onglet Ventes (Réglages de l’IA), ou utilisez ChatGPT.');
      const nom = texte(b.nom, 100, 'Plat'), n = Math.min(1000, Math.max(1, Math.round(Number(b.portions) || 10))), desc = texte(b.desc, 600, 'Description', false), ings = typeof b.ingredients === 'string' ? b.ingredients.slice(0, 8000) : '';
      limite('ia', 80, 864e5);
      const sys = 'Tu es chef de cuisine vietnamienne et tu écris des fiches techniques de production. Réponds uniquement par une ligne par ingrédient au format « quantité unité ingrédient » (unités : g, ml ou pc), quantités nettes pour le nombre de portions demandé, sans titre, sans étapes ni commentaire.';
      const q = `Plat : ${nom}${desc ? `\nDescription : ${desc}` : ''}\nNombre de portions : ${n}\nIngrédients de notre stock à utiliser en priorité (même nom) :\n${ings}`;
      let t = '';
      if (f === 'anthropic') { const r2 = await appelIA(s, f, '/v1/messages', { model: mod, max_tokens: 1200, system: sys, messages: [{ role: 'user', content: q }] }); t = (r2.content || []).filter(x => x?.type === 'text').map(x => x.text).join('\n'); }
      else { const r2 = await appelIA(s, f, '/v1/chat/completions', { model: mod, messages: [{ role: 'system', content: sys }, { role: 'user', content: q }] }); t = r2.choices?.[0]?.message?.content || ''; }
      return envoyer({ texte: String(t).slice(0, 8000) });
    }
    /* Production Manager: optional review of the day's plan by the AI set in Ventes */
    if (m === 'POST' && p === '/api/admin/ia/production') {
      const b = await lireJson(req, 60000), f = s.ia?.fournisseur, mod = s.ia?.modele; if (!f || !mod || !k(f, 'apiKey', s)) throw new Err(400, 'Aucune IA réglée : enregistrez une clé et un modèle dans l’onglet Ventes (Réglages de l’IA). Le plan ci-dessus fonctionne sans IA.');
      const resume = texte(b.resume, 12000, 'Plan'); limite('ia', 80, 864e5);
      const sys = 'Tu es chef de production d’une cuisine centrale vietnamienne (MamaBoon). On te donne le plan du jour calculé par des règles : tâches, durées, attentes, cuisiniers, coûts. Propose au plus 6 améliorations concrètes pour finir plus tôt et dépenser moins (ordre, regroupements, préparations la veille, taille des fournées, répartition), chacune avec le gain estimé. Réponds en français, en liste courte, sans répéter le plan.';
      let t = '';
      if (f === 'anthropic') { const r2 = await appelIA(s, f, '/v1/messages', { model: mod, max_tokens: 1200, system: sys, messages: [{ role: 'user', content: resume }] }); t = (r2.content || []).filter(x => x?.type === 'text').map(x => x.text).join('\n'); }
      else { const r2 = await appelIA(s, f, '/v1/chat/completions', { model: mod, messages: [{ role: 'system', content: sys }, { role: 'user', content: resume }] }); t = r2.choices?.[0]?.message?.content || ''; }
      return envoyer({ texte: String(t).slice(0, 8000) });
    }
    if (m === 'POST' && p === '/api/admin/ia') {
      exigerFort(); const b = await lireJson(req, 200000);
      const f = s.ia?.fournisseur, mod = s.ia?.modele; if (!f || !mod || !k(f, 'apiKey', s)) throw new Err(400, 'Réglez d’abord la clé et le modèle (Réglages de l’IA).');
      const q = texte(b.question, 1000, 'Question'), res = typeof b.resume === 'string' ? b.resume.slice(0, 20000) : '';
      limite('ia', 80, 864e5);
      const msgs = []; for (const x of [...(Array.isArray(b.historique) ? b.historique : []).slice(-8).filter(x => x && ['user', 'assistant'].includes(x.role) && typeof x.texte === 'string').map(x => ({ role: x.role, content: x.texte.slice(0, 4000) })), { role: 'user', content: `Données de ventes :\n${res}\n\nQuestion : ${q}` }]) { const l = msgs.at(-1); if (l && l.role === x.role) l.content += '\n\n' + x.content; else msgs.push({ ...x }); }
      while (msgs[0].role !== 'user') msgs.shift();
      let t = '';
      if (f === 'anthropic') { const r2 = await appelIA(s, f, '/v1/messages', { model: mod, max_tokens: 1500, system: IA_SYS, messages: msgs }); t = (r2.content || []).filter(x => x?.type === 'text').map(x => x.text).join('\n'); }
      else { const r2 = await appelIA(s, f, '/v1/chat/completions', { model: mod, messages: [{ role: 'system', content: IA_SYS }, ...msgs] }); t = r2.choices?.[0]?.message?.content || ''; }
      return envoyer({ texte: String(t).slice(0, 8000) || 'Pas de réponse.' });
    }
    if (m === 'GET' && (r = p.match(/^\/api\/admin\/cv\/([0-9a-f]{24}\.(pdf|docx?))$/))) {
      let d; try { d = fs.readFileSync(path.join(DATA, 'cv', r[1])); } catch { throw new Err(404, 'CV introuvable ou effacé (6 mois).'); }
      res.writeHead(200, { 'content-type': { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }[r[2]], 'content-disposition': 'attachment; filename="cv-' + r[1] + '"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }); return res.end(d);
    }
    if (m === 'POST' && p === '/api/admin/photo') {
      const d = await corps(req, 3e6);
      const ext = d.subarray(0, 4).toString('latin1') === 'RIFF' && d.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff ? 'jpg' : d.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png' : null;
      if (!ext) throw new Err(400, 'Image non reconnue : JPG, PNG ou WebP.');
      const n = crypto.randomBytes(12).toString('hex') + '.' + ext; fs.writeFileSync(path.join(DATA, 'photos', n), d, { mode: 0o600 });
      return envoyer({ photo: '/api/photos/' + n });
    }
    if (m === 'POST' && p === '/api/admin/lot') {
      const b = await lireJson(req); if (!Array.isArray(b.ids) || b.ids.length > 1000 || (typeof b.vendable !== 'boolean' && typeof b.masque !== 'boolean')) throw new Err(400, 'Liste invalide');
      /* the tick boxes of Boon Market: shown on the site or not, one or many (owner, 1 Jan 2027). « En vente » is kept, so a product ticked again is as it was; a hidden one is never sold (orders check it) */
      if (typeof b.masque === 'boolean') return envoyer(etatAdmin(sauver(x => { const L = new Map(produits(x).filter(q => q.rayon !== 'trattoria' && !q.supprime).map(q => [q.id, q])); for (const id of new Set(b.ids)) { const q = L.get(id); if (!q || !!q.masque === b.masque) continue; if (!x.produits[id]) { x.produits[id] = copie(q); delete x.prix[id]; } x.produits[id].masque = b.masque; } })));
      return envoyer(etatAdmin(sauver(x => { const ok = new Set(produits(x).map(q => q.id)), v = new Set(x.vendables); for (const id of b.ids) if (ok.has(id)) b.vendable ? v.add(id) : v.delete(id); x.vendables = [...v]; })));
    }
    /* a menu section: added, renamed, deleted with its dishes, put back (owner, 1 Jan 2027: « make all the menu editable ») */
    if (m === 'POST' && p === '/api/admin/rubrique') { const b = await lireJson(req); let id = typeof b.id === 'string' ? b.id : ''; const n = sauver(x => { const L = x.rubriques || [], r = L.find(y => y.id === id), fixe = !r && !FIXES_T.includes(id) && Object.hasOwn(SOUS_T, id); if (b.restaurer === true) { if (!(x.rubriquesOff || []).some(y => y.id === id)) throw new Err(404, 'Rubrique inconnue.'); rouvrir(x, id); for (const [i, q] of Object.entries(x.produits)) if (q.supprime?.avec === id) remettre(x, i); return; } if (id && !r && !fixe) throw new Err(404, 'Rubrique inconnue.');
        if (b.sens !== undefined) { if (!id) throw new Err(404, 'Rubrique inconnue.'); if (!['haut', 'bas'].includes(b.sens)) throw new Err(400, 'Déplacement inconnu.'); const V = Object.keys(SOUS_T).filter(c => !FIXES_T.includes(c)), w = V[V.indexOf(id) + (b.sens === 'haut' ? -1 : 1)]; if (!w) return; const O = ordreTout(x).filter(c => c !== id); O.splice(O.indexOf(w) + (b.sens === 'haut' ? 0 : 1), 0, id); x.ordreRubriques = O; return; }
        if (b.supprimer === true) { if (!id) throw new Err(404, 'Rubrique inconnue.'); if (Object.keys(SOUS_T).filter(c => !FIXES_T.includes(c)).length < 2) throw new Err(400, 'Gardez au moins une rubrique.'); for (const q of produits(x)) if (q.rayon === 'trattoria' && q.sous === id && !q.supprime) jeter(x, q, id); x.rubriquesOff = [...(x.rubriquesOff || []), { id, nom: SOUS_T[id], ...(r ? { mienne: true } : {}) }]; x.rubriques = L.filter(y => y.id !== id); return; }
        const nom = texte(b.nom, 40, 'Nom de la rubrique').replace(/\s+/g, ' '), plat_ = v => String(v).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); if (/[<>]/.test(nom)) throw new Err(400, 'Les caractères < et > ne sont pas acceptés.');
        if (Object.entries(SOUS_T).some(([c, v]) => c !== id && plat_(v) === plat_(nom))) throw new Err(409, `La rubrique « ${nom} » existe déjà.`);
        if (r) { x.rubriques = L.map(y => y.id === id ? { ...y, nom } : y); return; } if (fixe) { x.rubriquesNoms = { ...(x.rubriquesNoms || {}), [id]: nom }; return; } if (L.length >= 12) throw new Err(400, '12 rubriques au maximum.');
        const sl = 'r-' + (plat_(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'rubrique'); id = sl; for (let i = 2; [...L, ...(x.rubriquesOff || [])].some(y => y.id === id); i++) id = sl + '-' + i; x.rubriques = [...L, { id, nom }]; }); return envoyer({ ...etatAdmin(n), id }); }
    if (m === 'POST' && p === '/api/admin/produit') {
      const b = await lireJson(req), liste = produits(s), actuel = b.id ? liste.find(q => q.id === b.id) : null;
      if (b.id && !actuel) throw new Err(404, 'Produit introuvable');
      if (actuel?.rayon === 'trattoria') { if (b.restaurer === true) { if (!actuel.supprime) throw new Err(400, 'Ce plat est déjà sur la carte.'); return envoyer(etatAdmin(sauver(x => remettre(x, b.id)))); } if (actuel.supprime) throw new Err(400, 'Ce plat est supprimé : remettez-le d’abord.');
        if (b.supprimer === true) { if (equipeDe(b.id) || actuel.sous === 'menus') throw new Err(400, 'Ce menu se change dans ses propres réglages.'); return envoyer(etatAdmin(sauver(x => jeter(x, actuel)))); } }
      /* Boon Market products go to « Supprimés » and come back from there, like the dishes (owner, 1 Jan 2027) */
      else if (actuel) { if (b.restaurer === true) { if (!actuel.supprime) throw new Err(400, 'Ce produit est déjà dans le Boon Market.'); return envoyer(etatAdmin(sauver(x => remettre(x, b.id)))); } if (actuel.supprime) throw new Err(400, 'Ce produit est supprimé : remettez-le d’abord.'); }
      if (b.supprimer === true) { if (!actuel) throw new Err(404, 'Produit introuvable'); return envoyer(etatAdmin(sauver(x => jeter(x, actuel)))); }
      if (actuel?.plat || (actuel?.rayon === 'trattoria' && !actuel.base)) { b.rayon = actuel.rayon; b.sous = !FIXES_T.includes(actuel.sous) && Object.hasOwn(SOUS_T, b.sous || '') && !FIXES_T.includes(b.sous) ? b.sous : actuel.sous; } else if (b.rayon === 'trattoria') throw new Err(400, 'Les plats MamaBoon Traiteur ne se créent pas ici : choisissez un rayon d’épicerie.');
      const ry = RAYONS.find(q => q.id === b.rayon); if (!ry || !Object.hasOwn(ry.sous, b.sous)) throw new Err(400, 'Choisissez un rayon.');
      if (!Number.isFinite(b.prix) || b.prix < .1 || b.prix > 999) throw new Err(400, 'Prix : entre 0,10 et 999 €.');
      const photo = typeof b.photo === 'string' ? b.photo : '';
      /* allowed: no photo, the current one, the catalogue's own one, or an uploaded file */
      if (photo && photo !== (actuel?.photo || '') && photo !== (BASE_PRODUITS.find(q => q.id === b.id)?.photo || '') && !PHOTO.test(photo.replace('/api/photos/', '')) ) throw new Err(400, 'Photo invalide');
      const q = { nom: texte(b.nom, 80, 'Nom'), vn: texte(b.vn, 60, 'Nom d’origine', false), desc: texte(b.desc, 400, 'Description', false), nomEn: texte(b.nomEn, 80, 'Nom anglais', false), descEn: texte(b.descEn, 400, 'Description anglaise', false), format: texte(b.format, 30, 'Format'), prix: Math.round(b.prix * 100) / 100, rayon: b.rayon, sous: b.sous, vegetal: b.vegetal === true, masque: b.masque === true, photo };
      if (/[<>]/.test(Object.values(q).join(''))) throw new Err(400, 'Les caractères < et > ne sont pas acceptés.');
      let id = b.id;
      if (!id) { const sl = q.nom.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'produit'; id = 'p-' + sl; let i = 2; while (liste.some(z => z.id === id)) id = 'p-' + sl + '-' + i++; }
      const n = sauver(x => { x.produits[id] = { ...q, ...(!actuel || !actuel.base ? { nouveau: true } : {}) }; delete x.prix[id]; const v = new Set(x.vendables); b.vendable === true && !q.masque ? v.add(id) : v.delete(id); x.vendables = [...v]; if (b.boutiques !== undefined && q.rayon === 'trattoria') { const l = boutiqueDe(moi); TARIFS.parBoutique(x, { ...q, id }, l ? { [l]: b.boutiques?.[l] } : b.boutiques, Object.keys(JOURS), Err); } if (b.fiche && q.rayon === 'trattoria') { const a = LEGAL.publique(x, CARTE, PLATS)[id] || {}; LEGAL.ecrire(x, { fiches: { [id]: { allergenes: b.fiche.allergenes, verifie: b.fiche.verifie, alcool: !!a.al, origine: a.o || '' } } }, CARTE, PLATS, Err); } });
      return envoyer({ ...etatAdmin(n), id });
    }
    if (m === 'POST' && (r = p.match(/^\/api\/admin\/orders\/([^/]+)$/))) {
      const b = await lireJson(req); if (['payee', 'retiree', 'annulee'].includes(b.statut)) await CUISINE.qr.fermer(r[1]); /* no second payment, no cancelled order paid later */ const o = lireCmd(r[1]);
      if (b.verifier) { const n = await verifier(o.id, true); const { jeton, ...x } = n; return envoyer(x); }
      if (!['payee', 'prete', 'retiree', 'annulee'].includes(b.statut)) throw new Err(400, 'Statut inconnu');
      if (o.coursier && !o.coursier.confirme && b.statut !== 'annulee') throw new Err(400, 'Confirmez d’abord le prix de la livraison avec le client.');
      /* Ticket Restaurant deposit (owner, 18 Dec 2026): paid at pickup = deposit refunded; not collected (cancelled) = kept, unless the shop refunds it */
      if (o.acompte?.statut === 'attente' && b.statut !== 'annulee') throw new Err(400, 'L’acompte par carte n’est pas encore payé : commande pas encore confirmée.');
      if (o.acompte?.statut === 'paye') {
        if (b.statut === 'payee' || b.statut === 'retiree' || (b.statut === 'annulee' && b.acompte === 'rembourser')) { try { await rembourserAcompte(o, s); } catch (e) { console.error(o.id, 'remboursement', e.detail || e.message); throw new Err(502, 'Remboursement de l’acompte refusé : ' + (e.message || 'réessayez') + '. Statut inchangé.'); } }
        else if (b.statut === 'annulee') { o.acompte.statut = 'garde'; journal(o, `Acompte de ${eur(o.acompte.cents)} € conservé : commande non retirée`); }
      }
      if (b.statut === 'payee') { if (!['boutique', 'facture'].includes(o.methode)) throw new Err(400, 'Seul le service de paiement peut confirmer ce paiement.'); o.payeLe ||= new Date().toISOString(); }
      if (b.statut === 'prete' && !o.payeLe && !['boutique', 'facture'].includes(o.methode)) throw new Err(400, 'Cette commande n’est pas payée.');
      if (b.statut === 'annulee' && !['attente', 'annulee'].includes(o.statut)) o.annulation = { le: new Date().toISOString(), par: moi.nom, raison: '', message: '', prevenir: true };
      o.statut = b.statut; journal(o, 'Statut : ' + b.statut); ecrireCmd(o); const { jeton, ...x } = o; return envoyer(x);
    }
  }
  throw new Err(404, 'Introuvable');
}

/* local development only: also serve the site */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
function statique(req, res, u) {
  /* admin.<section>.html = the admin page opened at that section (owner, 20 Dec 2026); on EC2 the deploy writes those copies */
  const p = /^\/admin\.[a-z0-9]+\.html$/.test(u.pathname) ? '/admin.html' : u.pathname;
  const racine = path.resolve(env.MB_STATIC), f = path.resolve(racine, '.' + decodeURIComponent(p === '/' ? '/index.html' : p));
  if (!f.startsWith(racine + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('404'); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(d); });
}

const srv = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/g/')) return GROUPES.page(req, res);
    if (u.pathname.startsWith('/offres/')) return PROMOS.page(req, res, u.pathname);
    if (env.MB_STATIC && !u.pathname.startsWith('/api/')) return statique(req, res, u);
    await route(req, res, u); if (req.method === 'POST' && req.moi && res.statusCode < 400) ACTIVITE.noter(req.moi, u.pathname, req.corpsLu, req.cible); /* who did what: only what succeeded */
  } catch (e) { if (e?.status === 403 && req.moi && req.corpsLu?.action === 'rembourser') ACTIVITE.noter(req.moi, new URL(req.url, 'http://x').pathname, { action: 'refuse' }); else if (e?.status === 403 && req.moi) { const pp = new URL(req.url, 'http://x').pathname, cle = req.moi.id + pp; if (!(Date.now() - (refusVus.get(cle) || 0) < 6e4)) { if (refusVus.size > 5000) refusVus.clear(); refusVus.set(cle, Date.now()); ACTIVITE.noter(req.moi, pp, { action: 'interdit', boutique: typeof req.corpsLu?.boutique === 'string' ? req.corpsLu.boutique : new URL(req.url, 'http://x').searchParams.get('b') || '' }); } } /* a refund without approval leaves a trace too */
    const code = e instanceof Err ? e.status : 500; if (code === 500) console.error(e);
    if (!res.headersSent) { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify({ erreur: code === 500 ? 'Erreur du serveur. Réessayez.' : e.message })); }
  }
});
srv.requestTimeout = 20000;

if (process.argv[2] === 'lien-admin') {
  const t = crypto.randomBytes(24).toString('base64url');
  sauver(x => { x.admin = { ...x.admin, lien: crypto.createHash('sha256').update(t).digest('hex'), lienExp: Date.now() + 24 * 36e5 }; });
  console.log(`${BASE}/admin.html#lien=${t}`);
} else {
  srv.listen(PORT, '127.0.0.1', () => console.log(`MamaBoon API on 127.0.0.1:${PORT}, base ${BASE}`));
  process.on('SIGTERM', () => { srv.close(() => process.exit(0)); setTimeout(() => process.exit(0), 20000).unref(); });
}
