/* « Last Minute Promotion » (owner, 24 Dec 2026): portions already cooked, still good to sell, at −20 % to −30 %.
   Two lists a day and per shop: after lunch (opening time set by the manager) and from 17:00. The server alone decides price, quantity and time.
   How many are left is counted from the real orders (website, counter, delivery), so there is one single quantity and a cancelled order gives its
   portions back by itself. The kitchen confirms the portions before anything can be published; nothing is carried over to the next day. */
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
import { reglagesV2 } from './v2.mjs';
import { ferme, heuresLe, AVANT_FERMETURE } from './enseigne.mjs';

export const NOM = 'Last Minute Promotion', SERVICES = { AFTER_LUNCH: 'Après le déjeuner', FROM_17H: 'Dès 17 h' };
export const TRAJET = 30; /* minutes kept for the courier before the kitchen's limit */
export const prixPromo = (ref, bps) => Math.round(ref * (10000 - bps) / 10000);
const min = h => +h.slice(0, 2) * 60 + +h.slice(3), H = /^([01]\d|2[0-3]):[0-5]\d$/, JOUR = /^\d{4}-\d{2}-\d{2}$/, ID = /^lm-[a-z2-9]{8}$/;
const alea = n => [...crypto.randomBytes(n)].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
const paris = (t = Date.now()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
/** What a list is right now. The clock decides at every request: no timer has to run for an offer to open or to end. */
export const phase = (l, n) => l.etat !== 'publiee' ? l.etat : l.date < n.date || (l.date === n.date && n.heure >= l.fin) ? 'finie' : l.date > n.date || n.heure < l.debut ? 'programmee' : 'encours';
/** Real handover times left for one dish: inside opening hours, after the preparation time, before every limit. */
export function passages(l, x, n, { heures, prep = 0, livraison = true }) {
  const des = Math.max(min(l.debut), l.date === n.date ? min(n.heure) : 0) + prep, out = { retrait: [], livraison: [] };
  if (l.date < n.date) return out;
  for (const [de, a] of heures) for (let m = Math.ceil(min(de) / 15) * 15; m <= min(a); m += 15) { if (m < des) continue;
    if (possible(l, x, 'retrait', m)) out.retrait.push(m); if (livraison && possible(l, x, 'livraison', m)) out.livraison.push(m); }
  return out;
}
const possible = (l, x, mode, m) => mode === 'retrait' ? !!x.retrait && !!l.dernierRetrait && m <= min(l.dernierRetrait) && m <= min(x.limite || '00:00') : !!x.livraison && !!l.derniereLivraison && m <= min(l.derniereLivraison) && m + TRAJET <= min(x.limite || '00:00');

export function creerPromos(C) {
  const { Err, DATA, BOUTIQUES, HEURES, JOURS, reglages, ecrire, toutes, ecrireCmd, journal, verifier, produits, venteOk, texte } = C;
  const F = path.join(DATA, 'promos.json'), euros = c => (c / 100).toFixed(2).replace('.', ',') + ' €';
  const lire = () => { try { const d = JSON.parse(fs.readFileSync(F, 'utf8')); return { listes: d.listes || [], reglages: d.reglages || {} }; } catch (e) { if (e.code === 'ENOENT') return { listes: [], reglages: {} }; throw e; } };
  const regle = (d, b) => ({ lunch: '', attente: 5, portClient: true, ...(d.reglages[b] || {}) });
  const boutiqueOk = b => { if (!Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Choisissez une boutique.'); return b; };
  const cadre = (b, s, date) => ({ /* last pickup 15 min before closing, like every order (30 Dec 2026) */ heures: heuresLe(HEURES, b, date).map(([x, y]) => { const m = min(y) - AVANT_FERMETURE; return [x, String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')]; }), prep: reglagesV2(s).boutiques[b].prep || 0, livraison: C.V2().livraisonOuverte(s, b) });
  const jourOuvert = (b, date, s) => JOURS[b].includes(new Date(date + 'T12:00:00Z').getUTCDay()) && !ferme(s, b, date);

  /* ── sold and reserved, from the orders themselves ── */
  /* an open pickup group holds its portions too, before its orders exist. sauf = the caller's own order or place, not counted against them */
  function ventes(sauf = {}) { const r = {}; for (const x of C.reserves?.() || []) if (x.cle !== sauf.cle) for (const l of x.lignes) if (l.promo) (r[l.promo.id] ||= { q: 0, payees: 0, ca: 0, remise: 0 }).q += l.q;
    for (const o of toutes()) { if (o.test || o.statut === 'annulee' || (sauf.commande && o.id === sauf.commande)) continue; for (const l of o.lignes || []) if (l.promo) { const x = r[l.promo.id] ||= { q: 0, payees: 0, ca: 0, remise: 0 }; x.q += l.q; if (o.payeLe) { x.payees += l.q; x.ca += l.q * l.cents; x.remise += l.q * (l.promo.ref - l.cents); } } } return r; }
  const trouver = (d, id) => { for (const l of d.listes) { const x = l.lignes.find(y => y.id === id); if (x) return [l, x]; } return [null, null]; };

  /* ── basket: the line as the server sells it. A price or a rate from the browser is never read ── */
  function ligne(id, q, b) {
    if (!ID.test(id)) throw new Err(400, 'Votre panier est vide.'); if (!Number.isInteger(q) || q < 1 || q > 99) throw new Err(400, 'Quantité invalide.');
    const [l, x] = trouver(lire(), id), fini = () => new Err(409, `Offre ${NOM} terminée${x ? ' : ' + x.nom : ''}. Retirez-la du panier.`);
    if (!l || phase(l, paris()) !== 'encours') throw fini(); if (l.boutique !== b) throw new Err(409, `${x.nom} : cette offre ${NOM} est à ${BOUTIQUES[l.boutique].nom}. Retirez-la du panier.`);
    if (!venteOk(x.plat, reglages())) throw fini();
    return { id: x.plat, nom: `${x.nom} · ${NOM} −${String(x.bps / 100).replace('.', ',')} %`, format: '', q, cents: x.cents, promo: { id, ref: x.ref, bps: x.bps, lot: x.lot, version: l.version, service: l.service } };
  }
  /** ferme = when the group stops taking orders: it must be before the end of the offer. honore = the portion was already held, so the end of the sale changes nothing.
      strict = a check only, but it also refuses when nothing is left. */
  /** Last check, in the same step as the order is written (no await in between): two buyers can never both get the last portion. */
  function prendre(lignes, { boutique, date, heure, mode, essai = false, ferme = null, honore = false, strict = false, sauf = {} }) {
    const P = lignes.filter(l => l.promo); if (!P.length) return; const d = lire(), n = paris(), V = ventes(sauf);
    for (const p of P) { const [l, x] = trouver(d, p.promo.id), nom = p.nom.split(' · ')[0];
      if (!l || l.boutique !== boutique || (honore ? l.etat === 'brouillon' : phase(l, n) !== 'encours')) throw new Err(409, `Offre ${NOM} terminée : ${nom}. Retirez-la du panier.`);
      if (x.cents !== p.cents) throw new Err(409, `Le prix de ${nom} a changé. Vérifiez votre panier.`);
      if (date !== l.date) throw new Err(409, `${nom} : cette offre est à recevoir le ${l.date.split('-').reverse().slice(0, 2).join('/')} seulement.`);
      if (ferme && (ferme.date > l.date || ferme.heure > l.fin)) throw new Err(409, `${nom} : ce groupe ferme à ${ferme.heure.replace(':', ' h ')}, après la fin de l’offre (${l.fin.replace(':', ' h ')}). Retirez ce plat ou choisissez un groupe qui ferme plus tôt.`);
      if (!possible(l, x, mode === 'retrait' ? 'retrait' : 'livraison', min(heure))) throw new Err(409, !(mode === 'retrait' ? x.retrait : x.livraison) ? `${nom} : cette offre est ${mode === 'retrait' ? 'en livraison' : 'en retrait'} seulement.` : `${nom} : trop tard pour cette heure. Choisissez un créneau plus tôt ou retirez ce plat.`);
      const reste = x.q - (V[x.id]?.q || 0); if ((!essai || strict) && p.q > reste) throw new Err(409, reste > 0 ? `${nom} : plus que ${reste} portion${reste > 1 ? 's' : ''} en ${NOM}.` : `${nom} : toutes les portions sont réservées. Retirez ce plat du panier.`); }
  }
  /** Keeps only the times at which every promotion of the basket can be handed over. */
  function filtrer(jours, ids, mode) { const d = lire(), L = ids.map(i => trouver(d, i)); if (!L.length) return jours; if (L.some(([l]) => !l)) return [];
    return jours.filter(j => L.every(([l]) => l.date === j.date)).map(j => { const ok = h => L.every(([l, x]) => possible(l, x, mode, min(h))); return { ...j, libres: j.libres.filter(ok), pleins: j.pleins.filter(ok) }; }).filter(j => j.libres.length || j.pleins.length); }

  /* ── what customers see ── */
  function vuePub(l, x, V, s, n = paris()) { const reste = Math.max(0, x.q - (V[x.id]?.q || 0)), K = cadre(l.boutique, s, l.date), P = passages(l, x, n, K), J = passages(l, x, { date: l.date, heure: '00:00' }, K), tard = Math.max(J.retrait.at(-1) ?? 0, J.livraison.at(-1) ?? 0) - K.prep /* after this no handover is possible: the customer sees the real end */, h = m => m.length ? `${String(Math.floor(m.at(-1) / 60)).padStart(2, '0')}:${String(m.at(-1) % 60).padStart(2, '0')}` : null;
    return { id: x.id, plat: x.plat, nom: x.nom, ref: x.ref, cents: x.cents, bps: x.bps, reste, etat: reste ? '' : (V[x.id].payees >= x.q ? 'epuise' : 'reserve'), service: l.service, date: l.date, debut: l.debut, fin: tard > 0 && tard < min(l.fin) ? h([tard]) : l.fin, retrait: h(P.retrait), livraison: h(P.livraison), boutique: l.boutique, boutiqueNom: BOUTIQUES[l.boutique].nom }; }
  function offres(b) { const d = lire(), n = paris(), l = d.listes.filter(x => (!b || x.boutique === b) && phase(x, n) === 'encours'); if (!l.length) return []; const V = ventes(), s = reglages();
    return l.flatMap(y => y.lignes.filter(x => venteOk(x.plat, s)).map(x => vuePub(y, x, V, s, n))).filter(x => x.retrait || x.livraison).sort((a, z) => a.fin.localeCompare(z.fin) || a.nom.localeCompare(z.nom)); }
  function une(id) { const d = lire(), [l, x] = ID.test(id || '') ? trouver(d, id) : [null]; if (!l || ['brouillon', 'programmee'].includes(phase(l, paris()))) return { terminee: true, boutique: null }; if (phase(l, paris()) !== 'encours') return { terminee: true, boutique: l.boutique }; const o = offres(l.boutique).find(y => y.id === x.id); return o ? { offre: o, boutique: l.boutique } : { terminee: true, boutique: l.boutique }; }
  const signature = b => { const l = offres(b); return l.length ? crypto.createHash('sha1').update(JSON.stringify(l.map(x => [x.id, x.reste, x.cents]))).digest('hex').slice(0, 10) : ''; };
  /** Shared link /offres/{id}: a title for the chat preview, then the menu. Opening or previewing it reserves nothing. */
  function page(req, res, chemin) {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { allow: 'GET, HEAD' }); return res.end(); }
    const id = (chemin.match(/^\/offres\/(lm-[a-z2-9]{8})$/) || [])[1], r = id ? une(id) : { terminee: true }, e = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), o = r.offre, pct = o && String(o.bps / 100).replace('.', ',');
    const t = o ? `${o.nom} −${pct} % · ${euros(o.cents)}` : 'Cette offre est terminée', p = o ? `${NOM} · MamaBoon ${o.boutiqueNom}. Dernière commande : ${o.fin.replace(':', ' h ')}.` : 'Voyez les offres en cours et la carte MamaBoon.', v = '/index.html' + (id ? '?offre=' + id : '');
    const h = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(t)}</title><meta property="og:title" content="${e(t)}"><meta property="og:description" content="${e(p)}"><meta property="og:site_name" content="MamaBoon"><meta http-equiv="refresh" content="0;url=${v}"><link rel="stylesheet" href="/css/lien-groupe.css"></head><body><main><p class="logo">MamaBoon</p><h1>${e(t)}</h1><p>${e(p)}</p><p><a href="${v}">Voir l’offre et la carte</a></p></main></body></html>`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" }); res.end(req.method === 'HEAD' ? undefined : h);
  }

  /* ── the editor (administration, kitchen, counter) ── */
  const vueListe = (l, V, s, n) => { const ls = l.lignes.map(x => { const v = V[x.id] || { q: 0, payees: 0, ca: 0, remise: 0 }; return { ...x, vendues: v.q, payees: v.payees, reste: Math.max(0, x.q - v.q), ca: v.ca, remiseTotale: v.remise }; }), som = k => ls.reduce((t, x) => t + (x[k] || 0), 0);
    return { ...l, phase: phase(l, n), lignes: ls, bilan: { proposees: som('q'), vendues: som('vendues'), payees: som('payees'), restantes: som('reste'), jetees: som('jetees'), ca: som('ca'), remise: som('remiseTotale'), possible: ls.reduce((t, x) => t + x.q * x.cents, 0) } }; };
  function etat(b, date, moi) {
    boutiqueOk(b); const s = reglages(), n = paris(), d = lire(), V = ventes(); if (!JOUR.test(date || '')) date = n.date; const R = C.V2().restes(s, b);
    return { boutique: b, boutiqueNom: BOUTIQUES[b].nom, date, maintenant: n, ouvert: jourOuvert(b, date, s), heures: heuresLe(HEURES, b, date), livraison: cadre(b, s, date).livraison, reglages: regle(d, b), publier: !!moi.publie, trajet: TRAJET,
      listes: Object.fromEntries(Object.keys(SERVICES).map(k => { const l = d.listes.find(x => x.boutique === b && x.date === date && x.service === k); return [k, l ? vueListe(l, V, s, n) : null]; })),
      carte: produits(s, b).filter(p => p.rayon === 'trattoria' && !p.masque && p.prix > 0 && venteOk(p.id, s) && !/^e[a-z]-/.test(p.id)).map(p => ({ id: p.id, nom: p.nom, cents: Math.round(p.prix * 100), stock: Number.isInteger(R[p.id]) ? R[p.id] : null })),
      rembourser: toutes().filter(o => !o.test && o.boutique === b && o.statut === 'annulee' && o.payeLe && !o.rembourseLe && (o.lignes || []).some(l => l.promo)).map(o => ({ id: o.id, nom: o.client.nom, tel: o.client.tel, total: o.total })) };
  }
  const heureOu = (v, nom) => { if (v === '' || v === undefined || v === null) return ''; if (!H.test(v)) throw new Err(400, `${nom} : heure invalide.`); return v; };
  /* only what the editor may set; the reference price is today's menu price, read here */
  function lireLignes(L, vieille, s, b) {
    if (!Array.isArray(L) || L.length > 40) throw new Err(400, 'Entre 1 et 40 plats.'); const cat = produits(s, b), V = ventes(), vus = new Set();
    const out = L.map(x => { const p = cat.find(y => y.id === x?.plat && y.rayon === 'trattoria' && !y.masque && y.prix > 0); if (!p || !venteOk(p.id, s)) throw new Err(400, 'Plat inconnu ou plus en vente.');
      const n = (v, nom) => { if (!Number.isInteger(v) || v < 0 || v > 999) throw new Err(400, `${p.nom} : ${nom} entre 0 et 999.`); return v; }, dispo = n(x.dispo, 'portions disponibles'), q = n(x.q, 'quantité en promotion');
      if (!Number.isInteger(x.bps) || x.bps < 2000 || x.bps > 3000) throw new Err(400, `${p.nom} : la remise va de 20 % à 30 %.`); if (q > dispo) throw new Err(400, `${p.nom} : ${q} portions proposées, ${dispo} disponibles.`);
      const lot = texte(x.lot, 40, `${p.nom}, lot`, false), c = p.id + '|' + lot.toLowerCase(); if (vus.has(c)) throw new Err(400, `${p.nom} : ce lot est déjà dans la liste.`); vus.add(c);
      const av = vieille?.lignes.find(y => y.id === x.id && y.plat === p.id), ref = Math.round(p.prix * 100), pris = av ? V[av.id]?.q || 0 : 0; if (q < pris) throw new Err(409, `${p.nom} : ${pris} portions sont déjà réservées ou vendues.`);
      return { id: av?.id || 'lm-' + alea(8), plat: p.id, nom: p.nom, lot, dispo, q, bps: x.bps, ref, cents: prixPromo(ref, x.bps), retrait: x.retrait === true, livraison: x.livraison === true, limite: heureOu(x.limite, `${p.nom}, à remettre avant`), ...(av?.prise ? { prise: av.prise } : {}), ...(av?.jetees ? { jetees: av.jetees } : {}) }; });
    for (const y of vieille?.lignes || []) if ((V[y.id]?.q || 0) > 0 && !out.some(x => x.id === y.id)) throw new Err(409, `${y.nom} : des portions sont déjà réservées ou vendues, ce plat reste dans la liste.`);
    return out;
  }
  function publiable(l, d, s) {
    const n = paris(), b = l.boutique, nomB = BOUTIQUES[b].nom, ko = t => { throw new Err(409, t); }, R = C.V2().restes(s, b), besoin = {};
    if (l.date < n.date) ko('Cette date est passée.'); if (!jourOuvert(b, l.date, s)) ko(`MamaBoon ${nomB} est fermé ce jour-là.`); if (!l.lignes.length) ko('Ajoutez un plat.');
    if (l.service === 'AFTER_LUNCH') { const f = regle(d, b).lunch; if (!f) ko(`Indiquez d’abord l’heure de fin du déjeuner de ${nomB}.`); if (l.debut < f) ko(`Après le déjeuner : pas avant ${f}.`); } else if (l.debut < '17:00') ko('Dès 17 h : pas avant 17:00.');
    if (!l.debut || !l.fin || l.fin <= l.debut) ko('La fin des commandes doit être après le début.'); if (l.date === n.date && l.fin <= n.heure) ko('La fin des commandes est déjà passée.');
    if (!l.valide) ko('La cuisine doit d’abord confirmer les portions.'); const K = cadre(b, s, l.date);
    for (const x of l.lignes) { if (!x.q) ko(`${x.nom} : indiquez la quantité.`); if (!x.lot) ko(`${x.nom} : indiquez le lot.`); if (!x.limite) ko(`${x.nom} : indiquez l’heure limite de remise.`); if (!x.retrait && !x.livraison) ko(`${x.nom} : choisissez retrait, livraison ou les deux.`);
      const P = passages(l, x, n, K); if (!P.retrait.length && !P.livraison.length) ko(`${x.nom} : aucun retrait ni livraison possible avant les limites, dans les horaires de ${nomB} (${heuresLe(HEURES, b, l.date).map(h => h.join('–')).join(', ')}).`);
      const autre = d.listes.find(y => y.id !== l.id && y.boutique === b && y.date === l.date && ['publiee', 'suspendue'].includes(y.etat) && y.lignes.some(z => z.plat === x.plat && z.lot.toLowerCase() === x.lot.toLowerCase())); if (autre) ko(`${x.nom}, lot ${x.lot} : déjà proposé dans « ${SERVICES[autre.service]} ». Une portion ne se vend qu’une fois.`);
      besoin[x.plat] = (besoin[x.plat] || 0) + x.q - (x.prise || 0); }
    for (const [id, q] of Object.entries(besoin)) if (Number.isInteger(R[id]) && q > R[id]) ko(`${l.lignes.find(x => x.plat === id).nom} : il reste ${R[id]} portions en stock.`);
    return besoin;
  }
  /* the portions leave the counted stock of the full-price menu when they are put aside, so they can never be sold twice */
  const mettreDeCote = (l, besoin) => { for (const [id, q] of Object.entries(besoin)) { const r = C.V2().restes(reglages(), l.boutique)[id]; if (Number.isInteger(r) && q) C.V2().regleStock(l.boutique, id, r - q > 0 ? r - q : 'rupture', reglages()); } for (const x of l.lignes) x.prise = x.q; };
  function agir(b, moi) {
    const bt = boutiqueOk(b.boutique); if (moi.boutique && moi.boutique !== bt) throw new Err(403, 'Vous gérez une autre boutique.'); const s = reglages(), d = lire(), n = paris(), chef = () => { if (!moi.publie) throw new Err(403, 'Votre compte prépare la liste. Un responsable la publie.'); };
    const finir = (l, t) => { l.version++; l.journal = [...(l.journal || []), { le: new Date().toISOString(), par: moi.nom, texte: t }].slice(-60); ecrire(F, d); return etat(bt, l.date, moi); };
    if (b.action === 'reglages') { chef(); const r = b.reglages || {}; if (!Number.isInteger(r.attente) || r.attente < 2 || r.attente > 30) throw new Err(400, 'Réservation pendant le paiement : entre 2 et 30 minutes.'); d.reglages[bt] = { lunch: heureOu(r.lunch, 'Fin du déjeuner'), attente: r.attente, portClient: r.portClient !== false }; ecrire(F, d); return etat(bt, b.date, moi); }
    if (!Object.hasOwn(SERVICES, b.service || '') || !JOUR.test(b.date || '')) throw new Err(400, 'Choisissez la date et le service.');
    let l = d.listes.find(x => x.boutique === bt && x.date === b.date && x.service === b.service); if (l && b.version !== l.version) throw new Err(409, 'Cette liste a changé sur un autre écran. Rechargez-la avant de continuer.');
    if (b.action === 'enregistrer' || b.action === 'publier') {
      if (b.action === 'publier') chef(); if (l && !['brouillon', 'suspendue'].includes(l.etat)) throw new Err(409, 'Suspendez la liste avant de la modifier.');
      const x = b.liste || {}, neuf = { debut: heureOu(x.debut, 'Début'), fin: heureOu(x.fin, 'Fin des commandes'), dernierRetrait: heureOu(x.dernierRetrait, 'Dernier retrait'), derniereLivraison: heureOu(x.derniereLivraison, 'Dernier départ'), lignes: lireLignes(x.lignes, l, s, b.boutique) }, empreinte = y => JSON.stringify([y.debut, y.fin, y.dernierRetrait, y.derniereLivraison, y.lignes.map(z => [z.plat, z.lot, z.dispo, z.q, z.bps, z.retrait, z.livraison, z.limite])]);
      const pareil = l && empreinte(l) === empreinte(neuf); if (!l) { l = { id: alea(12), boutique: bt, date: b.date, service: b.service, etat: 'brouillon', version: 0, valide: null, journal: [] }; d.listes.push(l); }
      Object.assign(l, neuf); l.valide = b.cuisine === true ? { par: moi.nom, le: new Date().toISOString() } : pareil ? l.valide : null;
      if (b.action === 'enregistrer') return finir(l, 'Brouillon enregistré' + (b.cuisine === true ? ', portions confirmées par la cuisine' : ''));
      const besoin = publiable(l, d, s); mettreDeCote(l, besoin); l.etat = 'publiee'; return finir(l, phase(l, n) === 'programmee' ? `Programmée pour ${l.debut}` : 'Publiée');
    }
    if (!l) throw new Err(404, 'Liste introuvable.');
    if (b.action === 'suspendre') { if (l.etat !== 'publiee') throw new Err(409, 'Cette liste n’est pas en vente.'); l.etat = 'suspendue'; return finir(l, 'Suspendue'); }
    if (b.action === 'terminer') { chef(); if (!['publiee', 'suspendue'].includes(l.etat)) throw new Err(409, 'Cette liste n’est pas en vente.'); l.etat = 'terminee'; return finir(l, 'Terminée'); }
    if (b.action === 'quota') { chef(); const x = l.lignes.find(y => y.id === b.ligne); if (!x || !['publiee', 'suspendue'].includes(l.etat)) throw new Err(404, 'Plat introuvable.'); const pris = ventes()[x.id]?.q || 0;
      if (!Number.isInteger(b.q) || b.q < 0 || b.q > 999) throw new Err(400, 'Quantité invalide.'); if (b.q < pris) throw new Err(409, `${x.nom} : ${pris} portions sont déjà réservées ou vendues.`); if (b.q > x.dispo) throw new Err(409, `${x.nom} : ${x.dispo} portions confirmées par la cuisine.`);
      const plus = b.q - (x.prise || 0), r = C.V2().restes(s, bt)[x.plat]; if (plus > 0 && Number.isInteger(r)) { if (plus > r) throw new Err(409, `${x.nom} : il reste ${r} portions en stock.`); C.V2().regleStock(bt, x.plat, r - plus > 0 ? r - plus : 'rupture', s); x.prise = b.q; } const av = x.q; x.q = b.q; return finir(l, `${x.nom} : ${av} → ${b.q} portions`); }
    if (b.action === 'jeter') { const x = l.lignes.find(y => y.id === b.ligne); if (!x) throw new Err(404, 'Plat introuvable.'); if (!Number.isInteger(b.q) || b.q < 0 || b.q > x.q - (ventes()[x.id]?.q || 0)) throw new Err(400, 'Portions jetées : pas plus que les invendues.'); x.jetees = b.q; return finir(l, `${x.nom} : ${b.q} portions jetées`); }
    if (b.action === 'dupliquer') { const v = b.vers || {}; if (!Object.hasOwn(SERVICES, v.service || '') || !JOUR.test(v.date || '')) throw new Err(400, 'Choisissez la date et le service.'); if (d.listes.some(x => x.boutique === bt && x.date === v.date && x.service === v.service)) throw new Err(409, 'Une liste existe déjà pour ce service.');
      const autre = v.service !== l.service, c = { id: alea(12), boutique: bt, date: v.date, service: v.service, etat: 'brouillon', version: 1, valide: null, debut: autre ? '' : l.debut, fin: autre ? '' : l.fin, dernierRetrait: autre ? '' : l.dernierRetrait, derniereLivraison: autre ? '' : l.derniereLivraison, lignes: l.lignes.map(({ plat, nom, bps, ref, cents, retrait, livraison }) => ({ id: 'lm-' + alea(8), plat, nom, lot: '', dispo: 0, q: 0, bps, ref, cents, retrait, livraison, limite: '' })), journal: [{ le: new Date().toISOString(), par: moi.nom, texte: `Copiée du ${l.date}, sans les quantités ni les lots` }] };
      d.listes.push(c); ecrire(F, d); return etat(bt, v.date, moi); }
    throw new Err(400, 'Action inconnue.');
  }

  /* an online payment left unfinished gives its portions back, after asking the provider. No answer = the portions stay reserved */
  let dernier = 0, encours = false;
  async function passage(force = false) {
    if (encours || (!force && Date.now() - dernier < 2e4)) return; dernier = Date.now(); const d = lire(); if (!d.listes.length) return; encours = true;
    try { const n = paris(); for (const o of toutes()) { if (o.statut !== 'attente' || o.groupe || o.qr /* counter sale: qr-paiement.mjs closes the payment page first */ || !(o.lignes || []).some(l => l.promo)) continue; const [l] = trouver(d, o.lignes.find(x => x.promo).promo.id), tard = Date.now() - Date.parse(o.creeLe) >= regle(d, o.boutique).attente * 6e4 || (l && (l.date < n.date || (l.date === n.date && n.heure >= l.fin))); if (!tard) continue;
      try { const x = await verifier(o.id, true); if (x.statut === 'attente' && !x.payeLe) { x.statut = 'annulee'; journal(x, `Paiement non terminé à temps : portions ${NOM} remises en vente`); ecrireCmd(x); } } catch (e) { console.error('promo', o.id, e.message); } } } finally { encours = false; }
  }
  return { ligne, prendre, filtrer, offres, une, signature, page, etat, agir, passage, portClient: b => regle(lire(), b).portClient };
}
