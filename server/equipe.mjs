/* The MamaBoon team app's read-only data feed (owner, 20 Dec 2026: « connect all the back end data and all mockup sales from pos and
   website to mamaboon team », « add the same dashboards and import all data from boon brain »).
   One source of truth: the team app reads this live, it never keeps its own copy of the shop's data.
   Bearer key MB_EQUIPE_JETON (32+ chars) in the env; no key = route absent. Figures and order numbers only: no customer name,
   phone or e-mail, because the team's agents send their text to Claude. */
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const fJ = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const fH = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' });
const jourDe = t => fJ.format(new Date(t)), heureDe = t => +fH.format(new Date(t));
const plus = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const jw = j => (new Date(j + 'T12:00:00Z').getUTCDay() + 6) % 7; /* 0 = Monday … 6 = Sunday, as in Boon Brain */
const r2 = x => Math.round(x * 100) / 100;
/* Boon Brain's « Chantiers » (owner, 20 Dec 2026: « use what exist already in boon brain … like this in small list »): titles and steps
   are written in gestion.js (CHANTIERS); state and note are saved in gestion.json. Read from that one list, never retyped here. */
import fs from 'node:fs';
let chantiersCache = null;
const chantiersListe = () => { if (chantiersCache) return chantiersCache;
  for (const f of [new URL('./gestion.js', import.meta.url), new URL('../gourmet/js/gestion.js', import.meta.url)]) { try { const s = fs.readFileSync(f, 'utf8'), m = s.match(/const CHANTIERS = (\[[\s\S]*?\]\]);\n/);
    if (m) return chantiersCache = new Function('return ' + m[1])().map(([id, icone, titre, etapes]) => ({ id, icone, titre, etapes })); } catch { /* next place */ } }
  return []; };

/* VAT on a sale, same rule as Boon Brain (gestion.js tvaVente): 20 % on alcohol, 10 % on food */
const tvaVente = l => /bi[eè]re|\bvin\b|champagne|spritz|cocktail|mule|ros[ée] de|blanc de|rouge de/i.test(l.p) && !/virgin|sans alcool|mocktail/i.test(l.p) ? 20 : 10;
export function creerEquipe({ toutes, ventesImportees, lignesSite = () => [], CAL = null, gestion, reglages, STOCK, BOUTIQUES, CARTE = [], FORMULES = [], MENUS_EQUIPE = [], CLUB, Err, egal, limite, env = process.env, maintenant = () => Date.now() }) {
  /* a customer as the team sees them: first name and initial, never e-mail, phone, birth date or address */
  const court = n => { const [p = '', f = ''] = String(n || '').trim().split(/\s+/); return p ? p + (f ? ' ' + f[0].toUpperCase() + '.' : '') : 'Client'; };
  /* Boon Brain's demo sales, same formula as gestion.js caDemoJour (closed on Sunday, +25 % Friday and Saturday) */
  const caDemoJour = (j, recettes) => { const w = jw(j); if (w === 6) return 0; let g = Number(j.replace(/-/g, '')) % 2147483647 || 7; g = (g * 16807) % 2147483647; return recettes.reduce((t, r) => t + (r.parJour || 0) * (r.prix || 0), 0) * 0.8 * (w >= 4 ? 1.25 : 1) * (0.85 + g / 2147483647 * 0.3); };
  const heures = h => { const [a, b] = [h.debut, h.fin].map(x => +x.slice(0, 2) * 60 + +x.slice(3)); return Math.max(0, (b - a + (b < a ? 1440 : 0)) / 60); };

  function donnees(jours = 90) {
    const auj = jourDe(maintenant()), de = plus(auj, -(jours - 1)), shops = Object.keys(BOUTIQUES);
    /* 1. orders from the site, the kiosk and the counter (test orders included and marked: they are the mock-up sales) */
    const O = toutes().filter(o => o.statut !== 'brouillon');
    const src = o => o.source === 'caisse' || o.pos ? 'caisse' : o.source === 'kiosque' || o.kiosque ? 'kiosque' : 'site';
    const jourO = o => JOUR.test(o.date || '') ? o.date : jourDe(o.creeLe);
    const valides = O.filter(o => o.statut !== 'annulee' && jourO(o) >= de && jourO(o) <= plus(auj, 3));
    const parJour = {}, parSource = {}, parPaiement = {}, parHeure = Array(24).fill(0), parSemaine = Array(7).fill(0), plats = {};
    for (const o of valides) {
      const j = jourO(o), b = o.boutique || 'sophia', e = (o.total || 0) / 100, s = src(o), k = `${j}|${b}`;
      const x = parJour[k] = parJour[k] || { jour: j, boutique: b, ca: 0, n: 0, essais: 0, site: 0, kiosque: 0, caisse: 0 };
      x.ca += e; x.n++; x[s] += e; if (o.test) x.essais++;
      parSource[s] = (parSource[s] || 0) + e; const p = o.methode || o.mode || 'autre'; parPaiement[p] = (parPaiement[p] || 0) + e;
      parHeure[heureDe(o.creeLe)] += e; parSemaine[jw(j)] += e;
      for (const l of o.lignes || []) { const y = plats[l.nom || l.id] = plats[l.nom || l.id] || { q: 0, ca: 0 }; y.q += l.q || 0; y.ca += (l.cents || 0) * (l.q || 0) / 100; }
    }
    const ouvertes = O.filter(o => ['nouvelle', 'acceptee', 'preparation', 'prete', 'payee', 'attente'].includes(o.statut) || (jourO(o) === auj && !['retiree', 'livree', 'annulee'].includes(o.statut)))
      .slice(0, 60).map(o => ({ id: o.id, num: o.num || '', boutique: o.boutique, source: src(o), jour: jourO(o), heure: o.heure || '', statut: o.statut, total: r2((o.total || 0) / 100), paye: !!o.payeLe, essai: !!o.test }));
    /* 2. till sales imported in Boon Brain, else Boon Brain's demo sales (same numbers as the back office shows) */
    /* exactly Boon Brain's sales lines (server /api/admin/ventes): paid site orders (no tests, no counter: those go through the real till) + imported till sales */
    const g = gestion() || {}, R = g.reglages || {}, V = [...lignesSite(), ...(ventesImportees().lignes || [])].filter(l => l.d);
    const demo = !V.length && (!g.ingredients || !!R.demo), ps = (R.partSophia ?? 60) / 100, caisseJour = {}, htJour = {};
    if (V.length) for (const l of V) { const j = jourDe(l.d); if (j < de) continue; const k = `${j}|${l.b === 'antibes' ? 'antibes' : 'sophia'}`, t = (l.m || 0) / 100; caisseJour[k] = (caisseJour[k] || 0) + t; htJour[k] = (htJour[k] || 0) + t / (1 + tvaVente(l) / 100); }
    else if (demo) for (let j = de; j <= auj; j = plus(j, 1)) { const t = caDemoJour(j, g.recettes || []); caisseJour[`${j}|sophia`] = t * ps; caisseJour[`${j}|antibes`] = t * (1 - ps); htJour[`${j}|sophia`] = t * ps / 1.1; htJour[`${j}|antibes`] = t * (1 - ps) / 1.1; }
    const ventes = Object.entries(caisseJour).map(([k, v]) => { const [jour, boutique] = k.split('|'); return { jour, boutique, ca: r2(v), ht: r2(htJour[k]) }; }).sort((a, b) => a.jour.localeCompare(b.jour) || a.boutique.localeCompare(b.boutique));
    /* 3. the month in Boon Brain's terms: sales, purchases, wages (entered or estimated from hours), other costs, result */
    const mois = auj.slice(0, 7), dep = (g.depenses || []).filter(d => (d.date || '').startsWith(mois)), som = c => dep.filter(d => c.includes(d.cat)).reduce((t, d) => t + (d.ht || 0), 0);
    const ch = (R.charges || 0) / 100, paie = (g.heures || []).filter(h => (h.jour || '').startsWith(mois)).reduce((t, h) => { const e = (g.employes || []).find(x => x.id === h.emp); return t + (e ? heures(h) * (e.taux || 0) * (1 + ch) : 0); }, 0);
    const caMois = ventes.filter(v => v.jour.startsWith(mois)).reduce((t, v) => t + v.ht, 0), salReel = som(['salaires', 'charges']);
    const achats = som(['achats']), autres = som(['loyer', 'energie', 'emballages', 'marketing', 'banque', 'assurance', 'entretien', 'impots', 'autre']), salaires = salReel > 0 ? salReel : paie;
    const aPayer = (g.depenses || []).filter(d => !d.paye).map(d => ({ libelle: d.libelle, ttc: r2((d.ht || 0) * (1 + (d.tva || 0) / 100)), echeance: d.echeance || d.date, retard: (d.echeance || d.date) < auj })).sort((a, b) => a.echeance.localeCompare(b.echeance)).slice(0, 15);
    /* 4. stock: dishes out or limited on the site, kiosk and counter; ingredients per shop; this week's production */
    const s = reglages(), dispo = Object.fromEntries(shops.map(b => [b, STOCK.restes(s, b)]));
    const ingredients = (g.ingredients || []).map(i => ({ nom: i.nom, unite: i.unite, stocks: i.stocks || { sophia: i.stock || 0 }, fournisseur: i.fournisseur || '' }));
    const lun = plus(auj, -jw(auj)), sem = (g.heures || []).filter(h => h.jour >= lun && h.jour < plus(lun, 7));
    return {
      le: new Date(maintenant()).toISOString(), aujourdhui: auj, de, demo,
      calendrier: CAL ? { ...CAL.etat(), evenements: CAL.liste({ de: auj, a: plus(auj, 180) }) } : null,
      chantiers: chantiersListe().map(c => { const x = (g.chantiers || []).find(y => y.id === c.id) || {}; return { ...c, etat: x.etat || 'afaire', note: x.note || '', maj: x.maj || '' }; }), boutiques: Object.fromEntries(shops.map(b => [b, BOUTIQUES[b]?.nom || b])),
      commandes: { parJour: Object.values(parJour).map(x => ({ ...x, ca: r2(x.ca), site: r2(x.site), kiosque: r2(x.kiosque), caisse: r2(x.caisse) })).sort((a, b) => a.jour.localeCompare(b.jour)),
        parSource: Object.fromEntries(Object.entries(parSource).map(([k, v]) => [k, r2(v)])), parPaiement: Object.fromEntries(Object.entries(parPaiement).map(([k, v]) => [k, r2(v)])),
        parHeure: parHeure.map(r2), parSemaine: parSemaine.map(r2), plats: Object.entries(plats).map(([nom, y]) => ({ nom, q: y.q, ca: r2(y.ca) })).sort((a, b) => b.ca - a.ca).slice(0, 25), ouvertes },
      ventes: { source: V.length ? 'Boon Brain (commandes payées du site + caisse importée)' : demo ? 'démo Boon Brain' : 'aucune', lignes: ventes },
      mois: { mois, ca: r2(caMois), achats: r2(achats), salaires: r2(salaires), salairesEstimes: !(salReel > 0), autres: r2(autres), resultat: r2(caMois - achats - salaires - autres), aPayer },
      stock: { plats: dispo, ingredients, lots: (g.lots || []).slice(-20).map(l => ({ recette: l.recette, qte: l.qte, jour: l.jour, dlc: l.dlc, statut: l.statut })) },
      carte: CARTE.map(c => ({ section: c.nom, plats: (c.plats || []).map(p => ({ nom: p.nom, prix: p.prix, vegetal: !!p.vegetal, allergenes: p.allergenes || '', indispo: !!p.indispo })) })),
      formules: FORMULES.map(f => ({ nom: f.nom, prix: f.prix, desc: f.desc })), menusEquipe: MENUS_EQUIPE.map(m => ({ nom: m.nom, prix: m.prix })),
      recettes: (g.recettes || []).map(r => ({ nom: r.nom, prix: r.prix, lot: r.lot, parJour: r.parJour, lignes: r.lignes })), preparations: (g.preparations || []).map(p => ({ nom: p.nom, qte: p.qte, unite: p.unite, lignes: p.lignes })),
      fournisseurs: [...new Set((g.ingredients || []).map(i => i.fournisseur).filter(Boolean))], commandesFournisseurs: (g.commandes || []).slice(-15).map(c => ({ jour: c.jour, fournisseur: c.fournisseur, statut: c.statut || '', lignes: (c.lignes || []).length })),
      clients: (() => { if (!CLUB) return null; const t = CLUB.tableau({ de: de, a: auj }); return { periode: t.periode, kpi: t.kpi, canaux: t.canaux, boutiques: t.boutiques, club: t.club, regles: t.regles, produits: t.produits,
        liste: t.clients.slice(0, 200).map(c => ({ nom: court(c.nom), compte: c.compte, commandes: c.commandes, total: r2(c.total / 100), panier: r2(c.panier / 100), derniere: (c.derniere || '').slice(0, 10), jours: c.jours, boutique: c.boutique, canal: c.canal, favoris: c.favoris, statut: c.statut, points: c.points, segments: c.segments })) }; })(),
      equipe: { employes: (g.employes || []).length, heuresSemaine: r2(sem.reduce((t, h) => t + heures(h), 0)), candidaturesNouvelles: (g.candidatures || []).filter(c => c.etape === 'recue').length }
    };
  }

  function route(m, p, req, u, ip) {
    if (!(m === 'GET' && p === '/api/equipe/donnees')) return null;
    const j = env.MB_EQUIPE_JETON || ''; if (j.length < 32) throw new Err(404, 'Introuvable');
    limite('equipe' + ip, 120, 36e5);
    const h = String(req.headers.authorization || ''); if (!h.startsWith('Bearer ') || !egal(h.slice(7), j)) throw new Err(401, 'Clé refusée');
    const n = Math.min(400, Math.max(7, Number(u.searchParams.get('jours')) || 90));
    return donnees(n);
  }
  return { route, donnees };
}
