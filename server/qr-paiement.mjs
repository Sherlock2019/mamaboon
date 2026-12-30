/* Payment by QR code at the counter (owner, 30 Dec 2026: « pos user does not have customer credit card or payment details but can only give to customer the QR code to pay
   with gpay or apple pay »). The customer scans the code of the unpaid bill with the phone's camera and pays on PayGreen's own page: Google Pay, Apple Pay, card, meal voucher,
   whatever the shop's contract opens.
   Two codes for one order: this one is to PAY and leads nowhere once the order is paid; the one of the ticket is to PICK UP (retour).
   The code holds OUR address (/api/pay/qr/…), which opens PayGreen's page when it is scanned: a bill printed an hour ago still works, although a PayGreen page lives 30 minutes.
   o.qr = { ref, url, cents, cree, fin, ferme?, paye?, par?, pris? } : the PayGreen payment order in progress, kept apart from o.paiement (orders paid on the website).
   Money rules: paid only when PayGreen itself says so for this order and this amount; never two payments: before cash, a card or a cancellation is recorded,
   the page is closed at PayGreen, and nothing is taken while PayGreen cannot say it is closed. */
const DUREE = 1800e3, VIEUX = 3 * 36e5;
export default function creerQR({ lireCmd, ecrireCmd, toutes, journal, reglages, F, configure, modeTest, STOCK, Err, BASE, retour, egal, euros, mailBoutique }) {
  const file = new Map(), vu = new Map();
  /* one thing at a time per order: a scan, a notification and the cashier may come together */
  const seul = (id, fn) => { const p = (file.get(id) || Promise.resolve()).catch(() => {}).then(fn); file.set(id, p); p.catch(() => {}).finally(() => { if (file.get(id) === p) file.delete(id); }); return p; };
  /** 'reel', 'essai' (PayGreen's sandbox) or '' (no keys yet) */
  const mode = (s = reglages()) => !configure('paygreen', s) ? '' : modeTest('paygreen', s) ? 'essai' : 'reel';
  const ouvert = o => !!o.qr && !o.qr.ferme && !o.qr.paye;
  /** why this order cannot be paid by QR code, or '' */
  function refus(o, s = reglages()) {
    if (o.payeLe) return 'Cette commande est déjà payée.'; if (['annulee', 'retiree'].includes(o.statut)) return 'Cette commande est terminée.';
    if (o.methode !== 'boutique' || o.acompte || o.groupe || o.coursier || !(o.total > 0)) return 'Le paiement QR n’est pas possible pour cette commande.';
    const m = mode(s); if (!m) return 'PayGreen n’est pas encore connecté : ajoutez ses clés dans l’administration, « Paiements ».';
    /* play money never marks a real order as paid, and a test never takes real money */
    if (m === 'essai' && !o.test) return 'PayGreen est en mode essai : le paiement QR marche seulement avec une commande d’essai.'; if (m === 'reel' && o.test) return 'Commande d’essai : aucun vrai paiement n’est pris.';
    return '';
  }
  const lien = o => `${BASE}/api/pay/qr/${o.id}?k=${o.jeton}`;
  /** what the bill shows: the address inside the code, only while the order can be paid with it */
  const vue = o => o.payeLe || o.methode !== 'boutique' || refus(o) ? {} : { qr: lien(o) };
  const pour = o => ({ ...o, total: o.qr?.cents ?? o.total, paiement: { ref: o.qr?.ref }, client: { ...o.client, email: o.client?.email || mailBoutique(reglages(), o.boutique) } });
  /* PayGreen has confirmed: the order is paid, a sale kept waiting goes to the kitchen */
  function payer(id, par) {
    const n = lireCmd(id); if (n.payeLe) return n; const le = new Date().toISOString();
    if (n.total !== n.qr.cents) { if (!n.qr.ecart) { n.qr.ecart = true; journal(n, `Paiement QR de ${euros(n.qr.cents)} reçu par PayGreen, mais le total est maintenant de ${euros(n.total)} : à vérifier`); ecrireCmd(n); } return n; }
    n.payeLe = le; n.encaisse = 'qr'; n.qr.paye = le; n.qr.par = par; journal(n, n.statut === 'annulee' ? 'Payée par QR APRÈS annulation : à rembourser' : `Payée par QR, confirmée par PayGreen : ${euros(n.qr.cents)}`);
    if (['attente', 'a_payer'].includes(n.statut)) n.statut = 'payee'; ecrireCmd(n); return n;
  }
  async function regarder(id, s) { const o = lireCmd(id); if (o.payeLe || !ouvert(o)) return { o }; const e = await F.etat(pour(o), s); if (e.etat === 'paye') return { o: payer(id, e.par), etat: 'paye' }; return { o: lireCmd(id), etat: e.etat }; }
  /** Ask PayGreen where the payment stands. Safe to call many times */
  function verifier(id, force = false) {
    const o = lireCmd(id); if (o.payeLe || !ouvert(o)) return Promise.resolve(o); if (!force && Date.now() - (vu.get(id) || 0) < 2500) return Promise.resolve(o);
    vu.set(id, Date.now()); if (vu.size > 2000) vu.clear(); return seul(id, async () => (await regarder(id, reglages())).o);
  }
  /** The payment page of an order: the one already open, or a new one. Returns the order; paid meanwhile = the paid order */
  const ouvrir = id => seul(id, async () => {
    const s = reglages(); let { o, etat } = await regarder(id, s); if (o.payeLe) return o; { const r = refus(o, s); if (r) throw new Err(409, r); }
    if (etat === 'libre' && o.qr.cents === o.total) return o; if (etat === 'libre') await F.annuler(pour(o), s); if (etat === 'occupe') return o; /* the customer is paying */
    const q = await nouveau(o, s), n = lireCmd(id); if (n.payeLe || refus(n, s)) return n; /* settled while PayGreen was answering: that page was shown to nobody */
    n.qr = { ...q, ...(n.qr?.pris ? { pris: n.qr.pris } : {}) }; journal(n, 'QR de paiement ouvert'); ecrireCmd(n); return n;
  });
  async function nouveau(o, s) { const p = await F.creer(pour({ ...o, qr: undefined }), s); return { ref: p.ref, url: p.url, cents: o.total, cree: new Date().toISOString(), fin: new Date(Date.now() + DUREE).toISOString() }; }
  /** Before any other payment, or a cancellation: close the page at PayGreen. Refuses when the customer has paid or is paying */
  const fermer = id => seul(id, async () => {
    const o0 = lireCmd(id); if (o0.payeLe || !ouvert(o0)) return; const s = reglages();
    if (!configure('paygreen', s)) { o0.qr.ferme = new Date().toISOString(); journal(o0, 'QR de paiement fermé sans réponse de PayGreen : clés effacées'); return void ecrireCmd(o0); }
    let r; try { r = await regarder(id, s); if (r.etat === 'libre') { await F.annuler(pour(r.o), s); r.etat = 'mort'; } }
    catch (e) { console.error(id, 'qr', e.detail || e.message); try { r = await regarder(id, s); } catch { throw new Err(503, 'PayGreen ne répond pas : impossible de savoir si le client a payé avec le QR. Ne prenez pas d’autre paiement, réessayez dans une minute.'); } }
    if (r.o.payeLe) throw new Err(409, 'Le client vient de payer avec le QR. Ne prenez pas d’autre paiement.'); if (r.etat !== 'mort') throw new Err(409, 'Le client est en train de payer avec le QR. Patientez quelques secondes.');
    const n = lireCmd(id); n.qr.ferme = new Date().toISOString(); ecrireCmd(n);
  });
  /** a sale that never was paid: nothing reached the kitchen, the portions go back on sale */
  function lacher(o, texte) { if (o.qr?.pris) { STOCK.rendre(o.boutique, o.qr.pris); delete o.qr.pris; } o.statut = 'annulee'; journal(o, texte); ecrireCmd(o); return o; }
  const enAttente = o => !!o.pos && o.statut === 'attente' && !!o.qr;
  /* every 20 seconds: a lost notification changes nothing, and a sale left unpaid for 30 minutes is dropped */
  let occupe = false; async function tour() {
    if (occupe) return; occupe = true; try { for (const o of toutes()) { if (!o.qr || o.payeLe || !(ouvert(o) || enAttente(o))) continue; const age = Date.now() - Date.parse(o.creeLe);
      try { if (enAttente(o) && age > DUREE) { await fermer(o.id); const n = lireCmd(o.id); if (enAttente(n) && !n.payeLe) lacher(n, 'Vente non payée après 30 minutes : abandonnée'); } else if (Date.now() - Date.parse(o.qr.cree) < VIEUX) await verifier(o.id); } catch (e) { if (!(e instanceof Err)) console.error('qr', o.id, e.message); } } } finally { occupe = false; } }
  setInterval(() => tour().catch(e => console.error('qr', e.message)), Number(process.env.MB_QR_TOUR) || 2e4).unref();
  /** GET /api/pay/qr/:id?k= : where the scanned code leads. Payment page, or the ticket when there is nothing left to pay */
  async function scanner(id, k, res) {
    const o = lireCmd(id); if (typeof k !== 'string' || !egal(k, o.jeton)) throw new Err(404, 'Commande introuvable'); const aller = u => { res.writeHead(302, { location: u, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); res.end(); };
    if (o.payeLe || ['annulee', 'retiree'].includes(o.statut)) return aller(retour(o));
    try { const n = await ouvrir(id); return aller(n.payeLe || !ouvert(n) ? retour(n) : n.qr.url); }
    catch (e) { console.error(id, 'qr', e.detail || e.message); const en = o.langue === 'en'; res.writeHead(503, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(`<!doctype html><html lang="${en ? 'en' : 'fr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MamaBoon</title><body style="font:18px/1.5 system-ui;margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;text-align:center;background:#fffdf4;color:#053f2d"><h1 style="font-size:24px">${en ? 'The payment page is not available' : 'La page de paiement n’est pas disponible'}</h1><p>${en ? 'Nothing was charged. Please pay at the counter.' : 'Rien n’a été débité. Réglez à la caisse.'}</p></body></html>`); }
  }
  return { mode, refus, vue, verifier, ouvrir, nouveau, fermer, lacher, enAttente, scanner, tour };
}
