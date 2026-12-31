/* Activity log (owner, 31 Dec 2026: « Individual permissions and activity history »): who did what, in the back office, the counter and the kitchen apps.
   One line per action that succeeded, in DATA/activite/<month>.jsonl, never changed afterwards; a month older than a year goes away by itself.
   What was typed is never copied (passwords, keys, a customer's name): only the kind of action, the order, the shop, the reason, the way of paying. */
import fs from 'node:fs'; import path from 'node:path';

const ETAPES = { recue: 'remise en attente', acceptee: 'commencée', preparation: 'en cuisson', prete: 'prête', remise: 'remise au client' };
const ACTIONS = { annuler: 'Commande annulée', encaisser: 'Commande encaissée', rembourser: 'Remboursement noté', prix: 'Prix de livraison confirmé', imprimer: 'Ticket imprimé', message: 'Message envoyé au client', codes: 'Code de commande corrigé', qr: 'QR de paiement affiché', poste: 'Poste de cuisine terminé', refuse: 'Remboursement refusé' };
const MOYENS = { especes: 'espèces', carte: 'carte', ticket: 'Ticket Restaurant', mixte: 'paiement mixte', qr: 'QR', ligne: 'chez le prestataire' }, RAISONS = { rupture: 'un produit manque', charge: 'trop de commandes', ferme: 'boutique fermée', client: 'demande du client', absent: 'client absent' };
/* [address, words] in this order; null = not worth a line */
const NOMS = [[/\/(connexion|login)$/, 'Connexion'], [/^\/api\/cuisine\/(essai|scan|carte-club)$|\/moi\/langue$|\/ia(\/|$)|\/tour$/, null], [/^\/api\/cuisine\/caisse$/, 'Vente au comptoir'], [/^\/api\/cuisine\/stock$/, 'Stock d’un plat changé'], [/^\/api\/cuisine\/postes$/, 'Postes de la cuisine'], [/^\/api\/cuisine\/promos$/, 'Last Minute Promotion'],
  [/^\/api\/cuisine\/routine/, 'Contrôles de la boutique'], [/^\/api\/cuisine\/groupes/, 'Commande groupée'], [/^\/api\/cuisine\/tickets/, 'Copie d’un ticket'], [/^\/api\/cuisine\/imprimante/, 'Réglage de l’imprimante'],
  [/^\/api\/admin\/(v2\/)?(orders|commande)\//, 'Commande modifiée'], [/^\/api\/admin\/utilisateurs/, 'Comptes de l’équipe'], [/^\/api\/admin\/keys/, 'Clés de paiement ou de service'], [/^\/api\/admin\/remise/, 'Redémarrage'], [/^\/api\/admin\/portions/, 'Portions commandées ou reçues'], [/^\/api\/admin\/cloture$/, 'Journée clôturée'], [/^\/api\/admin\/gestion\/caisses$/, 'Comptage de caisse'],
  [/^\/api\/admin\/gestion/, 'Stock, équipe ou comptabilité'], [/^\/api\/admin\/v2\/tarif/, 'Prix ou catalogue'], [/^\/api\/admin\/marges/, 'Coûts des suggestions'], [/^\/api\/admin\/(produit|lot)$/, 'Produits'], [/^\/api\/admin\/club/, 'MamaBoon Club'], [/^\/api\/admin\/clients/, 'Comptes clients'], [/^\/api\/admin\/ventes/, 'Import de ventes'],
  [/^\/api\/admin\/(v2|settings|enseigne|photo|instagram)/, 'Réglages du site'], [/^\/api\/admin\//, 'Réglages'], [/^\/api\/cuisine\//, 'Appli de la boutique']];

export function creerActivite({ DATA, maintenant = () => Date.now() }) {
  const DIR = path.join(DATA, 'activite'), mois = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7), jour = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  const a = (o, k) => typeof k === 'string' && Object.hasOwn(o, k) ? o[k] : '';
  function decrire(p, b = {}) {
    if (b.action === 'interdit') return { quoi: 'Accès refusé', cible: '', detail: (NOMS.find(([r]) => r.test(p)) || [])[1] || 'Page réservée' }; /* another shop, or a page this person may not open (31 Dec 2026) */
    const c = /^\/api\/cuisine\/commandes\/([A-Za-z0-9-]{1,40})$/.exec(p);
    if (c) { const quoi = b.action === 'etape' ? `Commande ${a(ETAPES, b.etape)}`.trim() : a(ACTIONS, b.action); return quoi ? { quoi, cible: c[1], detail: b.action === 'annuler' ? a(RAISONS, b.raison) : a(MOYENS, b.moyen) + (b.action === 'rembourser' && b.valide ? `, validé par ${b.valide}` : '') } : null; }
    const n = NOMS.find(([r]) => r.test(p)); if (!n || !n[1]) return null; const id = /\/(?:orders|commande)\/([A-Za-z0-9-]{1,40})$/.exec(p)?.[1] || '';
    return { quoi: n[1], cible: id || (/\/cuisine\/stock$/.test(p) && /^[\w-]{1,60}$/.test(b.id || '') ? b.id : ''), detail: /\/cuisine\/caisse$/.test(p) ? a(MOYENS, b.paiement) : /\/cuisine\/stock$/.test(p) ? (Number.isInteger(b.etat) ? `${b.etat} portion(s)` : ({ rupture: 'épuisé', dispo: 'remis en vente', disponible: 'remis en vente' })[b.etat] || '') : '' };
  }
  function noter(moi, p, b, cible = '') {
    try { const d = decrire(p, b || {}); if (!d || !moi) return; const t = maintenant(), f = path.join(DIR, mois(t) + '.jsonl'); fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); const neuf = !fs.existsSync(f);
      fs.appendFileSync(f, JSON.stringify({ le: new Date(t).toISOString(), qui: moi.nom, id: moi.id, appli: p.startsWith('/api/admin/') ? 'admin' : 'boutique', quoi: d.quoi, ...(d.cible || cible ? { cible: d.cible || cible } : {}), ...(d.detail ? { detail: d.detail } : {}), ...(x => /^[a-z0-9-]{1,30}$/.test(x) ? { boutique: x } : {})(typeof b?.boutique === 'string' ? b.boutique : moi.boutique || '') }) + '\n', { mode: 0o600 });
      if (neuf) { const vieux = mois(t - 366 * 864e5); for (const x of fs.readdirSync(DIR)) if (/^\d{4}-\d\d\.jsonl$/.test(x) && x.slice(0, 7) < vieux) fs.unlinkSync(path.join(DIR, x)); }
    } catch (e) { console.error('activité', e.message); }
  }
  /** One day, the newest first; qui = one person. */
  function liste(j, qui = '') { let l = []; try { l = fs.readFileSync(path.join(DIR, j.slice(0, 7) + '.jsonl'), 'utf8').split('\n').filter(Boolean).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const duJour = l.filter(x => jour(x.le) === j); return { jour: j, personnes: [...new Set(duJour.map(x => x.qui))].sort(), lignes: duJour.filter(x => !qui || x.qui === qui).reverse().slice(0, 1000).map(({ id, ...x }) => x) }; }
  return { noter, liste, decrire };
}
