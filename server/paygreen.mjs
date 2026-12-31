/* PayGreen (owner, 30 Dec 2026): bank cards AND online meal vouchers (Conecs: Pluxee, Up, Bimpli; Swile; Edenred; Restoflash) on PayGreen's own secure page.
   API v3, https://developers.paygreen.fr : a 10-minute token from the shop id + secret key, then a « payment order » whose hosted_payment_url the customer opens.
   Money rule: an order is paid only when PayGreen itself says so, asked by us (paye); a notification only makes us ask. */
import crypto from 'node:crypto';
export const TITRES = { conecs: 'Pluxee, Up Déjeuner et Bimpli (Conecs)', swile: 'Swile', edenred: 'Edenred', restoflash: 'Restoflash' };
const MOYENS = { bank_card: 'carte bancaire', apple_pay: 'Apple Pay', google_pay: 'Google Pay', amex: 'American Express', ancv: 'chèques-vacances', ...TITRES };
const MORTS = ['refused', 'canceled', 'expired', 'error'];
const EVENEMENTS = ['payment_order.authorized', 'payment_order.successed'];

export default function paygreen({ appel, json, k, retour, urlSure, marque, BASE, SECURE, API }) {
  const reel = s => s.paygreenMode === 'live', api = s => API || (reel(s) ? 'https://api.paygreen.fr' : 'https://sb-api.paygreen.fr'), ici = s => k('paygreen', 'shopId', s), jetons = new Map();
  const dans = b => b?.data ?? b; /* the live API wraps its answers in « data » */
  async function jeton(s) {
    const shop = ici(s), cle = k('paygreen', 'secretKey', s), id = crypto.createHash('sha256').update([api(s), shop, cle].join('|')).digest('hex'), g = jetons.get(id); if (g && g.fin > Date.now()) return g.t;
    const t = dans(await appel(`${api(s)}/auth/authentication/${encodeURIComponent(shop)}/secret-key`, { method: 'POST', headers: { authorization: cle, 'content-type': 'application/json', accept: 'application/json' } }))?.token;
    if (!t) { const e = new Error('PayGreen n’a pas ouvert la connexion.'); e.status = 502; throw e; }
    jetons.clear(); jetons.set(id, { t, fin: Date.now() + 8 * 6e4 }); return t;
  }
  const demande = async (s, chemin, corps) => dans(await appel(api(s) + chemin, json(await jeton(s), corps, { accept: 'application/json' })));
  /* the part meal vouchers may pay: food only, never the delivery nor alcohol; discounts are taken from the food, never the other way round */
  const nourriture = o => Math.max(0, o.total - (o.frais || 0) - o.lignes.filter(l => l.alcool).reduce((t, l) => t + l.cents * l.q, 0));
  const lire = (o, s) => demande(s, '/payment/payment-orders/' + encodeURIComponent(o.paiement.ref));
  const payeeEnEntier = (b, o) => ['authorized', 'successed'].includes(b?.status) && b.reference === o.id && b.partial_allowed !== true && (b.original_amount ?? b.amount) === o.total && String(b.currency).toLowerCase() === 'eur';
  const G = {
    async creer(o, s) {
      const [prenom, ...n] = String(o.client?.nom || 'Client').trim().split(/\s+/), acompte = o.lignes.length === 1 && o.lignes[0].id === 'acompte';
      const b = await demande(s, '/payment/payment-orders', { amount: o.total, currency: 'eur', mode: 'instant', auto_capture: true, partial_allowed: false, ttl: 1800, reference: o.id, description: `${marque()} ${o.id}`, shop_id: ici(s), return_url: retour(o), cancel_url: retour(o),
        buyer: { first_name: prenom, last_name: n.join(' ') || prenom, ...(o.client?.email ? { email: o.client.email } : {}), ...(o.client?.tel ? { phone_number: o.client.tel } : {}), reference: o.id },
        /* the 50 % deposit is given back at pickup: by card only, a meal voucher cannot be paid back */ ...(acompte ? { platforms: ['bank_card'] } : nourriture(o) ? { eligible_amounts: { food: nourriture(o) } } : {}) });
      if (!b?.id || !b.hosted_payment_url) { const e = new Error('PayGreen n’a pas donné de page de paiement.'); e.status = 502; throw e; }
      return { ref: b.id, url: urlSure(b.hosted_payment_url) };
    },
    /* the whole amount, for this order, in euros: voucher and card together */
    async paye(o, s) { return payeeEnEntier(await lire(o, s), o); },
    /** For the QR code of the counter: « paye » (and with what), « mort » (closed for good), « libre » (nobody has paid yet, can be cancelled), « occupe » (money on its way) */
    async etat(o, s) { const b = await lire(o, s); if (payeeEnEntier(b, o)) return { etat: 'paye', par: [...new Set((b.transactions || []).flatMap(t => t.operations || []).filter(x => x.type === 'payment' && x.instrument?.platform && !['refused', 'error', 'canceled', 'expired'].includes(x.status)).map(x => x.instrument.platform))].filter(p => MOYENS[p]) };
      return { etat: MORTS.includes(b?.status) ? 'mort' : b?.status === 'pending' ? 'libre' : 'occupe' }; },
    /* PayGreen refuses to cancel an order being paid: that is the point, no other payment is taken then */
    async annuler(o, s) { const b = await demande(s, `/payment/payment-orders/${encodeURIComponent(o.paiement.ref)}/cancel`, {}); if (!MORTS.includes(b?.status)) { const e = new Error('PayGreen n’a pas fermé la page de paiement.'); e.status = 409; throw e; } },
    /* a refused or expired page is closed for good: a new one only once PayGreen says the old one is dead */
    async relancer(o, s) { return MORTS.includes((await lire(o, s))?.status) ? G.creer(o, s) : null; },
    /** Connection, what the contract really opens (moyens), and our notification address, added once if missing. */
    async essai(s) {
      const q = '?shop_id=' + encodeURIComponent(ici(s)), l = await demande(s, '/payment/payment-configs' + q), moyens = [...new Set((Array.isArray(l) ? l : []).filter(c => ['enabled', 'validated'].includes(c.status)).map(c => c.platform))].filter(p => MOYENS[p]);
      let avis = ''; if (SECURE) { const url = BASE + '/api/pay/paygreen/webhook'; try { const L = await demande(s, '/notifications/listeners' + q); if (!(Array.isArray(L) ? L : []).some(x => x.url === url && x.status !== 'deleted' && x.status !== 'disabled')) await demande(s, '/notifications/listeners', { shop_id: ici(s), type: 'webhook', url, events: EVENEMENTS }); avis = ' Notifications : en place.'; } catch (e) { avis = ' Notifications : à ajouter à la main (' + (e.detail || e.message) + ').'; } }
      return { moyens, message: `Connecté à PayGreen (${reel(s) ? 'mode réel' : 'bac à sable'}). ${moyens.length ? 'Ouverts : ' + moyens.map(m => MOYENS[m]).join(', ') + '.' : 'Aucun moyen de paiement ouvert dans votre compte PayGreen.'}${avis}` };
    },
    async test(s) { return (await G.essai(s)).message; }
  };
  return G;
}
