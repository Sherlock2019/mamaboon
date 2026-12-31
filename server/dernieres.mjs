/* Last orders card of the home page (owner, 26 Dec 2026): mockup orders on the test addresses until the opening (gourmet/js/dernieres.js), real ones
   on the real domain, always, or as soon as the owner turns the switch on: Admin › Site web › Site. Setting: s.dernieres = { reel, montre }; nothing saved = mockup, shown. montre false = no card at all.
   style (owner, 30 Dec 2026) = 'ticket', the ticket printer that prints each order (also when nothing is saved), or 'carte', the green card of before.
   Real orders leave the server without anything about the customer: dish, shop, date and time (« just ordered » only within the hour). */
const MAX = 12, HEURES_MAX = 24 /* always live: today or the last 24 hours (owner, 27 Dec 2026) */, HEURE = 36e5;
/* the shops that exist (owner, 27 Dec 2026: « only Antibes or Sophia Antipolis, Cannes does not exist yet »): add a new one here when it opens */
const OUVERTES = process.env.MB_NOM ? ['sophia'] : ['antibes', 'sophia'];
export const reel = s => s.dernieres?.reel === true, montre = s => s.dernieres?.montre !== false, style = s => s.dernieres?.style === 'carte' ? 'carte' : 'ticket';
const jour = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
/* a real order: not a test, not cancelled nor refunded, paid, or placed to be paid at the shop or on invoice */
const vraie = o => !o.test && !['annulee', 'attente', 'panier'].includes(o.statut) && !o.rembourseLe && !!(o.payeLe || (!o.pos && ['boutique', 'facture'].includes(o.methode)));
const quand = (t, maintenant) => maintenant - t <= HEURE ? 'instant' : jour(t) === jour(maintenant) ? 'jour' : 'hier';
/** The latest real orders, newest first: one dish each, the dearest one; never alcohol. */
export function liste(commandes, s, nomDe, maintenant = Date.now()) {
  const l = [];
  for (const o of commandes) {
    const t = Date.parse(o.creeLe); if (!(t <= maintenant + 6e4) || maintenant - t > HEURES_MAX * HEURE || !OUVERTES.includes(o.boutique) || !vraie(o)) continue;
    const p = (o.lignes || []).filter(x => !x.alcool && x.nom && x.cents > 0).sort((a, b) => b.cents - a.cents)[0], ville = nomDe(o.boutique); if (!p || !ville) continue;
    const photo = s.produits?.[p.id]?.photo; l.push({ t, x: { id: String(p.id), plat: String(p.nom).slice(0, 60), ville, quand: quand(t, maintenant), le: new Date(t).toISOString().slice(0, 16) + 'Z', ...(typeof photo === 'string' && photo ? { photo } : {}) } }); }
  return l.sort((a, b) => b.t - a.t).slice(0, MAX).map(e => e.x); }
/* test addresses: sslip.io and this computer. Any other name is the real site, open to customers: never an invented order there */
export const essai = hote => /(^|\.)sslip\.io(:\d+)?$|^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(hote || '');
let garde = null; /* the order files are read at most every 20 seconds */
export function pub(toutes, s, nomDe, hote) {
  const S = style(s) === 'carte' ? { style: 'carte' } : {}; if (!montre(s)) return { reel: false, cache: true }; if (!reel(s) && essai(hote)) return { reel: false, ...S }; if (!garde || Date.now() - garde.t > 2e4) garde = { t: Date.now(), l: liste(toutes(), s, nomDe) }; return { reel: true, liste: garde.l, ...S }; }
export const etat = (toutes, s, nomDe) => { const l = liste(toutes(), s, nomDe); return { reel: reel(s), montre: montre(s), style: style(s), nb: l.length, liste: l, heures: HEURES_MAX }; };
export function lire(b, Err) { const l = ['reel', 'montre', 'style'].filter(k => b?.[k] !== undefined); if (!l.length || l.some(k => k === 'style' ? !['ticket', 'carte'].includes(b[k]) : typeof b[k] !== 'boolean')) throw new Err(400, 'Choix inconnu.'); garde = null; return Object.fromEntries(l.map(k => [k, b[k]])); }
