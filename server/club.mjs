// MamaBoon Club dashboard (owner, 20 Dec 2026: « start with the CRM dashboard; change Clients to MamaBoon Club: fidélité dès le lancement, parrainage,
// statuts de membre et reconnaissance personnalisée »). Boon OS spec 10, 10.1, 11 and 12.3.
// Read-only: every figure is computed from what already exists (orders of the site and the counter, imported sales, customer accounts).
// Nothing here moves money or points; spending points, referral codes and coupons come in later releases.
//   - one customer = one account, or else one e-mail, or else one phone number (an account takes over guest orders with its e-mail or phone)
//   - status = paid spend over 12 rolling months (Discovery, Jade 300 €, Gold 900 €, Black Lotus 2 400 €: the spec's pilot values, editable)
//   - points: the ledger of points.mjs (earned and spent), for accounts only
//   - covers (spec 12.3): real covers when the order has them (o.couverts), otherwise meal-equivalents = main dishes, shown apart as an estimate
import fs from 'node:fs';
import path from 'node:path';
import { rembourseDe } from './bonus.mjs';

export const STATUTS_DEF = [{ nom: 'Discovery', seuil: 0 }, { nom: 'Jade', seuil: 30000 }, { nom: 'Gold', seuil: 90000 }, { nom: 'Black Lotus', seuil: 240000 }];
const PLATS_PRINCIPAUX = new Set(['jour', 'boons', 'banhmi', 'coms']);
const JOUR = 864e5;

export const GROUPE_DEF = { nom: 'Fidèles du mois', jours: 30, visites: 3, euros: 50 };
export function creerClub({ solde = null, toutes, ventesImportees, reglages, sauver, Err, DATA, CARTE, FORMULES = [], MENUS_EQUIPE = [] }) {
  const parId = new Map(), parNom = new Map();
  for (const s of CARTE) for (const p of s.plats) { parId.set(p.id, s.id); parNom.set(String(p.nom).toLowerCase(), s.id); }
  const repas = new Set([...FORMULES, ...MENUS_EQUIPE].map(x => x.id).filter(Boolean));
  /** a main dish (one meal) or not: drinks, desserts, starters and extras are not meals */
  const estRepas = (id, nom) => repas.has(id) || /^(ef-|formule|equipe|menu)/i.test(id || '') || PLATS_PRINCIPAUX.has(parId.get(id) || parNom.get(String(nom || '').toLowerCase()) || '');
  const regles = (s = reglages()) => { const c = s.club || {}; const st = Array.isArray(c.statuts) && c.statuts.length ? c.statuts : STATUTS_DEF; return { statuts: [...st].sort((a, b) => a.seuil - b.seuil), points: Number(c.pointsParEuro) > 0 ? Number(c.pointsParEuro) : 1, recompense: c.recompense === null ? null : c.recompense || { points: 100, cents: 500 }, groupe: { ...GROUPE_DEF, ...(c.groupe || {}) } }; };
  const comptes = () => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'clients.json'), 'utf8')); } catch { return []; } };
  const tel = t => { const d = String(t || '').replace(/[^\d+]/g, ''); return d.startsWith('+33') ? '0' + d.slice(3) : d.startsWith('0033') ? '0' + d.slice(4) : d; };
  const paris = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), heure = d => +new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', timeZone: 'Europe/Paris' }).slice(0, 2);
  const valide = o => !o.test && o.statut !== 'annulee' && o.statut !== 'attente' && !o.rembourseLe && (o.payeLe || ['boutique', 'facture'].includes(o.methode));
  const canalDe = o => o.pos ? 'comptoir' : o.source === 'kiosque' ? 'borne' : 'site';

  /** For AIsight: the same customer key as this page, the lists read once. */
  const cleClient = () => { const C = comptes(), m = new Map(C.filter(c => c.email).map(c => [c.email.toLowerCase(), c.id])), t = new Map(C.filter(c => c.tel).map(c => [tel(c.tel), c.id])); return o => client(o, m, t); };

  /** every sale as one order: site and counter orders, plus imported tickets (Zelty, Uber Eats, Deliveroo…) grouped by ticket */
  function ventes() {
    const l = toutes().filter(valide).map(o => {
      const lignes = o.lignes.map(x => ({ id: x.id, nom: x.nom, q: x.q, cents: x.cents * x.q })), repasN = lignes.reduce((t, x) => t + (estRepas(x.id, x.nom) ? x.q : 0), 0);
      return { d: o.payeLe || o.creeLe, b: o.boutique, canal: canalDe(o), cents: o.total - (o.frais || 0) - rembourseDe(o), lignes, couverts: Number(o.couverts) > 0 ? Number(o.couverts) : null, repas: repasN, service: o.service || (o.mode === 'livraison' ? 'livraison' : 'emporter'), o };
    });
    const imp = new Map();
    for (const x of ventesImportees().lignes || []) { const k = x.imp + '|' + (x.cmd || x.d); let v = imp.get(k); if (!v) imp.set(k, v = { d: x.d, b: x.b, canal: x.c || 'caisse', cents: 0, lignes: [], couverts: null, repas: 0, service: 'importe' }); v.cents += x.m || 0; v.lignes.push({ id: x.id, nom: x.p, q: x.q, cents: x.m || 0 }); if (estRepas(x.id, x.p)) v.repas += x.q; }
    return [...l, ...imp.values()];
  }

  function client(o, parMail, parTel) {
    const e = String(o.client?.email || '').toLowerCase(), t = tel(o.client?.tel), c = o.compte || (e && parMail.get(e)) || (t && parTel.get(t));
    return c ? 'c:' + c : e ? 'e:' + e : t ? 't:' + t : '';
  }

  /** the dashboard: { kpi, canaux, boutiques, heures, produits, clients, statuts, regles } for one period and one shop (or all) */
  function tableau({ de = '2000-01-01', a = '2999-12-31', b = '' } = {}) {
    const R = regles(), maint = Date.now(), V = ventes(), C = comptes(), G = R.groupe, tousO = solde ? toutes() : [];
    const parMail = new Map(C.filter(c => c.email).map(c => [c.email.toLowerCase(), c.id])), parTel = new Map(C.filter(c => c.tel).map(c => [tel(c.tel), c.id]));
    const dans = v => { const j = paris(v.d); return j >= de && j <= a && (!b || v.b === b); }, P = V.filter(dans);
    const somme = l => { const ca = l.reduce((t, v) => t + v.cents, 0), n = l.length, reel = l.filter(v => v.couverts), cv = reel.reduce((t, v) => t + v.couverts, 0), eq = l.filter(v => !v.couverts).reduce((t, v) => t + v.repas, 0);
      return { ca, commandes: n, panier: n ? Math.round(ca / n) : 0, couverts: cv, equivalents: eq, parCouvert: cv + eq ? Math.round(ca / (cv + eq)) : 0, renseignes: n ? Math.round(100 * reel.length / n) : 0 }; };
    const grouper = (cle) => { const g = {}; for (const v of P) (g[cle(v)] ||= []).push(v); return Object.fromEntries(Object.entries(g).map(([k, l]) => [k, somme(l)]).sort((x, y) => y[1].ca - x[1].ca)); };
    const produits = {}; for (const v of P) for (const x of v.lignes) { const k = x.nom || x.id; const p = (produits[k] ||= { nom: k, q: 0, ca: 0, repas: estRepas(x.id, x.nom) }); p.q += x.q; p.ca += x.cents; }
    const heures = Array.from({ length: 24 }, () => 0); for (const v of P) heures[heure(v.d)]++;

    /* customers: all time (status and points need 12 months whatever the period shown) */
    const K = new Map();
    for (const v of V) { if (!v.o) continue; const k = client(v.o, parMail, parTel); if (!k) continue; let c = K.get(k);
      if (!c) K.set(k, c = { cle: k, nom: '', email: '', tel: '', compte: k.startsWith('c:'), commandes: 0, total: 0, total12: 0, premiere: v.d, derniere: v.d, boutiques: {}, canaux: {}, plats: {} });
      const o = v.o; c.nom ||= String(o.client?.nom || '').trim(); c.email ||= o.client?.email || ''; c.tel ||= o.client?.tel || ''; c.commandes++; c.total += v.cents;
      if (maint - Date.parse(v.d) <= 365 * JOUR) c.total12 += v.cents; if (o.payeLe && v.cents > 0 && maint - Date.parse(o.payeLe) <= G.jours * JOUR) { c.gv = (c.gv || 0) + 1; c.gc = (c.gc || 0) + v.cents; } if (maint - Date.parse(v.d) <= 90 * JOUR) c.r90 = (c.r90 || 0) + 1; if (v.d < c.premiere) c.premiere = v.d; if (v.d > c.derniere) c.derniere = v.d;
      c.boutiques[v.b] = (c.boutiques[v.b] || 0) + 1; c.canaux[v.canal] = (c.canaux[v.canal] || 0) + 1; for (const x of v.lignes) c.plats[x.nom] = (c.plats[x.nom] || 0) + x.q; }
    for (const a of C) { const k = 'c:' + a.id; if (!K.has(k)) K.set(k, { cle: k, nom: '', email: a.email || '', tel: a.tel || '', compte: true, commandes: 0, total: 0, total12: 0, premiere: a.creeLe || '', derniere: '', boutiques: {}, canaux: {}, plats: {} });
      const c = K.get(k); c.nom = [a.prenom, a.nom].filter(Boolean).join(' ') || c.nom; c.email = a.email || c.email; c.tel = a.tel || c.tel; c.naissance = a.naissance || ''; c.newsletter = !!a.newsletter; c.inscrit = a.creeLe || ''; }
    const top = o => Object.entries(o).sort((x, y) => y[1] - x[1]);
    const liste = [...K.values()].map(c => {
      const st = R.statuts.filter(s => c.total12 >= s.seuil).pop() || R.statuts[0], suiv = R.statuts.find(s => s.seuil > c.total12), jours = c.derniere ? Math.floor((maint - Date.parse(c.derniere)) / JOUR) : null;
      const recentes = c.r90 || 0;
      const seg = [c.commandes === 0 ? 'inscrit sans commande' : c.commandes === 1 && jours !== null && jours <= 30 ? 'nouveau' : '', recentes >= 3 ? 'régulier' : '', st.seuil >= (R.statuts[2]?.seuil ?? Infinity) ? 'VIP' : '', c.commandes && jours > 30 ? 'inactif' : '', (c.gv || 0) >= G.visites && (c.gc || 0) >= G.euros * 100 ? G.nom : ''].filter(Boolean);
      return { nom: c.nom || '(sans nom)', email: c.email, tel: c.tel, compte: c.compte, newsletter: !!c.newsletter, naissance: c.naissance || '', commandes: c.commandes, total: c.total, panier: c.commandes ? Math.round(c.total / c.commandes) : 0,
        derniere: c.derniere, premiere: c.premiere, jours, boutique: top(c.boutiques)[0]?.[0] || '', canal: top(c.canaux)[0]?.[0] || '', favoris: top(c.plats).slice(0, 3).map(x => x[0]),
        statut: st.nom, credit12: c.total12, suivant: suiv ? { nom: suiv.nom, reste: suiv.seuil - c.total12 } : null, points: solde ? c.compte ? solde(c.cle.slice(2), tousO) : 0 : Math.floor(c.total12 / 100 * R.points), segments: seg };
    }).sort((x, y) => y.credit12 - x.credit12 || y.commandes - x.commandes);
    const statuts = Object.fromEntries(R.statuts.map(s => [s.nom, liste.filter(c => c.compte && c.statut === s.nom).length]));
    const segments = ['nouveau', 'régulier', 'VIP', 'inactif', 'inscrit sans commande', G.nom].map(s => [s, liste.filter(c => c.segments.includes(s)).length]);
    const avecCmd = liste.filter(c => c.commandes), recurrents = avecCmd.filter(c => c.commandes > 1).length;
    return {
      periode: { de, a, b }, kpi: somme(P), canaux: grouper(v => v.canal), boutiques: grouper(v => v.b), service: grouper(v => v.service), heures,
      produits: Object.values(produits).sort((x, y) => y.q - x.q).slice(0, 15),
      club: { membres: C.length, clients: avecCmd.length, recurrents, retour: avecCmd.length ? Math.round(100 * recurrents / avecCmd.length) : 0, statuts, segments },
      clients: liste.slice(0, 500), regles: { statuts: R.statuts.map(s => ({ nom: s.nom, seuil: s.seuil / 100 })), pointsParEuro: R.points, recompense: R.recompense && { points: R.recompense.points, euros: R.recompense.cents / 100 }, groupe: { ...G, du: paris(maint - G.jours * JOUR), au: paris(maint) } }
    };
  }

  /** edit the status thresholds and the points rate (admin) */
  function regler(b) {
    const st = b.statuts; if (!Array.isArray(st) || st.length < 2 || st.length > 6) throw new Err(400, 'Entre 2 et 6 statuts.');
    const S = st.map(x => ({ nom: String(x.nom || '').trim().slice(0, 30), seuil: Math.round(Number(x.seuil) * 100) })).sort((x, y) => x.seuil - y.seuil);
    if (S.some(x => !x.nom || !Number.isFinite(x.seuil) || x.seuil < 0)) throw new Err(400, 'Chaque statut a un nom et un montant positif.');
    if (S[0].seuil !== 0) throw new Err(400, 'Le premier statut commence à 0 € (dès l’inscription).');
    if (S.some((x, i) => i && x.seuil === S[i - 1].seuil)) throw new Err(400, 'Deux statuts ont le même montant.');
    const pts = Number(b.pointsParEuro); if (!(pts > 0 && pts <= 100)) throw new Err(400, 'Points par euro : entre 0,1 et 100.');
    const plus = {}, entier = (v, a, z, m) => { if (!Number.isInteger(v) || v < a || v > z) throw new Err(400, m); return v; };
    if (b.recompense !== undefined) { if (b.recompense === null) plus.recompense = null; else { const e = Number(b.recompense?.euros); if (!(e >= 0.5 && e <= 100)) throw new Err(400, 'Récompense : entre 0,50 et 100 €.'); plus.recompense = { points: entier(b.recompense.points, 1, 100000, 'Récompense : un nombre entier de points.'), cents: Math.round(e * 100) }; } }
    if (b.groupe !== undefined) { const g = b.groupe || {}, nom = String(g.nom || '').replace(/[<>]/g, '').trim().slice(0, 30), e = Number(g.euros); if (!nom || ['nouveau', 'régulier', 'VIP', 'inactif', 'inscrit sans commande'].includes(nom)) throw new Err(400, 'Donnez un nom à votre groupe.'); if (!(e >= 0 && e <= 100000)) throw new Err(400, 'Groupe : un montant positif.'); plus.groupe = { nom, jours: entier(g.jours, 1, 366, 'Groupe : entre 1 et 366 jours.'), visites: entier(g.visites, 1, 1000, 'Groupe : au moins une commande.'), euros: e }; }
    sauver(x => { x.club = { ...(x.club || {}), statuts: S, pointsParEuro: pts, ...plus }; }); return regles();
  }
  return { tableau, regler, estRepas, ventes, cleClient, comptes };
}
