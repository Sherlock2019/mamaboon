/* MamaBoon Club points (owner, 31 Dec 2026: « Points, rewards and digital loyalty cards »). Nothing is stored on its own: the ledger is read from the orders themselves,
   so a sale, a cancellation or a refund can never leave the balance wrong, and the same reward cannot be spent twice.
   - points earned: whole euros of each paid order of the member (delivery fee and refunds taken off), times the rate set in « MamaBoon Club »
   - points spent: one reward on one counter sale, written on the order (o.remise.points)
   - the card: a short code made from the account's number, shown as a QR in « Mon compte »; the counter reads it. A phone number finds the card too, but only to earn. */
import crypto from 'node:crypto';
import { rembourseDe } from './bonus.mjs';
export const RECOMPENSE = { points: 100, cents: 500 };
const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ABANDON = 72e5;

export function creerPoints({ Err, SECRET, toutes, reglages, comptes, maintenant = () => Date.now() }) {
  const regles = (s = reglages()) => ({ taux: Number(s.club?.pointsParEuro) > 0 ? Number(s.club.pointsParEuro) : 1, recompense: s.club?.recompense === null ? null : s.club?.recompense || RECOMPENSE });
  const carteDe = id => 'MBC-' + [...crypto.createHmac('sha256', SECRET + ':carte').update(String(id)).digest().subarray(0, 8)].map(x => A[x % 32]).join('');
  const de = (cents, t) => Math.floor(Math.floor(Math.max(0, cents) / 100) * t + 1e-9);
  /** Every movement of one member, the newest first: { le, id, num, type: gagne | repris | utilise | rendu, points } */
  function livre(id, L = toutes(), t = regles().taux) {
    const R = []; for (const o of L) { if (o.compte !== id || o.test) continue; const x = { id: o.id, num: o.num || '' }, n = o.remise?.points || 0;
      if (n) { const mort = o.statut === 'attente' && !o.payeLe && maintenant() - Date.parse(o.creeLe) > ABANDON; if (!mort) { R.push({ ...x, le: o.creeLe, type: 'utilise', points: -n }); if (o.statut === 'annulee') R.push({ ...x, le: o.annulation?.le || o.creeLe, type: 'rendu', points: n }); } }
      if (!o.payeLe) continue; const net = o.total - (o.frais || 0), plein = de(net, t), garde = o.statut === 'annulee' || o.rembourseLe ? 0 : de(net - rembourseDe(o), t);
      if (plein) R.push({ ...x, le: o.payeLe, type: 'gagne', points: plein }); if (plein > garde) R.push({ ...x, le: o.rembourseLe || o.remboursements?.at(-1)?.le || o.annulation?.le || o.payeLe, type: 'repris', points: garde - plein }); }
    return R.sort((a, b) => b.le.localeCompare(a.le)); }
  const solde = (id, L) => livre(id, L).reduce((t, x) => t + x.points, 0);
  const tel = t => { const d = String(t || '').replace(/[^\d+]/g, ''); return d.startsWith('+33') ? '0' + d.slice(3) : d.startsWith('0033') ? '0' + d.slice(4) : d; };
  /** The member behind a card, or behind a phone number (then only to earn: anybody can say a number). */
  function trouver({ code, tel: t } = {}) {
    if (typeof code === 'string' && code) { const c = code.trim().toUpperCase(), x = /^MBC-[A-Z2-9]{8}$/.test(c) && comptes().find(y => carteDe(y.id) === c); if (!x) throw new Err(404, 'Carte inconnue. Demandez au client d’ouvrir « Mon compte ».'); return { compte: x, carte: true }; }
    const n = tel(t), l = /^\+?\d{9,14}$/.test(n) ? comptes().filter(y => tel(y.tel) === n) : []; if (l.length !== 1) throw new Err(404, l.length ? 'Plusieurs comptes ont ce numéro. Scannez la carte.' : 'Aucun compte avec ce numéro.'); return { compte: l[0], carte: false }; }
  /** What the counter sees: the first name and the points, never the address or the orders. */
  function pourCaisse(q) { const { compte, carte } = trouver(q), r = regles().recompense, n = solde(compte.id); return { prenom: compte.prenom, points: n, carte, recompense: r, possible: !!r && carte && n >= r.points }; }
  /** Checked and taken in the same step as the order is written: { compte, points, cents }. */
  function prendre(q, veut, base) { const { compte, carte } = trouver(q); if (!veut) return { compte: compte.id }; const r = regles().recompense;
    if (!r) throw new Err(409, 'Les récompenses sont fermées.'); if (!carte) throw new Err(403, 'Pour utiliser des points, scannez la carte du client.'); if (veut !== r.points) throw new Err(409, 'La récompense a changé. Scannez la carte à nouveau.');
    if (solde(compte.id) < r.points) throw new Err(409, 'Pas assez de points sur cette carte.'); if (base <= r.cents) throw new Err(400, 'La commande doit dépasser le montant de la récompense.'); return { compte: compte.id, points: r.points, cents: r.cents }; }
  const pour = id => { const L = livre(id), r = regles(); return { solde: L.reduce((t, x) => t + x.points, 0), carte: carteDe(id), taux: r.taux, recompense: r.recompense, livre: L.slice(0, 20) }; };
  return { regles, livre, solde, carteDe, trouver, pourCaisse, prendre, pour };
}
