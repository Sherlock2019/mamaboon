/* Business customers (owner's spec, 31 Dec 2026: « Corporate accounts, recurring orders and invoicing »).
   A regular order = a company of the « on invoice » list, a shop, weekdays, an hour, dishes with their agreed price. The order itself is made
   `limiteH` hours before the meal, once: the date is written with the order, and the orders on disk are read again before making one, so running
   the round twice, or after a crash, never makes a second one. Until then the date can be cancelled; afterwards only the kitchen cancels the order.
   Invoice = all the delivered « on invoice » orders of a company in a month that are on no invoice yet, one dated line each. The draft is only a
   calculation: it can be asked again and again. Issuing it gives the next number, freezes it and marks the orders. An issued invoice never changes:
   a mistake is taken back by a credit note, with its own number, and the orders become billable again. The payment is confirmed once. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const JOUR = 864e5, HORIZON = 14, VIDE = () => ({ contrats: [], factures: [] }), VENDEUR = { raison: 'Raison sociale', adresse: 'Adresse', siret: 'SIRET', tva: 'N° de TVA', iban: 'IBAN' };
const H = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), fr = d => String(d).split('-').reverse().join('/'), eu = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export function creerEntreprises({ Err, DATA, ecrire, BOUTIQUES, comptes, reglages, sauver, toutes, lireCmd, ecrireCmd, journal, commander, ouvert, heures, produits, texte, maintenant = () => Date.now() }) {
  const F = path.join(DATA, 'entreprises.json'), lire = () => { try { return { ...VIDE(), ...JSON.parse(fs.readFileSync(F, 'utf8')) }; } catch (e) { if (e.code === 'ENOENT') return VIDE(); throw e; } };
  const ici = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
  /** the instant of a Paris date and hour, summer or winter */
  const instant = (d, h) => { const t = Date.parse(`${d}T${h}:00Z`); for (const dec of [1, 2]) { const x = t - dec * 36e5, i = ici(x); if (i.date === d && i.heure === h) return x; } return t - 36e5; };
  const plus = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * JOUR).toISOString().slice(0, 10), sem = d => new Date(d + 'T12:00:00Z').getUTCDay(), vraiJour = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && !Number.isNaN(Date.parse(d + 'T12:00:00Z')) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d;
  const compte = code => comptes().find(e => e.code === code), limite = (c, d) => instant(d, c.heure) - c.limiteH * 36e5;
  /** the meals of a regular order between two dates */
  function dates(c, de, a) { const l = []; for (let d = de > c.debut ? de : c.debut, n = 0; d <= a && n < 400; d = plus(d, 1), n++) if ((!c.fin || d <= c.fin) && c.jours.includes(sem(d))) l.push(d); return l; }
  const dejaFaite = (c, d) => toutes().find(o => o.recurrent?.contrat === c.id && o.recurrent.date === d);

  /** One round, asked as often as wanted. */
  function tournee() {
    const t = maintenant(), auj = ici(t).date, faits = []; for (const c0 of lire().contrats) { if (!c0.actif) continue;
      for (const d of dates(c0, auj, plus(auj, HORIZON))) { if (c0.annulees.includes(d) || c0.faites[d] || t < limite(c0, d) || t >= instant(d, c0.heure)) continue;
        const noter = f => { const x = lire(), c = x.contrats.find(y => y.id === c0.id); if (!c) return; f(c); ecrire(F, x); }; let o = dejaFaite(c0, d);
        try {
          if (!o) { if (!ouvert(c0.boutique, d)) throw new Err(409, 'La boutique est fermée ce jour-là.'); const e = compte(c0.code); if (!e) throw new Err(409, 'Cette entreprise n’est plus dans la liste « sur facture ».');
            o = commander({ boutique: c0.boutique, items: Object.fromEntries(c0.lignes.map(l => [l.id, l.q])), prix: Object.fromEntries(c0.lignes.filter(l => l.prix !== null).map(l => [l.id, l.prix])), date: d, heure: c0.heure, methode: 'facture', client: { nom: c0.contact.nom, email: c0.contact.email, tel: c0.contact.tel, societe: e.nom, ...(c0.adresse ? { adresse: c0.adresse } : {}) }, frais: c0.adresse ? c0.frais : 0, note: c0.note, source: 'entreprise', plus: { compteEntreprise: c0.code, recurrent: { contrat: c0.id, date: d } }, mot: `Commande régulière de ${e.nom}, sur facture` }); }
          noter(c => { c.faites[d] = o.id; if (c.erreurs) delete c.erreurs[d]; }); faits.push(o.id);
        } catch (e) { if (!(e instanceof Err)) console.error('entreprises', c0.id, d, e.message); if (c0.erreurs?.[d] !== e.message) noter(c => { (c.erreurs ||= {})[d] = e.message; }); }
      } }
    return faits;
  }

  /* ── invoices ── */
  const vendeur = (s = reglages()) => ({ raison: '', adresse: '', siret: '', tva: '', iban: '', delai: 30, ...(s.facturation || {}) }), manque = v => Object.entries(VENDEUR).filter(([k]) => !v[k]).map(([, n]) => n);
  const deCompte = (o, e) => o.compteEntreprise ? o.compteEntreprise === e.code : o.client?.societe === e.nom;
  const nb = o => o.lignes.map(l => `${l.q} × ${l.nom}`).join(', ');
  function brouillon(code, mois) {
    const e = compte(code); if (!e) throw new Err(400, 'Entreprise inconnue.'); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mois || '')) throw new Err(400, 'Mois incorrect.');
    const L = toutes().filter(o => !o.test && o.methode === 'facture' && !o.payeLe && o.statut !== 'annulee' && !o.factureNum && String(o.date || '').startsWith(mois) && deCompte(o, e)).sort((x, y) => (x.date + x.heure).localeCompare(y.date + y.heure)), pretes = L.filter(o => o.statut === 'retiree');
    const taux = {}; for (const o of pretes) for (const v of o.tva || []) { const z = taux[v.taux] ||= { taux: v.taux, ht: 0, tva: 0, ttc: 0 }; z.ht += v.ht; z.tva += v.tva; z.ttc += v.ttc; }
    return { code, entreprise: e.nom, mois, lignes: pretes.map(o => ({ id: o.id, num: o.num || '', date: o.date, boutique: BOUTIQUES[o.boutique]?.nom || o.boutique, detail: nb(o), total: o.total })), tva: Object.values(taux).sort((x, y) => x.taux - y.taux), total: pretes.reduce((t, o) => t + o.total, 0), attente: L.filter(o => o.statut !== 'retiree').map(o => ({ id: o.id, date: o.date, total: o.total })) };
  }
  /** one sequence for invoices and credit notes, without a gap */
  const numero = (d, an) => { const n = d.factures.filter(f => f.num.startsWith(`F-${an}-`)).length + 1; return `F-${an}-${String(n).padStart(4, '0')}`; };
  function emettre(code, mois, adresse) {
    const b = brouillon(code, mois), v = vendeur(), m = manque(v); if (m.length) throw new Err(400, `Avant la première facture, complétez vos informations : ${m.join(', ')}.`); if (!b.lignes.length) throw new Err(409, 'Rien à facturer pour ce mois : tout est déjà facturé, ou aucune commande n’est remise.');
    if (b.tva.reduce((t, x) => t + x.ttc, 0) !== b.total) throw new Err(409, 'La TVA d’une commande manque : vérifiez le catalogue de la boutique.');
    const d = lire(), le = ici(maintenant()).date, f = { num: numero(d, le.slice(0, 4)), type: 'facture', code, entreprise: b.entreprise, adresse, mois, le, echeance: plus(le, v.delai), vendeur: v, lignes: b.lignes, tva: b.tva, total: b.total, payee: null };
    d.factures.push(f); ecrire(F, d); for (const l of f.lignes) { const o = lireCmd(l.id); o.factureNum = f.num; journal(o, `Sur la facture ${f.num}`); ecrireCmd(o); } return f;
  }
  const trouver = (d, num) => { const f = d.factures.find(x => x.num === num); if (!f) throw new Err(404, 'Facture inconnue.'); return f; };
  function payer(num, moyen, par) {
    if (!['virement', 'carte', 'cheque'].includes(moyen)) throw new Err(400, 'Choisissez le moyen de paiement.'); const d = lire(), f = trouver(d, num); if (f.type !== 'facture' || f.avoir) throw new Err(409, 'Cette facture est annulée par un avoir.'); if (f.payee) return { ...f, deja: true };
    f.payee = { le: new Date(maintenant()).toISOString(), moyen, par }; ecrire(F, d); for (const l of f.lignes) { const o = lireCmd(l.id); if (o.payeLe) continue; o.payeLe = f.payee.le; o.encaisse = 'facture'; journal(o, `Facture ${num} payée`); ecrireCmd(o); } return f;
  }
  function avoir(num, motif) {
    const d = lire(), f = trouver(d, num); if (f.type !== 'facture') throw new Err(400, 'Choisissez une facture.'); if (f.payee) throw new Err(409, 'Facture déjà payée : remboursez d’abord le client avec votre comptable.'); if (f.avoir) throw new Err(409, `Déjà annulée par l’avoir ${f.avoir}.`);
    const le = ici(maintenant()).date, a = { ...f, num: numero(d, le.slice(0, 4)), type: 'avoir', de: f.num, motif, le, echeance: '', total: -f.total, tva: f.tva.map(x => ({ taux: x.taux, ht: -x.ht, tva: -x.tva, ttc: -x.ttc })), lignes: f.lignes.map(l => ({ ...l, total: -l.total })), payee: null };
    f.avoir = a.num; d.factures.push(a); ecrire(F, d); for (const l of f.lignes) { const o = lireCmd(l.id); if (o.factureNum === num) { delete o.factureNum; journal(o, `Facture ${num} annulée par l’avoir ${a.num}`); ecrireCmd(o); } } return a;
  }
  /** after a crash between the invoice and its orders: the invoice is right, the orders follow */
  function reparer() { for (const f of lire().factures) { if (f.type !== 'facture' || f.avoir) continue; for (const l of f.lignes) { let o; try { o = lireCmd(l.id); } catch { continue; } if (!o.factureNum) { o.factureNum = f.num; ecrireCmd(o); } if (f.payee && !o.payeLe) { o.payeLe = f.payee.le; o.encaisse = 'facture'; ecrireCmd(o); } } } }

  function page(num) { const f = trouver(lire(), num), v = f.vendeur, av = f.type === 'avoir';
    return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${av ? 'Avoir' : 'Facture'} ${H(f.num)}</title><style>body{font:16px/1.5 system-ui,sans-serif;color:#111;max-width:800px;margin:32px auto;padding:0 16px}h1{font-size:28px;margin:24px 0 4px}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:8px;border-bottom:1px solid #ccc;text-align:left;vertical-align:top}td:last-child,th:last-child{text-align:right;white-space:nowrap}.d{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap}.t{margin-left:auto;width:min(100%,380px)}pre{font:inherit;white-space:pre-line;margin:0}@media print{button{display:none}body{margin:0}}</style>
<div class="d"><div><b>${H(v.raison)}</b><pre>${H(v.adresse)}</pre>SIRET ${H(v.siret)}<br>TVA ${H(v.tva)}</div><div><b>${H(f.entreprise)}</b><pre>${H(f.adresse || '')}</pre></div></div>
<h1>${av ? 'Avoir' : 'Facture'} ${H(f.num)}</h1><p>Date : ${fr(f.le)}${av ? `<br>Annule la facture ${H(f.de)}. Motif : ${H(f.motif)}` : `<br>À payer avant le ${fr(f.echeance)}`}</p>
<table><thead><tr><th>Date</th><th>Commande</th><th>Détail</th><th>Total TTC</th></tr></thead><tbody>${f.lignes.map(l => `<tr><td>${fr(l.date)}</td><td>${H(l.num || l.id)}<br><small>${H(l.boutique)}</small></td><td>${H(l.detail)}</td><td>${eu(l.total)}</td></tr>`).join('')}</tbody></table>
<table class="t"><thead><tr><th>TVA</th><th>HT</th><th>Montant</th></tr></thead><tbody>${f.tva.map(x => `<tr><td>${String(x.taux).replace('.', ',')} %</td><td>${eu(x.ht)}</td><td>${eu(x.tva)}</td></tr>`).join('')}<tr><td colspan="2"><b>Total TTC</b></td><td><b>${eu(f.total)}</b></td></tr></tbody></table>
${av ? '' : `<p>Paiement par virement : IBAN ${H(v.iban)}, référence ${H(f.num)}.${f.payee ? ` <b>Payée le ${fr(ici(Date.parse(f.payee.le)).date)}.</b>` : ''}</p><p><small>Pas d’escompte pour paiement anticipé. En cas de retard : pénalités au taux de refinancement de la BCE majoré de 10 points, et indemnité forfaitaire de 40 € pour frais de recouvrement.</small></p>`}<button onclick="print()">Imprimer ou enregistrer en PDF</button></html>`; }

  /* ── admin ── */
  const nombre = (v, min, max, nom) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Err(400, `${nom} : un nombre entre ${min} et ${max}.`); return v; };
  function lireContrat(b, ancien) {
    if (!compte(b.code)) throw new Err(400, 'Choisissez une entreprise de la liste « sur facture ».'); if (!Object.hasOwn(BOUTIQUES, b.boutique || '')) throw new Err(400, 'Choisissez une boutique.');
    const jours = [...new Set(Array.isArray(b.jours) ? b.jours : [])].filter(j => Number.isInteger(j) && j >= 0 && j <= 6).sort(); if (!jours.length) throw new Err(400, 'Choisissez au moins un jour.'); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.heure || '')) throw new Err(400, 'Heure incorrecte.');
    if (!vraiJour(b.debut) || b.fin && (!vraiJour(b.fin) || b.fin < b.debut)) throw new Err(400, 'Dates incorrectes.'); const P = new Map(produits().map(p => [p.id, p])), L = Array.isArray(b.lignes) ? b.lignes : []; if (!L.length || L.length > 40) throw new Err(400, 'Ajoutez au moins un plat.');
    const lignes = L.map(l => { const p = P.get(l?.id); if (!p) throw new Err(400, 'Plat inconnu.'); if (!Number.isInteger(l.q) || l.q < 1 || l.q > 99) throw new Err(400, `${p.nom} : une quantité entre 1 et 99.`); return { id: l.id, q: l.q, prix: l.prix === null || l.prix === undefined ? null : Math.round(nombre(l.prix, .5, 500, p.nom) * 100) }; }); if (new Set(lignes.map(l => l.id)).size !== lignes.length) throw new Err(400, 'Un plat est écrit deux fois.');
    const contact = { nom: texte(b.contact?.nom, 80, 'Contact'), email: texte(b.contact?.email, 120, 'E-mail').toLowerCase(), tel: texte(b.contact?.tel, 25, 'Téléphone') }; if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(contact.email)) throw new Err(400, 'E-mail invalide.');
    return { id: ancien?.id || 'C' + crypto.randomBytes(5).toString('hex'), code: b.code, boutique: b.boutique, jours, heure: b.heure, debut: b.debut, fin: b.fin || '', limiteH: nombre(b.limiteH, 1, 168, 'Limite d’annulation'), lignes, contact, adresse: texte(b.adresse, 200, 'Adresse', false), frais: Math.round(nombre(b.frais ?? 0, 0, 200, 'Livraison') * 100), note: texte(b.note, 300, 'Note', false), actif: b.actif !== false, annulees: ancien?.annulees || [], faites: ancien?.faites || {}, creeLe: ancien?.creeLe || new Date(maintenant()).toISOString() };
  }
  function agir(b, moi) {
    const d = lire(), c = d.contrats.find(x => x.id === b.id), exige = () => { if (!c) throw new Err(404, 'Commande régulière inconnue.'); return c; };
    if (b.action === 'contrat') { const n = lireContrat(b.contrat || {}, b.id ? exige() : null); if (b.id) d.contrats[d.contrats.indexOf(c)] = n; else { if (d.contrats.length >= 300) throw new Err(400, 'Trop de commandes régulières.'); d.contrats.push(n); } ecrire(F, d); }
    else if (b.action === 'pause') { exige().actif = b.actif === true; ecrire(F, d); }
    else if (b.action === 'date') { exige(); if (!vraiJour(b.date) || !dates(c, b.date, b.date).length) throw new Err(400, 'Cette date n’est pas dans la commande régulière.'); if (c.faites[b.date] || dejaFaite(c, b.date) || maintenant() >= limite(c, b.date)) throw new Err(409, 'La limite est passée : la commande est en cuisine. Annulez-la depuis l’appli Cuisine.'); c.annulees = b.annuler ? [...new Set([...c.annulees, b.date])].sort() : c.annulees.filter(x => x !== b.date); ecrire(F, d); }
    else if (b.action === 'vendeur') { const v = b.vendeur || {}, siret = String(v.siret || '').replace(/\s/g, ''), tva = String(v.tva || '').replace(/\s/g, '').toUpperCase(), iban = String(v.iban || '').replace(/\s/g, '').toUpperCase(); if (!/^\d{14}$/.test(siret)) throw new Err(400, 'SIRET : 14 chiffres.'); if (!/^FR[0-9A-Z]{2}\d{9}$/.test(tva)) throw new Err(400, 'N° de TVA : FR, 2 caractères, puis 9 chiffres.'); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) throw new Err(400, 'IBAN incorrect.'); const n = { raison: texte(v.raison, 120, 'Raison sociale'), adresse: texte(String(v.adresse || '').replace(/\s*\n\s*/g, ', '), 240, 'Adresse'), siret, tva, iban, delai: nombre(v.delai, 0, 60, 'Délai de paiement') }; sauver(x => { x.facturation = n; }); }
    else if (b.action === 'emettre') emettre(b.code, b.mois, texte(b.adresse, 240, 'Adresse de l’entreprise')); else if (b.action === 'payer') payer(b.num, b.moyen, moi?.nom || ''); else if (b.action === 'avoir') avoir(b.num, texte(b.motif, 200, 'Motif')); else if (b.action === 'tournee') tournee(); else throw new Err(400, 'Action inconnue.');
    if (b.action === 'contrat' || b.action === 'pause') tournee(); return etat(b.mois);
  }
  function etat(mois) {
    const t = maintenant(), auj = ici(t).date, m = /^\d{4}-(0[1-9]|1[0-2])$/.test(mois || '') ? mois : auj.slice(0, 7), d = lire(), v = vendeur(), nom = new Map(produits().map(p => [p.id, p.nom]));
    return { mois: m, aujourdhui: auj, comptes: comptes().map(({ nom, code }) => ({ nom, code })), vendeur: v, manque: manque(v), produits: produits().filter(p => p.vente).map(({ id, nom, prix }) => ({ id, nom, prix })), boutiques: Object.fromEntries(Object.entries(BOUTIQUES).map(([k, x]) => [k, x.nom])),
      contrats: d.contrats.map(c => ({ ...c, faites: undefined, entreprise: compte(c.code)?.nom || c.code, lignes: c.lignes.map(l => ({ ...l, nom: nom.get(l.id) || l.id })), prochaines: dates(c, auj, plus(auj, 28)).slice(0, 8).map(x => ({ date: x, etat: c.faites[x] ? 'faite' : c.annulees.includes(x) ? 'annulee' : c.erreurs?.[x] ? 'erreur' : t >= limite(c, x) ? 'passee' : !ouvert(c.boutique, x) ? 'fermee' : 'prevue', id: c.faites[x] || '', mot: c.erreurs?.[x] || '', limite: new Date(limite(c, x)).toISOString() })) })),
      brouillons: comptes().map(e => brouillon(e.code, m)).filter(b => b.lignes.length || b.attente.length), factures: d.factures.slice(-200).reverse().map(({ vendeur: _, ...f }) => f), adresses: Object.fromEntries(d.factures.map(f => [f.code, f.adresse])) };
  }
  return { tournee, etat, agir, page, brouillon, emettre, payer, avoir, reparer, instant };
}
