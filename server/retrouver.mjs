/* Counter app: « Retrouver un ticket » (owner, 30 Dec 2026, two specs): find an old order by phone AND date, see what was paid, print a copy of its documents.
   Read only for the sale: nothing here takes a payment, changes an order, its stock, its number or its handover, or sends anything to the kitchen screen.
   Each copy is one request with its own key (DATA/copies.json): the same key gives the same copy back; one copy at a time per document, from any counter.
   A copy handed to the printer without an answer is « incertain »: never sent again by itself, a manager looks and settles it. */
import fs from 'node:fs'; import path from 'node:path';

/** One form for a phone number, for searching and for the numbers already saved: +33612345678. France by default. '' when it is not a full number. */
export function normTel(t) {
  let x = String(t ?? '').trim(); if (!/^\+?[\d\s.()\-\/\u00a0\u202f]+$/.test(x)) return ''; x = x.replace(/\(0\)/, '').replace(/[^\d+]/g, ''); if (x.startsWith('00')) x = '+' + x.slice(2);
  if (/^0[1-9]\d{8}$/.test(x)) x = '+33' + x.slice(1); if (x.startsWith('+330')) x = '+33' + x.slice(4);
  if (x.startsWith('+33')) return /^\+33[1-9]\d{8}$/.test(x) ? x : ''; return /^\+[1-9]\d{7,14}$/.test(x) ? x : '';
}
export const masquer = t => { const x = normTel(t); return x ? (x.startsWith('+33') ? '0' + x[3] : x.slice(0, 3)) + ' •• •• •• ' + x.slice(-2) : t ? '••••' : ''; };
export const STATUTS_T = { PAYE: 'Payé', A_REGLER: 'À régler', PARTIEL: 'Partiellement payé', EN_ATTENTE: 'En attente', REMBOURSE: 'Remboursé', ANNULE: 'Annulé', A_VERIFIER: 'À vérifier' };
/** What was really received, what is still due (null = not known), and the state. A refund is not a new debt. */
export function compte(o) {
  const du = o.remboursement && !o.remboursement.fait ? o.remboursement.cents : 0, acompte = o.acompte?.statut === 'paye' ? o.acompte.cents : 0;
  const part = o.rembourseLe ? 0 : (o.remboursements || []).reduce((t, r) => t + r.cents, 0);
  if (o.rembourseLe) return { statut: 'REMBOURSE', regle: 0, solde: 0 }; if (o.payeLe) return { statut: o.statut === 'annulee' ? 'ANNULE' : 'PAYE', regle: o.total + du - part, solde: 0, ...(o.statut === 'annulee' || du ? { aRembourser: o.statut === 'annulee' ? o.total - part : du } : {}) };
  if (o.statut === 'annulee') return { statut: 'ANNULE', regle: acompte, solde: 0 };
  if (!['boutique', 'facture', 'coursier'].includes(o.methode)) return o.paiement?.ref ? { statut: 'A_VERIFIER', regle: null, solde: null } : { statut: 'EN_ATTENTE', regle: 0, solde: o.total };
  return acompte ? { statut: 'PARTIEL', regle: acompte, solde: Math.max(0, o.total - acompte) } : { statut: 'A_REGLER', regle: 0, solde: o.total };
}
export const MOTIFS = { lost_ticket: 'Ticket perdu', no_paper: 'Papier épuisé', unreadable: 'Impression illisible', other: 'Autre' };
const PAGE = 20, GARDES = 5000, ENCOURS = ['attente', 'envoye', 'incertain'], simple = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function creerRetrouver(C) {
  const { Err, DATA, BOUTIQUES, toutes, lireCmd, ecrire, reglages, limite, lireJson, texte, peut, boutiqueDe, retour, IMP, paris, vue, papier, nomCourt, MOYENS } = C;
  const F = path.join(DATA, 'copies.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { copies: [] }; throw new Err(503, 'Service indisponible : le journal des copies ne se lit pas.'); } };
  const chefDe = moi => moi.role === 'admin' || peut(moi, 'commandes'); /* manager: « Commandes » tab; the « Caissier » role has not */
  const local = t => { const p = paris(Date.parse(t)); return { date: p.date, heure: p.heure }; };
  const reglements = o => !o.payeLe ? (o.acompte?.statut === 'paye' ? [{ moyen: 'Acompte par carte', cents: o.acompte.cents }] : []) : o.paiements ? o.paiements.map(p => ({ moyen: MOYENS[p.moyen] || p.moyen, cents: p.cents })) : [{ moyen: o.encaisse ? MOYENS[o.encaisse] || o.encaisse : o.methode === 'boutique' ? 'En boutique' : o.methode === 'facture' ? 'Sur facture' : 'Carte en ligne', cents: o.total + (o.remboursement && !o.remboursement.fait ? o.remboursement.cents : 0) }];
  const remboursements = o => [...(o.remboursements?.length ? o.remboursements.map(r => ({ cents: r.cents, le: r.le })) : o.rembourseLe ? [{ cents: o.total, le: o.rembourseLe }] : []), ...(o.remboursement?.fait ? [{ cents: o.remboursement.cents, le: o.remboursement.le }] : []), ...(o.acompte?.statut === 'rembourse' ? [{ cents: o.acompte.cents, acompte: true }] : [])];
  const resume = o => { const v = vue(o), l = local(o.creeLe), c = compte(o); return { id: o.id, num: o.num || '', test: !!o.test, nom: nomCourt(o) || '', tel: masquer(o.client?.tel), date: l.date, heure: l.heure, retrait: { date: o.date, heure: o.heure || '' }, total: o.total, ...c, libelle: c.statut === 'A_REGLER' && o.methode === 'facture' ? 'Sur facture' : STATUTS_T[c.statut], etape: v.etape, livraison: v.livraison, groupe: o.groupe?.code || '' }; };

  /* only documents that exist: the official receipt and invoices are issued elsewhere */
  function documents(o) {
    const c = compte(o), incertain = c.statut === 'A_VERIFIER';
    return [{ id: 'commande', nom: 'Ticket client', detail: 'Bon de commande, copie marquée DUPLICATA', dispo: !!o.num && !incertain, raison: !o.num ? 'Cette commande n’a pas reçu de numéro.' : incertain ? 'Paiement à vérifier avant toute copie.' : '' },
      { id: 'facture', nom: 'Facture', detail: '', dispo: false, raison: 'Aucune facture n’a été émise ici pour cette commande.' },
      { id: 'caisse', nom: 'Ticket de caisse', detail: '', dispo: false, raison: 'Il sort de votre caisse enregistreuse, pas de cette appli.' },
      { id: 'cuisine', nom: 'Bon cuisine', detail: 'Copie marquée NE PAS RELANCER', dispo: !!o.num, raison: o.num ? '' : 'Cette commande n’a pas reçu de numéro.' }];
  }

  /* the result known by the printer queue is written in the journal as soon as it is final */
  function ajour() { const d = lire(); let change = false; for (const x of d.copies) if (ENCOURS.includes(x.resultat)) { const e = IMP.etatCopie(x.job); if (e && e.etat !== x.resultat) { x.resultat = e.etat; x.erreur = e.erreur || ''; if (!ENCOURS.includes(e.etat)) x.fin = new Date().toISOString(); change = true; } } if (change) ecrire(F, d); return d; }
  const vueCopie = (x, chef) => ({ cle: x.cle, commande: x.commande, document: x.document, le: x.le, motif: MOTIFS[x.motif] + (x.precision ? ' : ' + x.precision : ''), resultat: x.resultat, erreur: x.erreur || '', imprimante: x.imprimante, resoudre: chef && ENCOURS.includes(x.resultat), ...(chef ? { employe: x.employe, resoluPar: x.resoluPar || '' } : {}) });

  function chercher(b, bq) {
    const bt = b.boutique; if (!Object.hasOwn(BOUTIQUES, bt || '')) throw new Err(400, 'Choisissez une boutique.'); if (bq && bq !== bt) throw new Err(403, 'Votre compte ne donne pas accès à cette boutique.');
    const ref = String(b.numero || '').trim().toUpperCase(), nom = simple(b.nom).slice(0, 60), st = b.statut || ''; if (st && !Object.hasOwn(STATUTS_T, st)) throw new Err(400, 'Statut inconnu.');
    const longue = /^(MB-[A-Z0-9-]{6,24}|[A-Z]{2,4}-\d{8}-E?\d{3,6})$/.test(ref); let tel = '';
    if (ref) { if (!longue && !/^[A-Z]\d{3,6}$/.test(ref)) throw new Err(400, 'Numéro ou référence incomplet. Exemple : S003.'); } else { if (!String(b.tel || '').trim()) throw new Err(400, 'Le téléphone est obligatoire.'); tel = normTel(b.tel); if (!tel) throw new Err(400, 'Tapez le numéro de téléphone complet.'); }
    const j = String(b.date || ''); if (!longue) { if (!/^\d{4}-\d\d-\d\d$/.test(j) || Number.isNaN(Date.parse(j + 'T12:00:00Z')) || new Date(j + 'T12:00:00Z').toISOString().slice(0, 10) !== j) throw new Err(400, 'La date de commande est obligatoire.'); if (j > paris().date) throw new Err(400, 'Cette date n’est pas encore passée.'); }
    /* local day of the order in Paris, whatever the clock change; the phone is the participant's own, never the group contact's */
    const l = toutes().filter(o => o.boutique === bt && (longue ? o.id === ref || o.codes?.interne === ref : ref ? o.num === ref && (local(o.creeLe).date === j || o.date === j) : normTel(o.client?.tel) === tel && local(o.creeLe).date === j) && (!nom || simple(o.client?.nom).includes(nom)) && (!st || compte(o).statut === st));
    const de = Math.max(0, Math.min(10000, Number.isInteger(b.de) ? b.de : 0)); return { total: l.length, de, page: PAGE, liste: l.slice(de, de + PAGE).map(resume) };
  }
  const ouvrir = (id, bq) => { let o; try { o = lireCmd(id); } catch { throw new Err(404, 'Commande introuvable'); } if (bq && o.boutique !== bq) throw new Err(404, 'Commande introuvable'); return o; };
  function detail(o, moi) { const v = vue(o), chef = chefDe(moi), s = reglages(), i = IMP.etat(o.boutique, s);
    return { ...resume(o), code: v.code || '', interne: v.interne || '', boutique: o.boutique, boutiqueNom: BOUTIQUES[o.boutique].nom, origine: v.origine, service: o.service || '', lignes: v.lignes.map(l => ({ q: l.q, nom: l.nom, format: l.format, cents: l.cents })), frais: o.frais || 0, remises: [...(o.remise ? [{ nom: o.remise.points ? 'Points Club' : o.remise.caisse ? 'Remise' : 'Bonus membre', cents: o.remise.cents }] : []), ...(o.remiseGroupe ? [{ nom: 'Remise de groupe', cents: o.remiseGroupe.cents }] : [])],
      ...(v.remboursable && ['retiree', 'annulee'].includes(o.statut) || v.remboursable > 1 ? { remboursable: v.remboursable, clos: ['retiree', 'annulee'].includes(o.statut), ...(chef ? {} : { valider: true }) } : {}), reglements: reglements(o), remboursements: remboursements(o), paiement: v.paiement.texte, documents: documents(o), imprimante: { id: o.boutique, nom: 'Imprimante ' + BOUTIQUES[o.boutique].nom, prete: i.actif && i.enLigne && !i.erreur, actif: i.actif, probleme: !i.actif ? 'Aucune imprimante réglée pour cette boutique.' : i.erreur || (i.enLigne ? '' : 'L’imprimante ne répond pas en ce moment.') },
      copies: ajour().copies.filter(x => x.commande === o.id).reverse().map(x => vueCopie(x, chef)), historique: (o.journal || []).filter(x => chef || /^(Encaiss|Prise en boutique|Cuisine :|Impression|Pay|Annul|Rembours|Marquée rembours)/i.test(x.texte)).map(x => ({ le: x.a, texte: x.texte })), complet: chef }; }

  function reimprimer(o, doc, b, cle, moi) {
    if (!/^[\w-]{16,80}$/.test(cle)) throw new Err(400, 'Demande sans clé : rouvrez le ticket.'); const D = documents(o).find(x => x.id === doc); if (!D) throw new Err(404, 'Document introuvable.'); if (!D.dispo) throw new Err(409, D.raison);
    if (!Object.hasOwn(MOTIFS, b.reason || '')) throw new Err(400, 'Choisissez le motif.'); if (b.printer_id !== o.boutique) throw new Err(400, 'Imprimante non autorisée pour cette commande.'); const precision = b.reason === 'other' ? texte(b.precision, 80, 'Précisez le motif') : '';
    /* from here to the end nothing waits: two counters cannot pass together */
    const d = ajour(), meme = d.copies.find(x => x.cle === cle); if (meme) { if (meme.commande !== o.id || meme.document !== doc) throw new Err(409, 'Cette demande a déjà servi pour un autre document.'); return [meme, true]; }
    const autre = d.copies.findLast(x => x.commande === o.id && x.document === doc && ENCOURS.includes(x.resultat)); if (autre) throw new Err(409, autre.resultat === 'incertain' ? 'La dernière copie est à vérifier : regardez l’imprimante, puis demandez à un responsable de la régler.' : 'Une copie de ce document est déjà en cours.');
    const c = compte(o), job = IMP.copier({ ...papier(o), creee: local(o.creeLe), regle: c.regle, solde: c.solde, annulee: o.statut === 'annulee', statutTexte: resume(o).libelle, reglements: reglements(o), remboursements: remboursements(o) }, doc, reglages());
    const x = { cle, commande: o.id, reference: o.codes?.interne || o.id, boutique: o.boutique, document: doc, employe: moi.nom, le: new Date().toISOString(), motif: b.reason, ...(precision ? { precision } : {}), imprimante: 'Imprimante ' + BOUTIQUES[o.boutique].nom, job, essai: d.copies.filter(y => y.commande === o.id && y.document === doc).length + 1, resultat: 'attente' };
    d.copies.push(x); d.copies = d.copies.slice(-GARDES); ecrire(F, d); return [x, false];
  }

  /** /api/cuisine/tickets/… ; the session was checked by the caller, the shop is checked here at each request */
  async function route(req, u, moi, envoyer) {
    const p = u.pathname.slice('/api/cuisine/tickets/'.length), m = req.method, bq = boutiqueDe(moi), chef = chefDe(moi); let r;
    if (m === 'POST' && p === 'search') { limite('curet' + moi.id, 60, 6e5); return envoyer(chercher(await lireJson(req), bq)); }
    if (r = p.match(/^reprints\/([\w-]{16,80})(\/resolve)?$/)) { const x = ajour().copies.find(y => y.cle === r[1]); if (!x || bq && x.boutique !== bq) throw new Err(404, 'Copie introuvable.');
      if (m === 'GET' && !r[2]) return envoyer(vueCopie(x, chef));
      if (m === 'POST' && r[2]) { if (!chef) throw new Err(403, 'Demandez à un responsable de régler cette impression.'); const b = await lireJson(req); if (typeof b.sorti !== 'boolean') throw new Err(400, 'Le papier est-il sorti ?'); const d = ajour(), y = d.copies.find(z => z.cle === r[1]); if (!ENCOURS.includes(y.resultat)) throw new Err(409, 'Cette impression est déjà réglée.');
        IMP.reglerCopie(y.job, b.sorti); y.resultat = b.sorti ? 'ok' : 'abandonne'; y.resoluPar = moi.nom; y.fin = new Date().toISOString(); ecrire(F, d); return envoyer(vueCopie(y, chef)); } }
    if (r = p.match(/^(MB-[A-Z0-9-]{4,24})(?:\/(qr|payments|documents|reprints))?$/)) { if (m !== 'GET') throw new Err(405, 'Lecture seule.'); limite('curev' + moi.id, 600, 36e5); const o = ouvrir(r[1], bq);
      if (r[2] === 'qr') return envoyer({ lien: retour(o), num: o.num || '', fini: ['retiree', 'annulee'].includes(o.statut) }); const d = detail(o, moi);
      return envoyer(r[2] === 'payments' ? { id: d.id, total: d.total, regle: d.regle, solde: d.solde, statut: d.statut, reglements: d.reglements, remboursements: d.remboursements } : r[2] === 'documents' ? { documents: d.documents } : r[2] === 'reprints' ? { copies: d.copies } : d); }
    if (m === 'POST' && (r = p.match(/^(MB-[A-Z0-9-]{4,24})\/documents\/([a-z]{3,12})\/reprints$/))) { limite('curei' + moi.id, 120, 36e5); const b = await lireJson(req), o = ouvrir(r[1], bq), [x, deja] = reimprimer(o, r[2], b, String(req.headers['idempotency-key'] || b.cle || ''), moi); return envoyer({ ...vueCopie(x, chef), deja }, deja ? 200 : 201); }
    throw new Err(404, 'Introuvable');
  }
  return { route };
}
