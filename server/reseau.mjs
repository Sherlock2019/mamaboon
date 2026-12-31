/* Franchise Intelligence (owner's spec, 31 Dec 2026: « what one restaurant does well, for the others »). The shops side by side on the same period,
   and what one can take from another. Rules only: a gap is mentioned when both shops have enough orders and the gap is large; the words say what the
   figures show, never why. A dish that sells well in one shop and is not on sale in another one is proposed to it. */
const MIN = 20, eu = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }).replace(/[  ]/g, ' '), pc = x => String(x).replace('.', ',') + ' %';
const MESURES = [
  { id: 'boisson', nom: 'Repas avec boisson', de: x => x.kpi.boisson, dit: pc, ecart: (a, b) => a - b >= 10, faire: (a, b) => `Regardez comment ${a} propose les boissons (place dans la vitrine, phrase à la caisse, formule), et faites pareil à ${b} pendant deux semaines.`, page: 'v2' },
  { id: 'dessert', nom: 'Repas avec dessert', de: x => x.kpi.dessert, dit: pc, ecart: (a, b) => a - b >= 8, faire: (a, b) => `Mettez à ${b} les desserts qui partent le mieux à ${a}, au même endroit du comptoir.`, page: 'v2' },
  { id: 'panier', nom: 'Panier moyen', de: x => x.kpi.panier, dit: eu, ecart: (a, b) => a >= 1.15 * b, faire: (a, b) => `Comparez les menus et formules vendus dans les deux boutiques : reprenez à ${b} celui qui part le plus à ${a}.`, page: 'croisiere' },
  { id: 'revenus', nom: 'Clients déjà venus', de: x => x.kpi.partRevenus, dit: pc, ecart: (a, b) => a - b >= 10, faire: (a, b) => `Faites scanner la carte MamaBoon Club à chaque vente à ${b}, comme à ${a}.`, page: 'club' },
  { id: 'avis', nom: 'Note des avis', de: x => x.avis?.n >= 5 ? x.avis.moyenne : null, dit: x => String(x).replace('.', ',') + ' / 5', ecart: (a, b) => a - b >= 0.4, faire: (a, b) => `Lisez les avis de ${b} et corrigez d’abord le reproche qui revient le plus.`, page: 'avis' },
  { id: 'marge', nom: 'Marge après coûts de vente', de: x => x.marge?.sur ? x.marge.taux : null, dit: pc, ecart: (a, b) => a - b >= 5, faire: (a, b) => `Ouvrez « Marge par canal » pour ${b} : cherchez le canal ou le plat qui coûte le plus.`, page: 'canaux' }
];
export function creerReseau({ Err, boutiques, nom, tableau, marges, ventes, vendus, nomPlat, maintenant = () => Date.now() }) {
  function comparer({ jours = 30 } = {}) {
    if (![7, 30, 90].includes(jours)) throw new Err(400, 'Période inconnue.'); const B = boutiques(), X = Object.fromEntries(B.map(b => { const t = tableau({ jours, b }); return [b, { kpi: t.kpi, avis: t.avis, marge: marges({ jours, b }).total }]; }));
    const lignes = MESURES.map(m => ({ id: m.id, nom: m.nom, valeurs: Object.fromEntries(B.map(b => { const v = m.de(X[b]); return [b, v === null || v === undefined ? null : { v, dit: m.dit(v) }]; })) })), conseils = [], assez = B.filter(b => X[b].kpi.commandes >= MIN);
    for (const m of MESURES) { const L = assez.map(b => ({ b, v: m.de(X[b]) })).filter(x => x.v !== null && x.v !== undefined).sort((x, y) => y.v - x.v); if (L.length < 2) continue; const a = L[0], z = L.at(-1); if (!m.ecart(a.v, z.v)) continue;
      conseils.push({ id: m.id, pour: z.b, modele: a.b, titre: `${nom(z.b)} : ${m.nom.toLowerCase()}`, constat: `${nom(a.b)} est à ${m.dit(a.v)}, ${nom(z.b)} à ${m.dit(z.v)} sur ${jours} jours.`, faire: m.faire(nom(a.b), nom(z.b)), mesure: `Revenez dans deux semaines : ${nom(z.b)} doit dépasser ${m.dit(z.v)}.`, page: m.page }); }
    /* dishes: sold a lot here, not on sale there */
    const t0 = maintenant() - jours * 864e5, Q = Object.fromEntries(B.map(b => [b, new Map()])); for (const v of ventes()) { const d = Date.parse(v.d); if (!(d >= t0 && d <= maintenant()) || !Q[v.b]) continue; for (const l of v.lignes) if (l.id) Q[v.b].set(l.id, (Q[v.b].get(l.id) || 0) + l.q); }
    const V = Object.fromEntries(B.map(b => [b, vendus(b)])), plats = []; for (const a of assez) for (const [id, q] of [...Q[a]].sort((x, y) => y[1] - x[1]).slice(0, 8)) for (const z of B) if (z !== a && q >= 10 && V[a].has(id) && !V[z].has(id)) plats.push({ id, nom: nomPlat(id), q, chez: a, pour: z });
    for (const p of plats.slice(0, 3)) conseils.push({ id: 'plat-' + p.id, pour: p.pour, modele: p.chez, titre: `${nom(p.pour)} : essayer ${p.nom}`, constat: `${p.q} portions vendues à ${nom(p.chez)} en ${jours} jours. Ce plat n’est pas en vente à ${nom(p.pour)}.`, faire: `Vérifiez avec la cuisine, puis mettez-le en vente à ${nom(p.pour)} dans le catalogue de la boutique.`, mesure: 'Comptez les portions vendues après deux semaines.', page: 'tarifs' });
    return { jours, minimum: MIN, boutiques: B.map(b => ({ id: b, nom: nom(b), commandes: X[b].kpi.commandes, ca: X[b].kpi.ca, assez: assez.includes(b) })), total: { commandes: B.reduce((t, b) => t + X[b].kpi.commandes, 0), ca: B.reduce((t, b) => t + X[b].kpi.ca, 0) }, lignes, conseils };
  }
  return { comparer };
}
