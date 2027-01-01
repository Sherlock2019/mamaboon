// Kitchen app and order e-mails (owner, 19 Dec 2026).
// E-mails: the customer gets a confirmation when the order is firm (paid, or to pay at the shop) and a message when it is cancelled; the shop gets a copy
// with the customer's details. What was sent is kept in DATA/mails/<order>.json, apart from the order, so nothing is sent twice.
// Kitchen app (cuisine.html): its own long sign-in (90 days), for accounts that may open « Commandes ». It gives access to these routes only, never to the admin.
import { creerRetrouver } from './retrouver.mjs';
import { lettreDe, OFFICIELLES, marque } from './enseigne.mjs';
import { partsMixte, barreDe, SITE_V3 } from './v2.mjs'; import { creerPostes, POSTES } from './postes.mjs'; import { rembourseDe } from './bonus.mjs';
import creerQR from './qr-paiement.mjs';
import * as CODES from './codes.mjs';
import { totalDe, pctTxt } from './bonus.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DEPUIS = '2026-12-19T09:00:00.000Z'; // orders placed before this feature never get a late confirmation
const JOURS90 = 90 * 864e5, ESSAIS = [6e4, 3e5, 18e5];
const ETAPES = ['recue', 'acceptee', 'preparation', 'prete', 'remise'];
export const RAISONS = {
  rupture: ['Un produit manque', 'un produit de votre commande n’est plus disponible', 'an item in your order is no longer available'],
  charge: ['Trop de commandes', 'la cuisine ne peut pas préparer votre commande à l’heure prévue', 'the kitchen cannot prepare your order in time'],
  ferme: ['Boutique fermée', 'la boutique doit fermer exceptionnellement', 'the shop has to close exceptionally'],
  client: ['Demande du client', 'vous nous l’avez demandé', 'you asked us to cancel it'],
  absent: ['Client absent', 'la commande n’a pas été retirée', 'the order was not collected'],
};
const hote = (n, page) => base => process.env.MB_NOM ? base + page : /^https:\/\/new-mamaboon\./.test(base) ? base.replace('://new-mamaboon.', `://new-mamaboon-${n}.`) + '/admin.html' : base + page;
export const adresseCuisine = hote('kitchenapp-v3', '/cuisine.html'), adresseCaisse = hote('pos', '/caisse.html');
const MOYENS = { especes: 'espèces', carte: 'carte', ticket: 'Ticket Restaurant' }, LIBELLES = { ...MOYENS, qr: 'paiement QR', facture: 'facture de l’entreprise', partenaire: 'chez le partenaire' }; /* LIBELLES = names to show; MOYENS = what a cashier can say was received */
/* the counter shows V3's menu (owner, 19 Dec 2026): same sections, same order, same dishes. Keep in step with SECS in gourmet/js/v2.js */
const GROUPES = [['boons', 'Boons'], ['banhmi', 'Bánh mì'], ['coms', 'Cơm'], ['entrees', 'Nems'], ['aussi', 'Phở et plus'], ['desserts', 'Desserts'], ['boissons', 'Boissons']];

/* first name and initial of the last name: what the pickup screen, the customer's card and the customer's ticket show */
export const nomCourt = o => { const m = String(o.client?.nom || '').trim().split(/\s+/).filter(Boolean); if (!m.length || /^client (au comptoir|essai)$/i.test(m.join(' '))) return ''; const cap = w => w.charAt(0).toLocaleUpperCase('fr') + w.slice(1).toLocaleLowerCase('fr'); return (cap(m[0]).slice(0, 14) + (m.length > 1 && /^\d{1,3}$/.test(m.at(-1)) ? ' ' + m.at(-1) : m.length > 1 ? ' ' + m.at(-1).charAt(0).toLocaleUpperCase('fr') + '.' : '')); };

export function creerCuisine(C) {
  const { STOCK, V3_CARTE, FORMULES, MENUS_EQUIPE, remise, Err, DATA, BASE, BOUTIQUES, LIVREURS, reglages, sauver, ecrire, toutes, lireCmd, ecrireCmd, journal, texte, memeSite, lireJson, limite, scrypt, egal, signer, SECURE, EMAIL, comptes, peut, boutiqueDe, retour, rembourserAcompte, envoyerCourriel, PLATS, IMP, produits, venteOk, validerPanier, AJOUT, F, configure, modeTest } = C;
  const DM = path.join(DATA, 'mails'); fs.mkdirSync(DM, { recursive: true, mode: 0o700 });
  const fM = id => path.join(DM, id + '.json'), lireM = id => { try { return JSON.parse(fs.readFileSync(fM(id), 'utf8')); } catch { return {}; } };
  const euros = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }).replace(/[\u00a0\u202f]/g, ' ');
  const mailBoutique = (s, b) => s.cuisine?.mails?.[b] || process.env.MB_MAIL_BOUTIQUE || (process.env.MB_NOM ? '' : 'contact@mamaboon.fr') /* another restaurant (resto.mjs): never MamaBoon's mailbox */;
  const QR = creerQR({ lireCmd, ecrireCmd, toutes, journal, reglages, F, configure, modeTest, STOCK, Err, BASE, retour, egal, euros, mailBoutique });
  const livree = o => !!o.mode && o.mode !== 'retrait' || !!o.coursier;
  const jour = (o, l) => new Date(o.date + 'T12:00:00Z').toLocaleDateString(l === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  /* ── payment, in one word for the kitchen and one sentence for the customer ── */
  /* owner, 20 Dec 2026: mixed payment. o.encaisse = one way to pay, or « mixte » with o.paiements [{ moyen, cents }], which always add up to the total.
     Change is only ever given on cash (never on Ticket Restaurant): o.recu = cash handed over, o.rendu = change */
  const moyenTxt = o => (o.paiements ? o.paiements.map(p => `${MOYENS[p.moyen]} ${euros(p.cents)}`).join(', ') : LIBELLES[o.encaisse] || '') + (o.recu ? `, reçu ${euros(o.recu)}, rendu ${euros(o.rendu)}` : '');
  const reglement = (moyen, b, total) => {
    let L = [{ moyen, cents: total }];
    if (moyen === 'mixte') {
      L = Array.isArray(b.paiements) ? b.paiements.map(p => ({ moyen: p?.moyen, cents: p?.cents })) : [];
      if (L.length < 2 || L.length > 3 || new Set(L.map(p => p.moyen)).size !== L.length || L.some(p => typeof p.moyen !== 'string' || !Object.hasOwn(MOYENS, p.moyen) || !Number.isInteger(p.cents) || p.cents <= 0)) throw new Err(400, 'Paiement en plusieurs moyens : au moins deux montants, un par moyen.');
      const somme = L.reduce((t, p) => t + p.cents, 0); if (somme !== total) throw new Err(400, somme < total ? `Il manque ${euros(total - somme)}.` : `Il y a ${euros(somme - total)} de trop.`);
    } else if (typeof moyen !== 'string' || !Object.hasOwn(MOYENS, moyen)) throw new Err(400, 'Moyen de paiement inconnu.');
    const R = { encaisse: moyen, ...(moyen === 'mixte' ? { paiements: L } : {}) }, cash = L.find(p => p.moyen === 'especes')?.cents || 0;
    if (b.recu !== undefined && b.recu !== null) { if (!cash || !Number.isInteger(b.recu) || b.recu < cash || b.recu - cash > 50000) throw new Err(400, 'Espèces reçues : montant incorrect.'); R.recu = b.recu; R.rendu = b.recu - cash; }
    return R;
  };
  /* chosen by the customer in the basket: Ticket Restaurant + cash or card */
  const mixteTxt = (o, en) => partsMixte(o).map(p => `${euros(p.cents)} ${en ? { ticket: 'with Ticket Restaurant', especes: 'in cash', carte: 'by card' }[p.moyen] : { ticket: 'en Ticket Restaurant', especes: 'en espèces', carte: 'par carte' }[p.moyen]}`).join(' + ');
  const paiement = o => QR.enAttente(o) && !o.payeLe ? ['du', `Paiement QR en attente : ${euros(o.total)}`] : o.payeLe ? ['payee', 'Payée' + (moyenTxt(o) ? ' (' + moyenTxt(o) + ')' : '')] : o.methode === 'facture' ? ['facture', 'Sur facture'] : o.acompte?.statut === 'paye' ? ['du', `Non payée : encaisser ${euros(o.total)} en Ticket Restaurant (acompte de ${euros(o.acompte.cents)} payé, rendu au client)`] : o.mixte ? ['du', `Non payée : encaisser ${euros(o.total)}, soit ${mixteTxt(o)}`] : ['du', `Non payée : encaisser ${euros(o.total)}${o.titreResto ? ' en Ticket Restaurant' : ''}`];
  const payeClient = (o, en) => o.payeLe ? (en ? 'Paid' : 'Payée') : o.methode === 'facture' ? (en ? 'On invoice' : 'Sur facture') : o.acompte?.statut === 'paye' ? (en ? `Deposit of ${euros(o.acompte.cents)} paid, refunded when you pay ${euros(o.total)} at pickup` : `Acompte de ${euros(o.acompte.cents)} payé, remboursé quand vous payez ${euros(o.total)} au retrait`) : (en ? `To pay: ${euros(o.total)}` : `À payer : ${euros(o.total)}`) + (o.mixte ? `${en ? ', that is' : ', soit'} ${mixteTxt(o, en)}` : '');
  const detail = (o, en) => [...o.lignes.map(l => `${l.q} x ${l.nom}${l.format ? ` (${l.format})` : ''} : ${euros(l.cents * l.q)}`), ...(o.remise ? [`${o.remise.points ? en ? 'Club points' : 'Points Club' : o.remise.caisse ? en ? 'Discount' : 'Remise' : en ? 'Member bonus' : 'Bonus membre'} ${pctTxt(o.remise.pct)} : -${euros(o.remise.cents)}`] : []), ...(o.remiseGroupe ? [`${en ? 'Group discount' : 'Remise de groupe'} : -${euros(o.remiseGroupe.cents)}`] : []), ...(o.frais ? [`${en ? 'Delivery' : 'Livraison'} : ${euros(o.frais)}`] : []), `TOTAL : ${euros(o.total)}`].join('\n');
  const argentAnnule = (o, en) => o.acompte && o.acompte.statut === 'garde' ? (en ? `As stated in our terms of sale, the deposit of ${euros(o.acompte.cents)} is kept.` : `Comme indiqué dans nos conditions de vente, l’acompte de ${euros(o.acompte.cents)} est conservé.`)
    : o.acompte && ['rembourse', 'a_rembourser'].includes(o.acompte.statut) ? (en ? `Your deposit of ${euros(o.acompte.cents)} will be refunded.` : `Votre acompte de ${euros(o.acompte.cents)} vous est remboursé.`)
    : o.payeLe ? (en ? `You paid ${euros(o.total)}: the shop will refund you.` : `Vous avez payé ${euros(o.total)} : la boutique va vous rembourser.`) : en ? 'You have not been charged.' : 'Aucun paiement n’a été encaissé.';

  function mailClient(o, type) {
    const en = o.langue === 'en', B = BOUTIQUES[o.boutique], liv = livree(o), pre = o.test ? (en ? '[TEST] ' : '[ESSAI] ') : '', quand = `${jour(o, o.langue)}${o.heure ? (en ? ' at ' : ' à ') + o.heure : ''}`, A = o.annulation || {};
    const pied = `${en ? 'Questions? Call the shop' : 'Une question ? Appelez la boutique'} : ${B.tel}\nMamaBoon ${B.nom}, ${B.adresse}`, bonjour = `${en ? 'Hello' : 'Bonjour'} ${o.client.nom},`;
    if (type === 'annule') return { sujet: `${pre}${en ? 'Order cancelled' : 'Commande annulée'} ${o.id}`, corps: [bonjour, en ? `We are sorry: your order ${o.id} for ${quand} is cancelled${RAISONS[A.raison] ? ', because ' + RAISONS[A.raison][2] : ''}.` : `Nous sommes désolés : votre commande ${o.id} du ${quand} est annulée${RAISONS[A.raison] ? ', car ' + RAISONS[A.raison][1] : ''}.`, ...(A.message ? [A.message] : []), argentAnnule(o, en), detail(o, en), pied].join('\n\n') };
    const recue = type === 'recue', lieu = liv ? `${en ? 'Delivery' : 'Livraison'} : ${quand}\n${en ? 'Address' : 'Adresse'} : ${o.client.adresse || ''}` : `${en ? 'Pickup' : 'Retrait'} : ${quand}\nMamaBoon ${B.nom}, ${B.adresse}`;
    return { sujet: `${pre}${recue ? (en ? 'We received your order' : 'Commande reçue') : en ? 'Order confirmed' : 'Commande confirmée'} ${o.id}${o.num && !liv ? (en ? `, pickup number ${o.num}` : `, numéro de retrait ${o.num}`) : ''}`,
      corps: [bonjour, ...(o.num && !liv ? [`${en ? 'Your pickup number' : 'Votre numéro de retrait'} : ${o.num}${nomCourt(o) ? `\n${en ? 'Name' : 'Nom'} : ${nomCourt(o)}` : ''}\n${en ? 'It shows on the shop screen when your order is ready.' : 'Il s’affiche sur l’écran de la boutique quand votre commande est prête.'}`] : []), recue && o.coursier?.prixFixe ? (en ? 'We received your order. The delivery price below is final. The shop will contact you to arrange the payment.' : 'Nous avons bien reçu votre commande. Le prix de la livraison ci-dessous est définitif. La boutique vous contacte pour organiser le paiement.') : recue ? (en ? 'We received your order. The shop will call you to confirm the delivery price and the payment.' : 'Nous avons bien reçu votre commande. La boutique vous appelle pour confirmer le prix de la livraison et le paiement.') : en ? 'Thank you, your order is confirmed.' : 'Merci, votre commande est confirmée.', `${en ? 'Order' : 'Commande'} ${o.id}\n${lieu}`, detail(o, en), `${en ? 'Payment' : 'Paiement'} : ${payeClient(o, en)}`, `${en ? 'Follow your order' : 'Suivre votre commande'} : ${retour(o)}`, pied].join('\n\n') };
  }
  function mailShop(o, type) {
    const T = { recue: o.coursier?.prixFixe ? 'Livraison, paiement à organiser' : 'Livraison à confirmer', confirme: 'Nouvelle commande', annule: 'Commande annulée' }[type], A = o.annulation || {}, c = o.client, B = BOUTIQUES[o.boutique];
    return { sujet: `${o.test ? '[ESSAI] ' : ''}${T}${o.num ? ' ' + o.num : ''} ${o.id}, ${B.nom}, ${o.date} ${o.heure || ''}`.trim(), corps: [`${T} : ${o.id}`,
      `${livree(o) ? 'Livraison' : 'Retrait'} ${B.nom} : ${jour(o)} ${o.heure || ''}`, `Client : ${c.nom}${c.societe ? ', ' + c.societe : ''}\nTéléphone : ${c.tel}\nE-mail : ${c.email}${c.adresse ? '\nAdresse : ' + c.adresse : ''}${o.livraison?.acces ? '\nAccès : ' + o.livraison.acces : ''}`,
      ...(type === 'annule' ? [`Raison : ${RAISONS[A.raison]?.[0] || 'non indiquée'}${A.par ? ', par ' + A.par : ''}\n${o.payeLe ? `À REMBOURSER au client : ${euros(o.total)}` : argentAnnule(o)}`] : [`Paiement : ${paiement(o)[1]}`]),
      detail(o), ...(o.note ? ['Message du client : ' + o.note] : []), ...(o.etiquettes ? ['Étiquettes : ' + o.etiquettes.join(', ')] : []), 'Appli cuisine : ' + adresseCuisine(BASE)].join('\n\n') };
  }

  /* ── which e-mail is due, sent once, tried again when it fails ── */
  const du = (o, M) => {
    if (o.statut === 'annulee') return o.annulation || Object.keys(M.envoyes || {}).some(x => !x.startsWith('annule')) ? 'annule' : null;
    if (o.statut === 'attente' || o.groupe?.attente || o.statut === 'retiree' || o.acompte?.statut === 'attente' || o.creeLe < DEPUIS) return null;
    return o.coursier && !o.coursier.confirme ? 'recue' : 'confirme';
  };
  const enCours = new Set(), prevus = new Map();
  async function traiter(id, essai = 0) {
    prevus.delete(id); if (enCours.has(id)) return prevoir(id, 1500, essai);
    enCours.add(id); let rate = null;
    try {
      const o = lireCmd(id), M = lireM(id), type = du(o, M); if (!type) return; M.envoyes ||= {};
      const k = type === 'confirme' && o.coursier ? type + ':' + o.total : type, s = reglages();
      for (const [qui, a, msg, rep] of [['client', o.client.email, mailClient, mailBoutique(s, o.boutique)], ['boutique', mailBoutique(s, o.boutique), mailShop, o.client.email]].filter(x => x[1])) {
        if (M.envoyes[k + '>' + qui] || !a || (qui === 'boutique' && o.pos) || (qui === 'client' && type === 'annule' && o.annulation?.prevenir === false)) continue;
        try { const x = msg(o, type); await envoyerCourriel(a, x.sujet, x.corps, rep); M.envoyes[k + '>' + qui] = new Date().toISOString(); if (M.erreurs) delete M.erreurs[qui]; }
        catch (e) { rate = e; (M.erreurs ||= {})[qui] = { le: new Date().toISOString(), type, texte: String(e.message).slice(0, 120) }; console.error(id, 'e-mail', qui, e.message); }
        ecrire(fM(id), M);
      }
    } catch (e) { console.error(id, 'e-mail', e.message); } finally { enCours.delete(id); }
    if (rate && essai < ESSAIS.length) prevoir(id, ESSAIS[essai], essai + 1);
  }
  const prevoir = (id, ms, essai = 0) => { clearTimeout(prevus.get(id)); const t = setTimeout(() => traiter(id, essai), ms); t.unref?.(); prevus.set(id, t); };
  /* what goes on paper: with the link of the QR code, never sent to the screens */
  const papier = o => ({ ...vue(o), appel: nomCourt(o), lien: retour(o) });
  /* a print noted in the history: saved without starting the automatic printing, or one copy would bring other papers out (30 Dec 2026) */
  let sansPapier = false; const noterImpression = (o, texte) => { journal(o, texte); sansPapier = true; try { ecrireCmd(o); } finally { sansPapier = false; } };
  /** Called after every order save. */
  const apresCmd = o => { try { if (numeroter(o)) { journal(o, `Numéro de service : ${o.num}`); ecrireCmd(o); return; }
    /* the payment or the delivery changed: only the operational code follows, and the change is written down */
    if (o.codes) { const c = CODES.codeDe(o); if (c !== o.codes.code) { journal(o, `Code : ${o.codes.code} → ${c}`); o.codes.code = c; ecrireCmd(o); return; } } } catch (e) { console.error(o.id, 'numéro', e.message); } prevoir(o.id, 300); if (sansPapier) return; try { const t = du(o, lireM(o.id)); if (t && (t !== 'annule' || o.annulation)) IMP.imprimer(papier(o), t, reglages());
    /* owner, 20 Dec 2026: « have each order print also a pickup ticket after payment »: one paper for the customer (number, first name, dishes), once, as soon as it is paid */
    if (t === 'confirme' && (o.payeLe || o.source === 'kiosque' /* the kiosk gives its ticket at once, paid or not (30 Dec 2026) */) && o.num && !livree(o)) IMP.imprimer(papier(o), 'client', reglages()); } catch (e) { console.error(o.id, 'impression', e.message); } };

  const PO = creerPostes({ Err, reglages, sauver, composants: C.composants });
  /* ── sign-in of both apps: accounts with « Commandes » or the « Caissier » right ── */
  const droit = u => peut(u, 'commandes') || peut(u, 'appcaisse'), chef = u => u.role === 'admin' || peut(u, 'commandes');
  const vuePour = (o, moi) => { const v = vue(o); if (v.annulation?.noter && !chef(moi)) v.annulation.valider = true; if (v.remboursable && !chef(moi)) v.valider = true; return v; }; /* the refund form asks for a manager */
  const COOKIE = SECURE ? '__Host-mbcuisine' : 'mbcuisine', cookieDe = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${SECURE ? '; Secure' : ''}`;
  const ouvrir = u => { const t = Buffer.from(JSON.stringify({ exp: Date.now() + JOURS90, u: u.id, v: u.v || 0 })).toString('base64url'); return cookieDe(`${t}.${signer('cuisine:' + t)}`, JOURS90 / 1000); };
  const qui = (req, s) => {
    const c = (req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '=')), [t, sig] = (c ? c.slice(COOKIE.length + 1) : '').split('.');
    if (!t || !sig || !egal(sig, signer('cuisine:' + t))) throw new Err(401, 'Connectez-vous.');
    const d = JSON.parse(Buffer.from(t, 'base64url')), u = (s.utilisateurs || []).find(x => x.id === d.u);
    if (!(d.exp > Date.now()) || !u || u.actif === false || d.v !== (u.v || 0) || !droit(u)) throw new Err(401, 'Session expirée, reconnectez-vous.');
    return u;
  };

  /* ── what the kitchen sees ── */
  const paris = (t = Date.now()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
  const etapeDe = o => o.statut === 'prete' ? 'prete' : o.statut === 'retiree' ? 'remise' : o.statut === 'annulee' ? 'annulee' : ['acceptee', 'preparation'].includes(o.suivi?.cuisine) ? o.suivi.cuisine : ['prete', 'remise'].includes(o.suivi?.cuisine) ? 'preparation' : 'recue';
  const vue = o => { const M = lireM(o.id), [pe, pt] = paiement(o), e = Object.keys(M.envoyes || {}).filter(x => x.endsWith('>client'));
    return { ...(C.VISAGES?.url(o) ? { visage: C.VISAGES.url(o) } : {}), id: o.id, num: o.num || '', ...CODES.vueCodes(o), par: o.par || '', test: !!o.test, boutique: o.boutique, boutiqueNom: BOUTIQUES[o.boutique].nom, pos: !!o.pos, service: o.service || '', attend: o.asap ? Math.max(0, Math.round((Date.now() - Date.parse(o.creeLe)) / 6e4)) : null, date: o.date, heure: o.heure || '', creeLe: o.creeLe, livraison: livree(o), etape: etapeDe(o), paiement: { etat: pe, texte: pt }, /* owner, 20 Dec 2026: source and how it is paid, on the kitchen card */
      origine: o.partenaire ? o.partenaire.nom : o.recurrent ? 'Entreprise' : o.pos ? 'Comptoir' : o.source === 'kiosque' ? 'Borne' : 'En ligne', moyen: o.encaisse ? String(o.paiements ? o.paiements.map(p => MOYENS[p.moyen]).join(' + ') : LIBELLES[o.encaisse] || o.encaisse).replace(/^./, c => c.toUpperCase()) : o.mixte ? partsMixte(o).map(p => MOYENS[p.moyen]).join(' + ').replace(/^./, c => c.toUpperCase()) : o.titreResto ? 'Ticket Restaurant' : o.methode === 'facture' ? 'Sur facture' : o.methode === 'boutique' ? 'À payer en boutique' : o.methode === 'coursier' ? 'Coursier' : 'Carte en ligne', encaisser: !o.payeLe && o.methode === 'boutique', ...QR.vue(o), ...(QR.enAttente(o) ? { tenu: true } : {}), ...(o.payeLe ? {} : o.mixte ? { prevu: partsMixte(o) } : o.titreResto ? { prevu: [{ moyen: 'ticket', cents: o.total }] } : {}), total: o.total, frais: o.frais || 0, remise: o.remise || null, remiseGroupe: o.remiseGroupe || null,
      client: { nom: o.client.nom, tel: o.client.tel, email: o.client.email, adresse: o.client.adresse || '', societe: o.client.societe || '' }, acces: o.livraison?.acces || '', livreur: LIVREURS[o.suivi?.livreur || o.coursier?.livreur] || '', prixAConfirmer: !!o.coursier && !o.coursier.confirme, prixFixe: !!o.coursier?.prixFixe, acompte: o.acompte?.statut === 'paye' ? o.acompte.cents : 0,
      ...(o.groupe ? { groupe: { nom: o.groupe.nom || '', organisateur: o.groupe.organisateur || '', id: o.groupe.id, type: o.groupe.type || 'GROUP_DELIVERY', seul: !!o.groupe.seul, code: o.groupe.code, ord: o.groupe.ord, rang: o.groupe.rang, sur: o.groupe.sur, confirme: o.groupe.confirme } } : {}), note: o.note || '', ...(o.lignes.some(l => l.alcool) ? { alcool: true } : {}), etiquettes: o.etiquettes || [], postes: PO.vue(o), lignes: o.lignes.map(l => ({ q: l.q, nom: l.nom, format: l.format || '', cents: l.cents, postes: PO.deLigne(l.id), ...(l.menu ? { menu: l.menu } : {}), ...(l.promo ? { promo: { lot: l.promo.lot } } : {}) })),
      ...(o.payeLe && !o.rembourseLe ? { remboursable: o.total - rembourseDe(o) } : {}), ...(o.remboursements?.length ? { rembourse: rembourseDe(o) } : {}), annulation: o.statut === 'annulee' ? { raison: RAISONS[o.annulation?.raison]?.[0] || '', rembourser: !!o.payeLe && !o.rembourseLe || o.acompte?.statut === 'a_rembourser', ...(o.payeLe && !o.rembourseLe ? { noter: true } : {}), ...(o.rembourseLe ? { remboursee: true } : {}) } : null,
      mail: M.erreurs?.client ? { etat: 'erreur', texte: M.erreurs.client.texte } : e.length ? { etat: 'ok', type: e.at(-1).split(/[:>]/)[0] } : null }; };
  const finLe = o => o.annulation?.le || (o.journal || []).at(-1)?.a || o.creeLe;

  /* ── short service number (Boon OS spec 3.1, owner 20 Dec 2026): A042 at Antibes, S042 at Sophia, E042 for test orders.
     One count per shop and pickup day for web AND counter orders, so two active orders never share a number. Given once, when the
     order first reaches the kitchen; kept in DATA/numeros.json by order id too, so a later save of an older copy keeps the same number. ── */
  const FN = path.join(DATA, 'numeros.json');
  const visible = o => !o.archive /* « Tout remettre à zéro » (remise.mjs) */ && o.statut !== 'attente' && !o.groupe?.attente /* a paid share waits until the whole group is confirmed */ && o.acompte?.statut !== 'attente';
  function numeroter(o) {
    if (o.num || !visible(o) || o.statut === 'annulee' /* a sale dropped before its payment uses no number */ || !o.date || !o.boutique) return false;
    let d; try { d = JSON.parse(fs.readFileSync(FN, 'utf8')); } catch { d = {}; } d.n ||= {}; d.ids ||= {};
    const s = reglages(), coder = () => { const P = new Map(produits(s).map(p => [p.id, p.rayon])); for (const l of o.lignes) l.menu ||= CODES.menuLigne(l, id => P.get(id)); };
    if (d.ids[o.id]) { o.num = d.ids[o.id][0]; if (d.ids[o.id][2]) { coder(); o.codes = { interne: d.ids[o.id][2] }; o.codes.code = CODES.codeDe(o); } return true; }
    const L = o.test ? 'E' : lettreDe(s, o.boutique), k = `${L}|${o.boutique}|${o.date}`, n = Math.max(0, ...Object.entries(d.n).filter(([x]) => x.endsWith(`|${o.boutique}|${o.date}`) && x.startsWith('E|') === !!o.test).map(([, y]) => y)) /* the count goes on when the letter of the shop changes during the day */ + 1, vieux = paris(Date.now() - 7 * 864e5).date;
    for (const x of Object.keys(d.n)) if (x.split('|')[2] < vieux) delete d.n[x];
    for (const [x, [, j]] of Object.entries(d.ids)) if (j < vieux) delete d.ids[x];
    o.num = L + String(n).padStart(3, '0'); d.n[k] = n;
    coder(); o.codes = { interne: CODES.interne(s, o, BOUTIQUES[o.boutique].nom) }; o.codes.code = CODES.codeDe(o); d.ids[o.id] = [o.num, o.date, o.codes.interne]; ecrire(FN, d); return true;
  }
  /* pickup screen (retrait.html): numbers only, never a name, a phone or an amount; the selfie only if the customer chose to show it (visages.mjs); orders picked up at the shop today */
  function ecranRetrait(b, essai) {
    const ici = paris(), mn = x => +x.slice(0, 2) * 60 + +x.slice(3), maint = mn(ici.heure);
    /* owner, 20 Dec 2026: « pickup app still not picking up dishes out of the kitchen ». Test orders (numbers E…) now show too, so a
       test from the counter is seen; ?essai=1 still shows tests only. ailleurs: open orders of the other shops, shown when this screen is empty */
    /* owner, 20 Dec 2026: « pickup screen is not updating ». It follows the kitchen: today's orders, plus an order for another day that the kitchen
       started or finished today (it is being cooked now, so the customer is coming now) */
    /* the time of the last kitchen step only: a number or an e-mail written today on an older order must not bring it back (owner's screen showed A001 three times) */
    const etapeLe = o => [...(o.journal || [])].reverse().find(j => /^Cuisine : /.test(j.texte || ''))?.a;
    const cuisineAuj = o => { const a = etapeLe(o); return ['acceptee', 'preparation', 'prete'].includes(etapeDe(o)) && !!a && paris(Date.parse(a)).date === ici.date; };
    const ouv = o => (o.date === ici.date || cuisineAuj(o)) && o.num && (!essai || o.test) && visible(o) && !['annulee', 'retiree'].includes(o.statut) && !livree(o), T = toutes().filter(ouv);
    const l = T.filter(o => o.boutique === b), ailleurs = {}; for (const o of T) if (o.boutique !== b && BOUTIQUES[o.boutique]) ailleurs[BOUTIQUES[o.boutique].nom] = (ailleurs[BOUTIQUES[o.boutique].nom] || 0) + 1;
    const prep = l.filter(o => { const e = etapeDe(o); return ['acceptee', 'preparation'].includes(e) || (e === 'recue' && (o.asap || !o.heure || mn(o.heure) - maint <= 30)); }).sort((x, y) => (x.heure || '').localeCompare(y.heure || '') || x.num.localeCompare(y.num));
    const pretes = l.filter(o => etapeDe(o) === 'prete').sort((x, y) => finLe(x).localeCompare(finLe(y)));
    /* owner, 20 Dec 2026: « with name of customer and order number ». The screen faces the street: first name and the initial of the last name only, never the full name */
    const court = nomCourt;
    /* owner, 20 Dec 2026: « give the time estimate from the kitchen as well ». A booked pickup time is the estimate; « as soon as possible »
       = when the order came in + the shop's preparation time (admin › V2 › Préparation). Past it, still cooking: « bientôt », never a time already gone */
    const pm = Math.max(5, Number(reglages().v2?.boutiques?.[b]?.prep) || 20), hm = d => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
    const vers = o => { const h = !o.asap && /^\d\d:\d\d$/.test(o.heure || '') ? o.heure : hm(Date.parse(o.creeLe) + pm * 6e4); return mn(h) <= maint ? 'bientôt' : h; };
    /* lg: the order's language (site language, or chosen at the counter): the pickup screen announces each order in it (owner, 20 Dec 2026) */
    /* owner, 20 Dec 2026: « I should have details of orders ». Dishes and quantities only (never a price), 3 lines then « +N » */
    /* owner, 20 Dec 2026: « show all text, 3 per row »: every dish (8 lines at most, then « +N »), full names */
    const plats = o => { const L = (o.lignes || []).filter(l => l.q > 0).map(l => `${l.q} × ${String(l.nom || l.id).slice(0, 80)}`); return L.length > 8 ? [...L.slice(0, 7), `+${L.length - 7}`] : L; };
    const vu = o => ({ num: o.num, ...(C.VISAGES?.url(o) ? { photo: C.VISAGES.url(o) } : {}), nom: court(o), lg: o.langue === 'en' ? 'en' : 'fr', plats: plats(o) }), vuPrep = o => ({ ...vu(o), vers: vers(o) });
    return { boutique: BOUTIQUES[b].nom, heure: ici.heure, prep: prep.map(vuPrep), pretes: pretes.map(vu), ailleurs };
  }

  async function agir(o, b, s, moi) {
    const S = o.suivi ||= { cuisine: 'recue' }, fini = ['annulee', 'retiree'].includes(o.statut);
    /* a sale waiting for its QR payment: shown, paid another way or cancelled, nothing else */
    const tenu = QR.enAttente(o) && (['encaisser', 'annuler', 'qr'].includes(b.action) || b.action === 'imprimer' && b.type === 'addition');
    if (o.statut === 'attente' && !tenu || o.acompte?.statut === 'attente') throw new Err(400, 'Le client n’a pas terminé son paiement.');
    if (b.action === 'message') { const t = texteLong(b.texte); await envoyerCourriel(o.client.email, `MamaBoon, ${o.langue === 'en' ? 'your order' : 'votre commande'} ${o.id}`, `${o.langue === 'en' ? 'Hello' : 'Bonjour'} ${o.client.nom},\n\n${t}\n\nMamaBoon ${BOUTIQUES[o.boutique].nom}, ${BOUTIQUES[o.boutique].tel}`, mailBoutique(s, o.boutique)).catch(() => { throw new Err(502, 'E-mail non envoyé. Appelez le client.'); }); const n = lireCmd(o.id); journal(n, `Message envoyé au client par ${moi.nom} : ${t.slice(0, 200)}`); ecrireCmd(n); return n; }
    if (b.action === 'imprimer') { const voulu = b.type || (b.client === true ? 'client' : 'cuisine'), NOM = { cuisine: 'ticket cuisine', client: 'ticket client', addition: 'addition' }; if (!Object.hasOwn(NOM, voulu)) throw new Err(400, 'Ticket inconnu.');
      if (voulu !== 'cuisine' && o.statut === 'annulee') throw new Err(400, 'Cette commande est annulée.'); if (voulu === 'client' && !o.num) throw new Err(400, 'Cette commande n’a pas encore de numéro.');
      /* the bill printed by the computer of the counter itself (owner, 30 Dec 2026): written in the history like the others, so the next one says DUPLICATA */
      /* before the payment it is another paper (« à payer »): the paid one that follows is not a DUPLICATA */ const note = voulu === 'addition' && !o.payeLe && o.methode !== 'facture', mot = note ? 'addition à payer' : NOM[voulu], sorties = (o.journal || []).filter(x => note ? /^Impression : addition à payer/.test(x.texte) : /^Impression : addition(?! à payer)/.test(x.texte)), parPC = sorties.some(x => / sur l’ordinateur/.test(x.texte)); if (b.ici === true) { if (voulu !== 'addition') throw new Err(400, 'Ticket inconnu.'); const d = sorties.length > 0; noterImpression(o, `Impression : ${mot}${d ? ', DUPLICATA' : ''} sur l’ordinateur (${moi.nom})`); b.fait = d ? 'duplicata' : 'imprime'; return o; }
      const r = b.fait = IMP.imprimer({ ...papier(o), ...(voulu === 'addition' && parPC ? { dejaSortie: true } : {}) }, note ? 'note' : voulu !== 'cuisine' ? voulu : o.statut === 'annulee' ? 'annule' : o.coursier && !o.coursier.confirme ? 'recue' : 'confirme', s, true); if (r !== 'attente') noterImpression(o, `Impression : ${mot}${r === 'duplicata' ? ', DUPLICATA' : ''} (${moi.nom})`); return o; }
    /* the money given back, noted by the person who did it (owner, 31 Dec 2026): it never moves money by itself */
    if (b.action === 'rembourser') { const cle = typeof b.cle === 'string' && /^[\w-]{8,60}$/.test(b.cle) ? b.cle : ''; if (cle && (o.remboursements || []).some(r => r.cle === cle)) return o; /* the same request sent twice */
      if (!o.payeLe || o.rembourseLe) throw new Err(400, 'Rien à rembourser sur cette commande.'); const reste = o.total - rembourseDe(o), cents = b.cents === undefined ? reste : b.cents; if (!Number.isInteger(cents) || cents < 1 || cents > reste) throw new Err(400, `Montant à rembourser : entre 0,01 € et ${euros(reste)}.`);
      if (!fini && cents === reste) throw new Err(400, 'Annulez d’abord la commande pour tout rembourser.');
      if (!['especes', 'carte', 'ticket', 'ligne'].includes(b.moyen)) throw new Err(400, 'Choisissez comment le client est remboursé.');
      const motif = texte(b.motif, 120, 'Raison du remboursement'); let valide = moi;
      /* a cashier asks, a manager of that shop approves with their own password; nothing is kept for the next refund */
      if (!chef(moi)) { limite('curemb' + moi.id, 20, 36e5); const n = String(b.responsable || '').trim().toLowerCase().slice(0, 30), x = (s.utilisateurs || []).find(y => y.nom === n && y.actif !== false), h = await scrypt(String(b.motdepasse || '').slice(0, 200), x ? x.sel : 'x');
        if (!x || !egal(h, x.hash) || !chef(x) || boutiqueDe(x) && boutiqueDe(x) !== o.boutique) throw new Err(403, 'Remboursement refusé : un responsable doit valider avec son nom et son mot de passe.'); valide = x; o = lireCmd(o.id); if (!o.payeLe || o.total - rembourseDe(o) !== reste) throw new Err(409, 'Cette commande vient de changer. Recommencez.'); }
      const le = new Date().toISOString(); (o.remboursements ||= []).push({ ...(cle ? { cle } : {}), le, cents, moyen: b.moyen, motif, par: moi.nom, valide: valide.nom }); if (cents === reste) { o.rembourseLe = le; o.remboursePar = moi.nom; o.rembourseValide = valide.nom; o.rembourseMotif = motif; o.rembourseMoyen = b.moyen; }
      b.valide = valide.nom; journal(o, `Remboursée par ${moi.nom}${valide === moi ? '' : ', validé par ' + valide.nom} : ${euros(cents)}${cents === reste ? '' : ` sur ${euros(o.total)}`}, ${b.moyen === 'ligne' ? 'chez le prestataire de paiement' : MOYENS[b.moyen]}. Raison : ${motif}`); ecrireCmd(o); return o; }
    if (fini) throw new Err(400, o.statut === 'annulee' ? 'Cette commande est déjà annulée.' : 'Cette commande est déjà remise.');
    if (b.action === 'qr') return QR.ouvrir(o.id);
    if (b.action === 'annuler') {
      if (!Object.hasOwn(RAISONS, b.raison || '')) throw new Err(400, 'Choisissez une raison.'); if (tenu) return QR.lacher(o, `Vente abandonnée avant le paiement par ${moi.nom} : ${RAISONS[b.raison][0]}`); /* the kitchen never saw it: no paper, no e-mail */
      const message = b.message ? texteLong(b.message) : '';
      if (o.acompte?.statut === 'paye') {
        if (b.raison === 'absent') { o.acompte.statut = 'garde'; journal(o, `Acompte de ${euros(o.acompte.cents)} conservé : commande non retirée`); }
        else try { await rembourserAcompte(o, s); } catch (e) { console.error(o.id, 'remboursement', e.detail || e.message); throw new Err(502, 'Remboursement de l’acompte refusé. Commande non annulée : réessayez.'); }
      }
      o.statut = 'annulee'; o.annulation = { le: new Date().toISOString(), par: moi.nom, raison: b.raison, message, prevenir: b.prevenir !== false };
      journal(o, `Annulée en cuisine par ${moi.nom} : ${RAISONS[b.raison][0]}${o.payeLe ? '. À REMBOURSER au client : ' + euros(o.total) : ''}`); ecrireCmd(o); return o;
    }
    if (b.action === 'prix') {
      if (!o.coursier) throw new Err(400, 'Cette commande n’a pas de livraison à confirmer.'); if (o.payeLe) throw new Err(400, 'Commande déjà payée : le prix ne change plus.');
      if (o.coursier.prixFixe) { o.coursier.confirme = true; journal(o, `Paiement organisé avec le client, livraison à ${euros(o.frais)} (${moi.nom})`); ecrireCmd(o); return o; } /* price accepted online: never changed here */
      if (typeof b.prix !== 'number' || !(b.prix >= 0 && b.prix <= 200)) throw new Err(400, 'Prix de la livraison : entre 0 et 200 €.');
      o.frais = Math.round(b.prix * 100); o.total = totalDe(o); o.coursier.confirme = true; if (o.livraison) o.livraison.zone = 'Prix confirmé'; journal(o, 'Livraison confirmée au client : ' + euros(o.frais)); ecrireCmd(o); return o;
    }
    /* money taken at the counter, before or when the order is handed over */
    const encaisser = async () => {
      if (o.payeLe && o.encaisse === 'qr') throw new Err(409, 'Le client vient de payer avec le QR. Ne prenez pas d’autre paiement.'); /* the confirmation came just before the cashier's tap */ if (o.payeLe || o.methode !== 'boutique') throw new Err(400, 'Rien à encaisser.'); if (o.coursier && !o.coursier.confirme) throw new Err(400, 'Confirmez d’abord le prix de la livraison avec le client.'); const R = b.moyen === undefined ? null : reglement(b.moyen, b, o.total);
      if (o.acompte?.statut === 'paye') try { await rembourserAcompte(o, s); } catch (e) { console.error(o.id, 'remboursement', e.detail || e.message); throw new Err(502, 'Remboursement de l’acompte refusé. Réessayez.'); }
      o.payeLe = new Date().toISOString(); Object.assign(o, R); if (['a_payer', 'attente'].includes(o.statut)) o.statut = 'payee'; journal(o, `Encaissée en boutique${R ? ', ' + moyenTxt(o) : ''} (${moi.nom})`);
    };
    if (b.action === 'encaisser') { await encaisser(); ecrireCmd(o); return o; }
    /* the staff corrects the kind of menu, or notes how the customer will pay: the number, the QR code and the internal identifier stay */
    if (b.action === 'codes') { if (!o.codes) throw new Err(400, 'Commande enregistrée avant les nouveaux codes : elle garde son numéro.');
      if (b.menu !== undefined) { if (typeof b.menu !== 'string' || !Object.hasOwn(CODES.MENUS, b.menu)) throw new Err(400, 'Type de menu inconnu.'); if (b.menu !== CODES.menuDe(o)) o.codes.menuChoisi = b.menu; }
      if (b.moyen !== undefined) { if (o.payeLe || o.methode !== 'boutique') throw new Err(400, 'Le paiement de cette commande ne change plus.'); if (b.moyen !== '' && b.moyen !== 'mixte' && !Object.hasOwn(MOYENS, String(b.moyen))) throw new Err(400, 'Moyen de paiement inconnu.'); if (b.moyen) o.moyenPrevu = b.moyen; else delete o.moyenPrevu; }
      journal(o, `Codes modifiés par ${moi.nom}`); ecrireCmd(o); return lireCmd(o.id); }
    const auPoste = b.action === 'poste' && Object.hasOwn(POSTES, String(b.poste)); if (!auPoste && (b.action !== 'etape' || !ETAPES.includes(b.etape))) throw new Err(400, 'Action inconnue.');
    if (o.coursier && !o.coursier.confirme) throw new Err(400, 'Confirmez d’abord le prix de la livraison avec le client.');
    if (o.groupe && !o.groupe.confirme) throw new Err(400, `Attendez que le groupe ${o.groupe.code} soit confirmé.`);
    if (o.groupe && b.etape === 'remise' && !o.groupe.seul) throw new Err(400, `Commande du groupe ${o.groupe.code} : vérifiez tous les sacs à la caisse, onglet « Groupes ».`);
    if (o.groupe?.seul && b.etape === 'remise' && !o.payeLe) throw new Err(400, 'À encaisser en entier avant la livraison.');
    if (!o.payeLe && !['boutique', 'facture'].includes(o.methode)) throw new Err(400, 'Cette commande n’est pas payée.');
    if (b.etape === 'remise' && etapeDe(o) !== 'prete') throw new Err(409, 'Cette commande n’est pas encore prête. La cuisine doit d’abord la marquer « Prête ».'); /* owner's test plan, T09B */
    if (b.etape === 'remise' && !o.payeLe && o.methode === 'boutique') {
      if (b.encaisse !== true) throw new Err(400, 'Encaissez d’abord le client.');
      await encaisser();
    }
    /* one station has finished: the whole order is ready only when every station it needs has said so. Said twice = nothing more happens */
    if (auPoste) { const veut = PO.besoin(o), P = S.postes ||= {}; if (!veut.includes(b.poste)) throw new Err(400, 'Rien à préparer à ce poste pour cette commande.'); if (P[b.poste] || etapeDe(o) === 'prete') return o;
      P[b.poste] = { le: new Date().toISOString(), par: moi.nom }; journal(o, `Poste ${POSTES[b.poste]} : prêt (${moi.nom})`);
      if (!veut.every(k => P[k])) { S.cuisine = 'preparation'; o.statut = o.payeLe ? 'payee' : 'a_payer'; ecrireCmd(o); return o; } b.etape = 'prete'; }
    else if (['recue', 'acceptee'].includes(b.etape)) delete S.postes;
    S.cuisine = b.etape; o.statut = b.etape === 'prete' ? 'prete' : b.etape === 'remise' ? 'retiree' : o.payeLe ? 'payee' : 'a_payer'; if (b.etape === 'remise' && S.livraison) S.livraison = 'livree';
    journal(o, `Cuisine : ${b.etape} (${moi.nom})`); ecrireCmd(o); return o;
  }
  const texteLong = v => { const t = typeof v === 'string' ? v.replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim() : ''; if (!t) throw new Err(400, 'Écrivez le message.'); if (t.length > 600) throw new Err(400, 'Message trop long (600 signes).'); return t; };

  function commandeEssai(b, bt) {
    const email = texte(b.email, 120, 'E-mail').toLowerCase(), tel = texte(b.tel || '06 00 00 00 00', 25, 'Téléphone'), liv = b.livraison === true; if (!EMAIL.test(email)) throw new Err(400, 'E-mail invalide.'); if (!/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.');
    const q = paris(Date.now() + 18e5), m = Math.ceil(+q.heure.slice(3) / 15) * 15, h = +q.heure.slice(0, 2) + (m === 60 ? 1 : 0), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', le = new Date().toISOString();
    const lignes = PLATS.filter(p => ['coms-0', 'boons-1', 'entrees-1'].includes(p.id)).map((p, i) => ({ id: p.id, nom: p.nom, format: p.format || '', q: i + 1, cents: Math.round((p.prix || 10) * 100) })), sous = lignes.reduce((t, l) => t + l.q * l.cents, 0), frais = liv ? 500 : 0;
    return { id: `MB-${paris().date.replace(/-/g, '').slice(2)}-${[...crypto.randomBytes(6)].map(x => A[x % 32]).join('')}`, v2: true, test: true, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: le, statut: liv ? 'payee' : 'a_payer', ...(liv ? { payeLe: le } : {}), methode: liv ? 'simu' : 'boutique', langue: 'fr', source: 'cuisine', boutique: bt, date: q.date, heure: `${String(h % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
      mode: liv ? 'livraison' : 'retrait', client: { nom: 'Client Essai', email, tel, ...(liv ? { adresse: '1 place du Général de Gaulle, 06600 Antibes' } : {}) }, note: 'Commande d’essai : sans coriandre, merci.', lignes, frais, total: sous + frais, ...(liv ? { livraison: { zone: 'Essai', km: 1, acces: '2e étage, code 1234' } } : {}), suivi: { cuisine: 'recue', ...(liv ? { livraison: 'a_prevoir', livreur: 'maison', lien: '' } : {}) }, journal: [{ a: le, texte: 'Commande d’essai créée dans l’appli cuisine' }] };
  }

  /* ── counter (POS): the shop takes an order on site; it goes to the kitchen screen like a web order ── */
  /* same picture as the site: an uploaded photo, else the real photo, unless the admin chose drawings */
  const photoV3 = (x, s) => !/^(\/|https:)/.test(x.photo || '') && s.imagesPlats !== 'dessins' && V3_CARTE.reelles.includes(x.id) ? `assets/carte-photo/${x.id}.webp` : x.photo || '';
  const enVente = s => produits(s).filter(p => !p.masque && venteOk(p.id, s) && !/^e[a-z]-/.test(p.id) /* team-menu prices */);
  const absent = (ids, s) => Object.keys(BOUTIQUES).filter(b => ids.some(id => (t => t && (t.vendu === false || (t.place === null && t.retrait === null)))(s.tarifs?.[b]?.[id])) || ids.some(id => (V3_CARTE.absents.includes(id) && !s.tarifs?.[b]?.[id]) /* a shop's own list wins over the catalogue file */ || (s.v2?.boutiques?.[b]?.indispo || []).includes(id)));
  /* « Menu Ticket Resto » and « Menu d'équipe » at the counter (owner, 19 Dec 2026): the site's formulas and team menus, with today's prices */
  function menusCaisse(s) {
    const l = produits(s), v = id => l.find(x => x.id === id && !x.masque && x.prix > 0 && venteOk(id, s)), ct = id => Math.round(v(id).prix * 100), a = v(AJOUT.id) && v(AJOUT.base);
    return { remise: remise(s), ajout: a ? { id: AJOUT.id, nom: 'Mama Mango Coco', cents: ct(AJOUT.id), indispo: absent([AJOUT.base], s) } : null,
      ticket: FORMULES.map(f => ({ k: f.cle, nom: (f.id && v(f.id)?.nom) || f.nom, desc: f.desc, choix: f.choix.filter(c => c.ids.every(v)).map(c => ({ court: c.court, ids: [...c.ids], cents: c.ids.reduce((t, id) => t + ct(id), 0), photo: photoV3(v(c.ids[0]), s), indispo: absent(c.ids, s) })) })).filter(f => f.choix.length),
      equipe: MENUS_EQUIPE.filter(m => v(m.id) && m.ids.every(v)).map(m => ({ id: m.id, cat: m.cat || '', fam: m.ids[0].split('-')[0], nom: m.cat ? v(m.ids[0]).nom : m.formule, court: m.cat ? '' : m.court, long: v(m.id).nom, cents: ct(m.id), plein: m.ids.reduce((t, id) => t + ct(id), 0), photo: photoV3(v(m.ids[0]), s), indispo: absent(m.ids, s) })) };
  }
  const ventes = new Set(); /* sales waiting for PayGreen's answer: the same one is never made twice */
  async function commandeCaisse(b, s, bt, moi) {
    const cle = texte(b.cle, 60, 'Clé'), deja = toutes().find(o => o.pos && o.cle === cle); if (deja) return [deja, true];
    if (!['place', 'emporter'].includes(b.service)) throw new Err(400, 'Choisissez sur place ou à emporter.'); const parQR = b.paiement === 'qr'; if (b.paiement !== '' && b.paiement !== 'mixte' && !parQR && !Object.hasOwn(MOYENS, b.paiement || '')) throw new Err(400, 'Choisissez le paiement.');
    const lignes = validerPanier({ ...b, boutique: bt }, s, true), pct = b.remise || 0, base = lignes.reduce((t, l) => t + (l.promo ? 0 : l.cents * l.q), 0), veut = b.points || 0; if (!Number.isInteger(veut) || veut < 0) throw new Err(400, 'Points incorrects.'); if (veut && (pct || !b.club)) throw new Err(400, 'Une seule remise par commande : les points, ou un pourcentage.');
    /* the member's card (owner, 31 Dec 2026): read again here, in the same step as the order is written, so a reward is spent once */ const clubDe = () => b.club ? C.POINTS.prendre(b.club, veut, base) : null, club = clubDe(); if (!Number.isInteger(pct) || pct < 0 || pct > 50) throw new Err(400, 'Remise : de 0 à 50 %.');
    /* « Remise » of the counter (owner's picture, 31 Dec 2026): a whole %, never on a Last Minute dish, written with the cashier's name */
    const rab = pct ? { pct, cents: Math.round(lignes.reduce((t, l) => t + (l.promo ? 0 : l.cents * l.q), 0) * pct / 100), caisse: true } : club?.points ? { pct: Math.round(club.cents / base * 1e4) / 100, cents: club.cents, caisse: true, points: club.points } : null, total = lignes.reduce((t, l) => t + l.cents * l.q, 0) - (rab?.cents || 0); if (b.total !== total) throw new Err(409, 'Un prix a changé. Vérifiez le total puis envoyez à nouveau.');
    const R = b.paiement && !parQR ? reglement(b.paiement, b, total) : null;
    const nom = texte(b.nom, 80, 'Nom ou table', false), tel = texte(b.tel, 25, 'Téléphone', false), email = texte(b.email, 120, 'E-mail', false).toLowerCase(), note = texte(b.note, 300, 'Note', false);
    if (email && !EMAIL.test(email)) throw new Err(400, 'E-mail invalide.'); if (tel && !/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.'); if (b.heure && !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.heure)) throw new Err(400, 'Heure invalide.');
    /* Boon OS spec 3 (owner, 20 Dec 2026): take-away needs a first name and a mobile; dine-in: optional */
    if (b.service === 'emporter' && (!nom || !tel)) throw new Err(400, 'À emporter : prénom et téléphone obligatoires.');
    /* the counter sells for today only (owner, 20 Dec 2026: « the pos should order only today »); pickup up to J+3 stays on the website */
    const jour = paris().date;
    const prendre = () => STOCK.prendre(bt, lignes, reglages(), b.essai === true, { date: jour, heure: b.heure || paris().heure, mode: 'retrait' }); const stk = parQR ? null : prendre();
    const ici = paris(), le = new Date().toISOString(), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o = { id: `MB-${ici.date.replace(/-/g, '').slice(2)}-${[...crypto.randomBytes(6)].map(x => A[x % 32]).join('')}`, pos: true, ...(club ? { compte: club.compte } : {}), par: moi.nom, cle, test: b.essai === true, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: le, statut: parQR ? 'attente' : b.paiement ? 'payee' : 'a_payer', ...(R ? { payeLe: le, ...R } : {}), methode: 'boutique', langue: b.langue === 'en' ? 'en' : 'fr', source: 'caisse', boutique: bt, date: jour, heure: b.heure || ici.heure, ...(b.heure ? {} : { asap: true }), mode: 'retrait', service: b.service,
      client: { nom: nom || 'Client au comptoir', email, tel }, note, lignes, frais: 0, ...(rab ? { remise: rab } : {}), total, suivi: { cuisine: 'recue' }, journal: [{ a: le, texte: `Prise en boutique par ${moi.nom}, ${b.service === 'place' ? 'sur place' : 'à emporter'}${rab ? rab.points ? `, ${rab.points} points utilisés (${euros(rab.cents)})` : `, remise ${pct} % (${euros(rab.cents)})` : ''}${R ? ', payée : ' + moyenTxt(R) : parQR ? ', paiement QR demandé' : ', à encaisser'}` }] };
    /* « Paiement QR »: PayGreen's page is opened first, so a problem shows before anything is saved. The sale waits, out of the kitchen's sight, until PayGreen confirms */
    if (parQR) { const r = QR.refus(o, s); if (r) throw new Err(409, r); if (ventes.has(cle)) throw new Err(409, 'Déjà en cours. Patientez une seconde.'); ventes.add(cle);
      try { let q; try { q = await QR.nouveau(o, s); } catch (e) { console.error(o.id, 'qr', e.detail || e.message); throw new Err(502, 'PayGreen n’a pas ouvert la page de paiement. Réessayez, ou choisissez un autre paiement.'); } clubDe(); /* the same points may have gone while PayGreen answered */ const pris = prendre(); o.qr = { ...q }; if (!o.test) STOCK.garderPris(o, pris); ecrireCmd(o); return [o, false]; } finally { ventes.delete(cle); } }
    if (!o.test) STOCK.garderPris(o, stk); ecrireCmd(o); return [o, false];
  }

  const RETROUVER = creerRetrouver({ Err, DATA, BOUTIQUES, toutes, lireCmd, ecrire, reglages, limite, lireJson, texte, peut, boutiqueDe, retour, IMP, paris, vue, papier, nomCourt, MOYENS: LIBELLES });
  let GROUPES_ = null;
  const occupe = new Set();
  async function route(req, u, s, ip, envoyer) {
    const p = u.pathname, m = req.method; let r; if (m !== 'GET') memeSite(req);
    if (m === 'POST' && p === '/api/cuisine/connexion') {
      const b = await lireJson(req), L = await comptes(s), nom = String(b.nom || '').trim().toLowerCase().slice(0, 30), x = L.find(y => y.nom === nom && y.actif !== false), h = await scrypt(String(b.motdepasse || '').slice(0, 200), x ? x.sel : 'x');
      if (!x || !egal(h, x.hash)) throw new Err(401, 'Nom d’utilisateur ou mot de passe incorrect.');
      if (!droit(x)) throw new Err(403, 'Ce compte n’a pas accès aux applis. Demandez à l’administrateur le rôle « Caissier ».');
      req.moi = x; return envoyer({ ok: true }, 200, { 'set-cookie': ouvrir(x) });
    }
    if (m === 'POST' && p === '/api/cuisine/deconnexion') return envoyer({ ok: true }, 200, { 'set-cookie': cookieDe('', 0) });
    /* public, read-only: the pickup screen polls it every few seconds */
    if (m === 'GET' && p === '/api/cuisine/retrait') { limite('retrait' + ip, 6000, 36e5); const b = u.searchParams.get('b'); if (!Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Choisissez une boutique.'); if (u.searchParams.get('ecran') === '1' && u.searchParams.get('essai') !== '1') C.SANTE?.battre('retrait:' + b); return envoyer(ecranRetrait(b, u.searchParams.get('essai') === '1')); }
    const moi = req.moi = qui(req, s), bq = boutiqueDe(moi), ici = paris();
    if (m === 'GET' && p === '/api/cuisine/commandes') {
      { const a = u.searchParams.get('app'), x = bq || u.searchParams.get('b'); if (['caisse', 'cuisine'].includes(a)) for (const k of Object.hasOwn(BOUTIQUES, x || '') ? [x] : Object.keys(BOUTIQUES)) C.SANTE?.battre(a + ':' + k); } /* a screen showing both shops counts for both */
      const voulu = u.searchParams.get('b'), b = bq || (Object.hasOwn(BOUTIQUES, voulu || '') ? voulu : ''), duComptoir = u.searchParams.get('app') === 'caisse', l = toutes().filter(o => (!b || o.boutique === b) && (visible(o) || duComptoir && QR.enAttente(o)));
      const fin = l.filter(o => ['annulee', 'retiree'].includes(o.statut) && (o.statut === 'retiree' || o.annulation) && paris(Date.parse(finLe(o))).date === ici.date).slice(0, 40);
      return envoyer({ paiementQR: QR.mode(s), ...(u.searchParams.get('app') === 'cuisine' ? (x => ({ groupes: x.groupes, ailleurs: bq ? [] : x.ailleurs }))(GROUPES_.cuisine(b)) : {}), moi: { nom: moi.nom, boutique: bq, ...(chef(moi) ? { chef: true } : {}) }, ...(u.searchParams.get('app') === 'cuisine' ? { postes: PO.etat(), /* new orders of each shop, so that a screen left on the wrong shop says so (owner, 31 Dec 2026: a Sophia order looked for on the Antibes screen) */ ...(bq ? {} : { attente: toutes().reduce((t, o) => { if (visible(o) && BOUTIQUES[o.boutique] && etapeDe(o) === 'recue') t[o.boutique] = (t[o.boutique] || 0) + 1; return t; }, {}) }) } : {}), enseigne: marque(), boutiques: Object.fromEntries(Object.entries(BOUTIQUES).map(([k, x]) => [k, x.nom])), aujourdhui: ici.date, heure: ici.heure, promos: b ? C.PROMO().signature(b) : '', stock: b ? JSON.stringify([STOCK.restes(s, b), s.v2?.boutiques?.[b]?.indispo || []]) : '', routine: C.ROUTINES?.ou(u.searchParams.get('app'), b) || null, imprimante: Object.fromEntries(Object.keys(BOUTIQUES).filter(k => !b || k === b).map(k => [k, IMP.etat(k, s)])), raisons: Object.fromEntries(Object.entries(RAISONS).map(([k, x]) => [k, x[0]])),
        commandes: [...l.filter(o => !['annulee', 'retiree'].includes(o.statut)), ...fin].map(o => u.searchParams.get('app') !== 'tickets' ? vuePour(o, moi) : { ...vue(o), photo: (l => { const x = l && produits(s).find(y => y.id === l.id); return x ? photoV3(x, s) : ''; })(o.lignes.filter(y => !y.alcool && y.cents > 0).sort((a, b) => b.cents - a.cents)[0]) /* printer app: the main dish's picture */ }) });
    }
    /* stock from the kitchen or the counter (owner, 20 Dec 2026): out of stock, back on sale, portions left (1 = last portion); same rules on the website */
    /* opening and closing checklists: signed with a name and the password of the signed-in account */
    /* history of the lists (any signed-in account of the app) and corrections (admin only, password asked again) — owner, 21 Dec 2026 */
    if (m === 'GET' && p === '/api/cuisine/routine/historique') { const bt = bq || u.searchParams.get('b'); if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
      return envoyer({ admin: moi.role === 'admin', liste: C.ROUTINES.historique(u.searchParams.get('app'), bt, u.searchParams.get('jours') || 31) }); }
    if (m === 'POST' && p === '/api/cuisine/routine/corriger') { const q = await lireJson(req), bt = bq || q.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
      if (moi.role !== 'admin') throw new Err(403, 'Seul un administrateur peut corriger une liste terminée.');
      limite('cucor' + moi.id, 40, 36e5); if (!egal(await scrypt(String(q.motdepasse || '').slice(0, 200), moi.sel), moi.hash)) throw new Err(400, 'Mot de passe incorrect.');
      return envoyer(C.ROUTINES.corriger(q, bt, moi)); }
    if (p === '/api/cuisine/routine') { const q = m === 'POST' ? await lireJson(req) : { app: u.searchParams.get('app'), moment: u.searchParams.get('moment'), boutique: u.searchParams.get('b') }, bt = bq || q.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
      const juste = async mdp => egal(await scrypt(String(mdp || '').slice(0, 200), moi.sel), moi.hash);
      if (m !== 'POST') return envoyer({ ...C.ROUTINES.liste(q.app, bt, q.moment), moi: moi.nom, facile: await juste(moi.nom) }); /* test account whose password is its own name: the signature is filled in */
      limite('curou' + moi.id, 40, 36e5); if (!await juste(q.motdepasse)) throw new Err(400, 'Mot de passe incorrect.'); return envoyer(C.ROUTINES.enregistrer(q, bt, moi)); }
    if (m === 'POST' && p === '/api/cuisine/postes') { if (!chef(moi)) throw new Err(403, 'Seul un responsable change les postes.'); return envoyer(PO.regler(await lireJson(req))); }
    if (m === 'POST' && p === '/api/cuisine/stock') { limite('custk' + moi.id, 600, 36e5); const b = await lireJson(req), bt = bq || (Object.hasOwn(BOUTIQUES, b.boutique || '') ? b.boutique : null); if (!bt) throw new Err(400, 'Choisissez une boutique.');
      const r = STOCK.regleStock(bt, b.id, b.etat, s); return envoyer({ boutique: bt, ...r }); }
    /* « Last Minute Promotion »: every account of the apps prepares and confirms the portions; a manager (right « Commandes ») publishes */
    /* admin page of the kiosk (Shift+A; owner, 31 Dec 2026: « theme selection, selfies photos, instagram account »). Photos: those customers have chosen to show at pickup, of this account's shop. The Instagram account: administrators only, and every change asks for the password again, as this session may be 90 days old */
    if (p === '/api/cuisine/borne') { const chef = moi.role === 'admin';
      if (m === 'POST') { limite('cuborne' + moi.id, 40, 36e5); if (!chef) throw new Err(403, 'Réservé à l’administrateur.'); const b = await lireJson(req, 6000); if (!egal(await scrypt(String(b.motdepasse || '').slice(0, 200), moi.sel), moi.hash)) throw new Err(400, 'Mot de passe incorrect.'); if (!['relier', 'essai', 'regler', 'delier'].includes(b.action)) throw new Err(400, 'Action inconnue.'); return envoyer({ instagram: await C.INSTA().faire(b) }); }
      const i = C.INSTA().vue(), bt = bq || u.searchParams.get('b'); if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.');
      return envoyer({ admin: chef, nom: moi.nom, photos: toutes().filter(o => o.boutique === bt && C.VISAGES.url(o)).map(o => ({ id: o.id, num: o.num || '', url: C.VISAGES.url(o) })), instagram: chef ? i : { nom: i.nom, relie: i.relie, actif: i.actif, publies: i.publies.map(x => ({ le: x.le })), total: i.total } }); }
    if (p === '/api/cuisine/promos') { const q = { nom: moi.nom, boutique: bq, publie: moi.role === 'admin' || peut(moi, 'commandes') }; if (m === 'POST') { limite('cupro' + moi.id, 300, 36e5); return envoyer(C.PROMO().agir(await lireJson(req), q)); } return envoyer(C.PROMO().etat(bq || u.searchParams.get('b'), u.searchParams.get('date'), q)); }
    if (m === 'GET' && p === '/api/cuisine/groupes') { await GROUPES_.tournee(); return envoyer({ groupes: GROUPES_.liste({ date: u.searchParams.get('date') || '', tout: u.searchParams.get('tout') === '1' }, bq || (Object.hasOwn(BOUTIQUES, u.searchParams.get('b') || '') ? u.searchParams.get('b') : '')), livreurs: LIVREURS }); }
    if (m === 'POST' && p === '/api/cuisine/groupes/regrouper') { limite('cugr' + moi.id, 120, 36e5); return envoyer(await GROUPES_.regrouper(await lireJson(req), moi, bq)); }
    if (m === 'POST' && (r = p.match(/^\/api\/cuisine\/groupes\/([a-z0-9]{12})$/))) return envoyer(await GROUPES_.agir(r[1], await lireJson(req), moi, bq));
    if (m === 'GET' && p === '/api/cuisine/carte') { const l = enVente(s).filter(x => x.id !== AJOUT.id), ici = paris();
      return envoyer({ faisable: C.FAISABLE?.(s) || {}, site: SITE_V3, barre: Object.fromEntries(Object.keys(BOUTIQUES).map(k => [k, barreDe(s, k)])), restes: Object.fromEntries(Object.keys(BOUTIQUES).map(k => [k, STOCK.restes(s, k)])), menus: menusCaisse(s), prix: Object.fromEntries(Object.keys(s.tarifs || {}).filter(k => Object.hasOwn(BOUTIQUES, k)).map(k => [k, Object.fromEntries(['place', 'retrait'].map(md => [md, Object.fromEntries(produits(s, k, md).filter(x => !x.masque && x.prix > 0).map(x => [x.id, Math.round(x.prix * 100)]))]))])), groupes: [...(o => o.length ? [{ k: 'lm', nom: 'Last Minute', plats: o.map(x => { const y = l.find(z => z.id === x.plat); return { id: x.id, nom: `${x.nom} −${String(x.bps / 100).replace('.', ',')} %`, desc: `${x.boutiqueNom}, ${x.reste} portion${x.reste > 1 ? 's' : ''}, au lieu de ${euros(x.ref)}`, indispo: [...Object.keys(BOUTIQUES).filter(k => k !== x.boutique), ...(x.reste && x.retrait ? [] : [x.boutique])], format: '', cents: x.cents, photo: y ? photoV3(y, s) : '' }; }) }] : [])(C.PROMO().offres(u.searchParams.get('b') || '')), ...GROUPES.flatMap(g => g[0] === 'entrees' ? [g, ...(s.rubriques || []).map(r => [r.id, r.nom])] : [g]).sort((a, b) => { const O = C.ORDRE_RUB?.(s) || []; return O.indexOf(a[0]) - O.indexOf(b[0]); }).map(([k, n]) => [k, s.rubriquesNoms?.[k] || n]).map(([k, nom]) => ({ k, nom, plats: l.filter(x => x.rayon === 'trattoria' && x.sous === k).map(x => ({ id: x.id, nom: x.nom, desc: x.desc || '', indispo: absent([x.id], s), format: x.format || '', cents: Math.round(x.prix * 100), photo: photoV3(x, s) })) })).filter(g => g.plats.length)] }); }
    if (m === 'POST' && p === '/api/cuisine/caisse') { const b = await lireJson(req), bt = bq || b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.'); const [o, deja] = await commandeCaisse(b, s, bt, moi); req.cible = o.id; if (deja) req.moi = null; return envoyer({ ...vue(o), deja }, deja ? 200 : 201); }
    if (p.startsWith('/api/cuisine/tickets/')) return RETROUVER.route(req, u, moi, envoyer);
    /* tickets sent to the printer, and those that never came out (owner, 30 Dec 2026: « be able to reprint if something goes wrong ») */
    if (p === '/api/cuisine/impressions') { if (m !== 'POST') { const v = u.searchParams.get('b'); return envoyer({ liste: IMP.liste(bq || (Object.hasOwn(BOUTIQUES, v || '') ? v : '')) }); }
      limite('cuimr' + moi.id, 300, 36e5); const b = await lireJson(req), j = IMP.trouver(String(b.id || '')); if (!j || bq && j.boutique !== bq) throw new Err(404, 'Ticket introuvable.');
      if (b.action !== 'abandonner') throw new Err(400, 'Action inconnue.'); IMP.abandonner(j.id); const o = lireCmd(j.commande); noterImpression(o, `Impression abandonnée (${moi.nom})`); return envoyer({ liste: IMP.liste(bq || j.boutique) }); }
    /* printer set from the tablet itself (Android apps): the key goes to that tablet only */
    if (p === '/api/cuisine/imprimante') { const b = m === 'POST' ? await lireJson(req) : {}, bt = bq || (m === 'POST' ? b.boutique : u.searchParams.get('b')); if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.'); if (m !== 'POST') return envoyer(IMP.vueTablette(bt, s));
      limite('cuimp' + moi.id, 60, 36e5); const { s: n, cle, id, fichier } = IMP.tablette(b, bt, moi); return envoyer({ ...IMP.vueTablette(bt, n), ...(cle ? { cle, id } : {}), ...(fichier ? { fichier } : {}) }); }
    if (m === 'POST' && p === '/api/cuisine/essai') { limite('cuess' + moi.id, 20, 36e5); const b = await lireJson(req), bt = bq || (Object.hasOwn(BOUTIQUES, b.boutique || '') ? b.boutique : 'antibes'), o = commandeEssai(b, bt); ecrireCmd(o); return envoyer(vue(o), 201); }
    if (m === 'POST' && p === '/api/cuisine/carte-club') { limite('cuclub' + moi.id, 400, 36e5); return envoyer(C.POINTS.pourCaisse(await lireJson(req))); }
    /* the QR code of the customer's receipt, read by the counter (owner, 30 Dec 2026): the order number AND its secret key, so a made-up ticket opens nothing; both wrong cases say the same thing */
    if (m === 'POST' && p === '/api/cuisine/scan') { limite('cuscan' + moi.id, 1200, 36e5); const b = await lireJson(req); let o = null; try { o = lireCmd(String(b.id || '')); } catch { /* told below */ }
      if (!o?.jeton || typeof b.k !== 'string' || !egal(b.k, o.jeton)) throw new Err(404, 'Ticket inconnu. Demandez son numéro au client.'); if (bq && o.boutique !== bq) throw new Err(409, `Cette commande se retire à ${BOUTIQUES[o.boutique].nom}.`); return envoyer(vue(o)); }
    /* the bill on the screen asks this every 3 seconds while its QR code is shown */
    if (m === 'GET' && (r = p.match(/^\/api\/cuisine\/commandes\/([^/]+)\/qr$/))) { let o = lireCmd(r[1]); if (bq && o.boutique !== bq) throw new Err(404, 'Commande introuvable'); try { o = await QR.verifier(o.id); } catch (e) { console.error(o.id, 'qr', e.detail || e.message); } return envoyer(vue(o)); }
    if (m === 'POST' && (r = p.match(/^\/api\/cuisine\/commandes\/([^/]+)$/))) {
      const b = await lireJson(req), id = r[1]; if (occupe.has(id)) throw new Err(409, 'Déjà en cours. Patientez une seconde.');
      occupe.add(id); try { if (bq && lireCmd(id).boutique !== bq) throw new Err(404, 'Commande introuvable'); /* another payment, or a cancellation: the QR payment page is closed first */ if (['encaisser', 'annuler'].includes(b.action) || b.encaisse === true) await QR.fermer(id); const o = lireCmd(id); if (b.action === 'message') limite('cumsg' + moi.id, 60, 36e5); const n = b.action === 'visage' ? C.VISAGES.retirer(o, moi.nom) : await agir(o, b, s, moi); return envoyer({ ...vuePour(n, moi), ...(b.action === 'imprimer' ? { impression: b.fait } : {}) }); } finally { occupe.delete(id); }
    }
    throw new Err(404, 'Introuvable');
  }
  /* admin only: addresses of the apps, where the shop copies go, printers */
  async function routeAdmin(req, s, envoyer) {
    let fichier;
    if (req.method === 'POST') { const b = await lireJson(req), mails = {};
      if (b.action) ({ s, fichier } = await IMP.admin(b, s)); else { for (const k of Object.keys(BOUTIQUES)) { if (b[k] === undefined && !OFFICIELLES.includes(k)) { if (s.cuisine?.mails?.[k]) mails[k] = s.cuisine.mails[k]; continue; } const e = texte(b[k], 120, 'E-mail ' + BOUTIQUES[k].nom).toLowerCase(); if (!EMAIL.test(e)) throw new Err(400, `E-mail ${BOUTIQUES[k].nom} invalide.`); mails[k] = e; } s = sauver(x => { x.cuisine = { ...(x.cuisine || {}), mails }; }); } }
    return envoyer({ ...(fichier ? { fichier } : {}), imprimantes: IMP.vueAdmin(s), cuisine: adresseCuisine(BASE), caisse: adresseCaisse(BASE), mails: Object.fromEntries(Object.keys(BOUTIQUES).map(k => [k, mailBoutique(s, k)])) });
  }
  /** « Imprimer mon ticket » on the kiosk (owner, 30 Dec 2026): the caller has checked the secret key of the order. Orders of the kiosk only, for three hours, three times at most: nobody empties the paper roll */
  const imprimerBorne = id => { if (occupe.has(id)) throw new Err(409, 'Déjà en cours. Patientez une seconde.'); const o = lireCmd(id);
    if (o.source !== 'kiosque' || !o.num || o.statut === 'annulee' || Date.now() - Date.parse(o.creeLe) > 3 * 36e5) throw new Err(400, 'Ce ticket ne s’imprime plus ici. Demandez à la caisse.');
    if ((o.journal || []).filter(x => /^Impression : ticket client.* depuis la borne$/.test(x.texte)).length >= 3) throw new Err(429, 'Ce ticket a déjà été imprimé. Demandez à la caisse.');
    const s = reglages(); let r; try { r = IMP.imprimer(papier(o), 'client', s, true); } catch (e) { if (e instanceof Err) throw new Err(400, 'L’imprimante n’est pas prête. Demandez à la caisse.'); throw e; }
    noterImpression(o, `Impression : ticket client${r === 'duplicata' ? ', DUPLICATA' : ''} depuis la borne`); return r; };
  return { qr: QR, qui, route, routeAdmin, imprimerBorne, apresCmd, brancherGroupes: g => { GROUPES_ = g; } };
}
