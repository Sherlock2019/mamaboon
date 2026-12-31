/* « Redémarrer », first called « Tout remettre à zéro » (owner, 31 Dec 2026: « create a reset All button so all stocks, ingredient inventory start 100 portions of each dish + all apps start with 0 order or pick up »)
   and the ingredients taken out of the stock, once, when the kitchen starts an order (the owner's diagram « Combien de plats peut-on vendre aujourd'hui ? »).
   Nothing is erased: a copy of the data is made first, and the orders only leave the screens of the apps (o.archive); they stay in the back office, the accounts and « Retrouver un ticket ». */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto';

const COMMENCE = ['preparation', 'prete', 'remise'], arr = n => Math.round(n * 1000) / 1000;
export function creerRemise(C) {
  const { Err, DATA, FICHES, BOUTIQUES, OFFICIELLES, reglages, sauver, ecrire, toutes, fichier, lireCmd, journal, gestion, ecrireGestion, gNorm, gBesoin, enVente, composants, groupes, aujourdhui, egal, scrypt, limite } = C;
  const FR = path.join(DATA, 'remise.json'), lire = () => { try { return JSON.parse(fs.readFileSync(FR, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { liste: [] }; throw e; } };
  let fiches = null; const base = () => { if (!fiches) { const w = {}; vm.runInNewContext(fs.readFileSync(FICHES, 'utf8'), { window: w }, { timeout: 2000 }); fiches = JSON.parse(JSON.stringify(w.MB_FICHES)); } return fiches; };
  const cles = t => String(t || '').split(',').map(x => gNorm(x).trim()).filter(Boolean);
  /* the sheet of a dish: its exact name first, else the longest keyword found in its name (same rule as the sales deduction) */
  const trouver = (nom, L, nomDe, motsDe) => { const n = gNorm(nom), exact = L.find(r => gNorm(nomDe(r)) === n); if (exact) return exact; let best = null, len = 0; for (const r of L) for (const m of cles(motsDe(r))) if (n.includes(m) && m.length > len) { best = r; len = m.length; } return best; };
  const recetteDe = (g, nom) => trouver(nom, (g.recettes || []).filter(r => (r.lignes || []).length), r => r.nom, r => r.mots);
  const plats = (s = reglages()) => enVente(s).filter(p => p.rayon === 'trattoria' && p.sous !== 'menus' && composants(p.id).length === 1 && composants(p.id)[0] === p.id);
  /* on the screens: open orders, and those finished today. A payment not finished yet is left alone: it must still reach the kitchen */
  const aRanger = () => { const j = aujourdhui(); return toutes().filter(o => !o.archive && o.statut !== 'attente' && (!['annulee', 'retiree'].includes(o.statut) || o.date >= j || (o.suivi?.fin || (o.journal || []).at(-1)?.a || '').slice(0, 10) >= j)); };
  const apercu = () => { const j = aujourdhui(), l = aRanger(), v = l.filter(o => !['annulee', 'retiree'].includes(o.statut) && !o.test); return { ecran: l.length, encours: v.length, payees: v.filter(o => o.payeLe).length, avenir: v.filter(o => o.date >= j).length, groupes: groupes().aRanger().length }; };
  const publique = x => x && { id: x.id, le: x.le, par: x.par, commandes: x.commandes, groupes: x.groupes, portions: x.portions, plats: x.plats, ingredients: x.ingredients, sansFiche: x.sansFiche, exemples: x.exemples, rendu: x.rendu || '' };
  const etat = () => ({ plats: plats().length, boutiques: OFFICIELLES.map(b => BOUTIQUES[b].nom), apercu: apercu(), derniere: publique(lire().liste[0]) || null, cuisine: !!gestion()?.reglages?.cuisine });

  function copier(id) { const d = path.join(DATA, 'archives', 'remise-' + id); fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    for (const f of ['settings.json', 'gestion.json', 'numeros.json', 'promos.json', 'orders', 'groupes']) { const de = path.join(DATA, f); if (fs.existsSync(de)) fs.cpSync(de, path.join(d, f), { recursive: true }); }
    if (fs.readdirSync(path.join(DATA, 'orders')).filter(f => f.endsWith('.json')).length !== fs.readdirSync(path.join(d, 'orders')).filter(f => f.endsWith('.json')).length) throw new Err(500, 'La copie de sécurité n’est pas complète : rien n’a été changé.'); }

  /** Missing sheets are created from fiches.js (starting quantities, to be checked by the kitchen), then each shop gets the ingredients for `n` portions of every dish. */
  function remplir(g, s, n) {
    const F = base(), L = plats(s), sansFiche = [], total = {}; for (const k of ['ingredients', 'preparations', 'recettes', 'commandes', 'mouvements']) g[k] ||= []; g.reglages ||= {};
    const neuf = (id, nom, unite, rendement = 100) => { g.ingredients.push({ id, nom, unite, stock: 0, stocks: { sophia: 0, antibes: 0 }, prix: 0, fournisseur: '', delai: 2, lot: 0, rendement, dlc: '', boutique: 'sophia' }); };
    const refs = (lignes, prof = 0) => { if (prof > 4) return; for (const [ref] of lignes) { if (g.ingredients.some(x => x.id === ref) || g.preparations.some(x => x.id === ref)) continue;
      const i = F.ingredients.find(x => x[0] === ref); if (i) { neuf(i[0], i[1], i[2], i[3]); continue; } const p = F.preparations.find(x => x[0] === ref); if (p) { refs(p[4], prof + 1); g.preparations.push({ id: p[0], nom: p[1], unite: p[2], qte: p[3], lignes: p[4].map(l => [...l]) }); } } };
    const creer = (p, conservation, mots, lignes) => { const r = { id: 'rec-' + crypto.randomBytes(5).toString('hex'), nom: p.nom.slice(0, 80), prix: Number.isFinite(p.prix) ? p.prix : 0, lot: 10, parJour: 0, mots: mots.slice(0, 120), conservation, lignes }; g.recettes.push(r); return r; };
    for (const p of L) { let r = recetteDe(g, p.nom);
      if (!r) { const f = trouver(p.nom, F.plats, x => x[0], x => x[2]); if (f) { refs(f[3]); r = creer(p, f[1], f[2], f[3].map(([ref, q]) => [ref, +(q / 10).toFixed(4)])); }
        else if (p.sous === 'boissons') { /* a drink bought ready to sell: one piece each */ const id = ('b-' + p.id).slice(0, 40); if (!g.ingredients.some(x => x.id === id)) neuf(id, p.nom.replace(/[<>]/g, ' ').slice(0, 80), 'piece'); r = creer(p, 60, p.nom.replace(/,/g, ' '), [[id, 1]]); } }
      if (!r) { sansFiche.push(p.nom); continue; } gBesoin(g, r.lignes, n, total); }
    for (const [id, q] of Object.entries(total)) { const i = g.ingredients.find(x => x.id === id), t = i.unite === 'piece' ? Math.ceil(q - 1e-6) : Math.ceil(q / 10 - 1e-6) * 10; i.stocks = { ...i.stocks, sophia: t, antibes: t }; i.stock = arr(2 * t); }
    g.reglages.cuisine = true; g.reglages.cuisineDepuis = new Date().toISOString();
    const ex = L.filter(p => /nem/i.test(p.nom)).slice(0, 1).flatMap(p => { const r = recetteDe(g, p.nom), l = r?.lignes.find(([ref]) => /nem/.test(ref)), i = l && [...g.ingredients, ...g.preparations].find(x => x.id === l[0]); return i ? [`${n} × ${p.nom} = ${arr(l[1] * n)} ${i.nom}`] : []; });
    return { ids: L.map(p => p.id), sansFiche, ingredients: Object.keys(total).length, exemples: ex };
  }

  async function agir(b, moi) {
    limite('remise' + moi.id, 12, 36e5); if (!egal(await scrypt(String(b.motdepasse || '').slice(0, 200), moi.sel), moi.hash)) throw new Err(400, 'Mot de passe incorrect.');
    if (b.action === 'rendre') { const h = lire(), x = h.liste[0]; if (!x || x.rendu) throw new Err(409, 'Aucune commande à remettre à l’écran.'); let c = 0; for (const o of toutes()) if (o.archive === x.id) { delete o.archive; journal(o, `Remise à l’écran par ${moi.nom}`); ecrire(fichier(o.id), o); c++; } const gr = groupes().rendre(x.id); x.rendu = new Date().toISOString(); ecrire(FR, h); return { ...etat(), rendues: c, groupesRendus: gr }; }
    if (b.action !== 'zero') throw new Err(400, 'Action inconnue.'); if (!['REDEMARRER', 'RESTART', 'ZERO' /* pages opened before the new name */].includes(gNorm(b.confirme).trim().toUpperCase())) throw new Err(400, 'Tapez REDEMARRER pour confirmer.');
    const n = b.portions === undefined ? 100 : b.portions; if (!Number.isInteger(n) || n < 1 || n > 999) throw new Err(400, 'Choisissez entre 1 et 999 portions.');
    /* one synchronous step from here: no order can slip in between */
    const id = new Date().toISOString().replace(/\D/g, '').slice(0, 17); copier(id);
    const s = reglages(), g = gestion() || {}, R = remplir(g, s, n); ecrireGestion(g);
    const l = aRanger(); for (const o of l) { o.archive = id; delete o.stockPris; if (COMMENCE.includes(o.suivi?.cuisine)) o.ingredientsPris = id; journal(o, `Retirée des écrans (redémarrage par ${moi.nom})`); ecrire(fichier(o.id), o); } const gr = groupes().archiver(id);
    /* portions promised to a payment still open stay promised */
    const promis = {}; for (const o of toutes()) if (o.statut === 'attente' && o.stockPris && !o.stockPris.rendu) for (const [k, q] of Object.entries(o.stockPris.besoin)) { const c = (promis[o.boutique] ||= {}); c[k] = (c[k] || 0) + q; }
    sauver(x => { x.stock ||= {}; x.v2 ||= {}; x.v2.boutiques ||= {}; for (const b2 of OFFICIELLES) { x.stock[b2] = Object.fromEntries(R.ids.map(k => [k, Math.max(1, n - (promis[b2]?.[k] || 0))])); if (x.epuises) delete x.epuises[b2]; const B = (x.v2.boutiques[b2] ||= {}); B.indispo = (B.indispo || []).filter(k => !R.ids.includes(k)); } });
    const h = lire(); h.liste = [{ id, le: new Date().toISOString(), par: moi.nom, commandes: l.length, groupes: gr, portions: n, plats: R.ids.length, ingredients: R.ingredients, sansFiche: R.sansFiche, exemples: R.exemples }, ...h.liste].slice(0, 50); ecrire(FR, h); return etat();
  }

  /** Every save of an order goes through here: the ingredients leave the shop's stock when the kitchen starts it, once, whatever the channel (site, kiosk, counter). */
  function suivre(o) {
    if (o.ingredientsPris || o.test || o.archive || !COMMENCE.includes(o.suivi?.cuisine) || o.statut === 'annulee' || !OFFICIELLES.includes(o.boutique)) return; const g = gestion(); if (!g?.reglages?.cuisine) return;
    const b = o.boutique, noms = new Map(C.produits().map(p => [p.id, p.nom])), ing = {}, portions = {}, inconnus = {}, manque = [];
    for (const l of o.lignes) for (const id of l.promo && l.plat ? [l.plat] : composants(l.id)) { const nom = id === l.id ? l.nom : noms.get(id) || l.nom, r = recetteDe(g, noms.get(id) || nom); if (!r) { inconnus[nom] = (inconnus[nom] || 0) + l.q; continue; } portions[r.id] = (portions[r.id] || 0) + l.q; gBesoin(g, r.lignes, l.q, ing); }
    for (const [id, q] of Object.entries(ing)) { const i = g.ingredients.find(x => x.id === id); i.stocks ||= { sophia: i.stock || 0, antibes: 0 }; const reste = (i.stocks[b] || 0) - q; if (reste < 0) manque.push(b + ':' + id); i.stocks[b] = Math.max(0, arr(reste)); i.stock = arr(i.stocks.sophia + i.stocks.antibes); ing[id] = arr(q); }
    o.ingredientsPris = new Date().toISOString(); if (!Object.keys(ing).length && !Object.keys(inconnus).length) return;
    /* one line a day in the back office's list of movements */
    const j = aujourdhui(); g.mouvements ||= []; let mv = g.mouvements.find(x => x.cuisine === j); if (!mv) g.mouvements = [mv = { id: 'mv-c' + Date.now().toString(36), cuisine: j, date: '', ventes: 0, portions: {}, parBoutique: { sophia: {}, antibes: {} }, ingredients: {}, inconnus: {}, manque: [] }, ...g.mouvements].slice(0, 200);
    const plus = (a, x) => { for (const [k, q] of Object.entries(x)) a[k] = arr((a[k] || 0) + q); }; mv.date = o.ingredientsPris; mv.ventes++; plus(mv.portions, portions); plus(mv.parBoutique[b], portions); plus(mv.ingredients, ing); plus(mv.inconnus, inconnus); mv.manque = [...new Set([...mv.manque, ...manque])]; ecrireGestion(g);
  }
  /** Ingredients one basket needs: { ingredient id: quantity }; a dish without a recipe needs nothing we know of. */
  function pourLignes(g, lignes, noms = new Map(C.produits().map(p => [p.id, p.nom]))) { const ing = {}; for (const l of lignes) for (const id of l.promo && l.plat ? [l.plat] : composants(l.id)) { const r = recetteDe(g, noms.get(id) || l.nom); if (r) gBesoin(g, r.lignes, l.q, ing); } return ing; }
  /** Promised but not cooked yet (owner, 31 Dec 2026: « Smart Stock Reservation »): every open order of the shop, whatever the channel. A payment left open gives its share back after 30 minutes. */
  function promis(b, g = gestion()) { const noms = new Map(C.produits().map(p => [p.id, p.nom])), j = aujourdhui(), t = {}; for (const o of toutes()) { if (o.boutique !== b || o.test || o.archive || o.ingredientsPris || o.date < j || ['annulee', 'retiree'].includes(o.statut)) continue; if (o.statut === 'attente' && !o.payeLe && (o.stockPris?.rendu || Date.now() - Date.parse(o.creeLe) > 18e5)) continue;
      for (const [id, q] of Object.entries(pourLignes(g, o.lignes, noms))) t[id] = (t[id] || 0) + q; } return t; }
  const garde = (s = reglages()) => s.ingredientsReserves !== false, compteEn = (i, b) => Number.isFinite(i?.stocks?.[b]);
  /** Called in the same step as the portions are taken: refuses the basket when an ingredient is already promised to other orders. */
  function verifier(b, lignes, s = reglages()) { const g = gestion(); if (!garde(s) || !g?.reglages?.cuisine || g.reglages.demo || !OFFICIELLES.includes(b)) return; const N = pourLignes(g, lignes), ids = Object.keys(N); if (!ids.length) return; const P = promis(b, g);
    const non = ids.filter(id => { const i = g.ingredients.find(x => x.id === id); return compteEn(i, b) && i.stocks[b] - (P[id] || 0) + 1e-6 < N[id]; }); if (!non.length) return;
    const noms = new Map(C.produits().map(p => [p.id, p.nom])), plats = lignes.filter(l => Object.keys(pourLignes(g, [l], noms)).some(id => non.includes(id))); throw new Err(409, `Plus assez d’ingrédients à ${BOUTIQUES[b].nom} pour : ${[...new Set(plats.map(l => l.nom))].join(', ')}. Réduisez la quantité ou choisissez un autre plat.`); }
  /** For « Stock »: what is there, promised and free, per shop. */
  const reserves = () => { const g = gestion(), s = reglages(); return { actif: garde(s), suivi: !!g?.reglages?.cuisine && !g.reglages.demo, boutiques: OFFICIELLES.map(b => { const P = g ? promis(b, g) : {}; return { id: b, nom: BOUTIQUES[b].nom, lignes: (g?.ingredients || []).filter(i => P[i.id] > 0).map(i => ({ nom: i.nom, unite: i.unite, la: arr(i.stocks?.[b] || 0), promis: arr(P[i.id]), libre: arr((i.stocks?.[b] || 0) - P[i.id]) })) }; }) }; };
  const reglerReserves = b => { if (typeof b.actif !== 'boolean') throw new Err(400, 'Réglage incomplet.'); sauver(x => { x.ingredientsReserves = b.actif; }); return reserves(); };
  /** Portions the ingredients still allow, per shop and dish. Advice for the kitchen; what open orders have reserved is already taken off. */
  function faisable(s) { const g = gestion(), out = {}; if (!g?.reglages?.cuisine) return out; const L = plats(s).map(p => { const r = recetteDe(g, p.nom); return r && [p.id, Object.entries(gBesoin(g, r.lignes)).filter(([, q]) => q > 0).map(([id, q]) => [g.ingredients.find(x => x.id === id), q])]; }).filter(x => x && x[1].length);
    for (const b of OFFICIELLES) { const P = promis(b, g); out[b] = Object.fromEntries(L.map(([id, B]) => [id, Math.max(0, Math.min(...B.map(([i, q]) => Math.floor(((i.stocks?.[b] || 0) - (P[i.id] || 0)) / q + 1e-6))))])); } return out; }
  return { etat, agir, suivre, faisable, promis, verifier, reserves, reglerReserves, plats, recetteDe };
}
