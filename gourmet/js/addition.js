/* Counter app: the bill after the payment (owner, 30 Dec 2026: « print bill button after payment, that prints on screen and on the printer configured »).
   Wide screens: a panel between the dishes and the order, with the printer button at the bottom right. Smaller screens: the same thing in a window.
   The bill shows on the screen as soon as the order is paid. One press = one paper on the printer: the shop's (server/impression.mjs) or the one of this computer, chosen in « Imprimante ».
   A bill never creates an order nor a payment; a second one says DUPLICATA. The paper on the screen stays in French, like the printed one. */
window.MBAddition = (() => {
  const { $, esc, euro, api, lire, dialogue, fermer, imprimante } = window.MB, natif = !!window.MBNatif;
  let S = null, X = null, tour = 0; /* S = { o, sorti, copie, occupe, msg, ok } ; X = { D(), btq(), perdu } */
  const large = () => !!$('#fac')?.getClientRects().length, ici = () => !natif && lire('addition-pc') === '1';
  const ICO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7Z"/></svg>';
  const heure = () => new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  const du = o => !['payee', 'facture'].includes(o.paiement.etat); /* bill given before the payment (owner, 30 Dec 2026: « the pos should bill the customer as well ») */
  /* same lines, same order as the printed bill: addition() in server/impression.mjs */
  /* unpaid: the code to pay is at the top, in place of the shop's name (owner's red box, 30 Dec 2026); the server's address inside it opens PayGreen's page */
  const codeQR = o => o.qr && du(o) && window.MBQR ? `<div class="fac-qr" role="img" aria-label="QR code de paiement">${window.MBQR.svg(o.qr)}</div><b>Scannez pour payer ${euro(o.total)}</b><span>Google Pay · Apple Pay · carte</span>` : '';
  const papier = (o, copie) => { const l = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td>${b}</td></tr>`; return `<div class="fac-p" data-brut>${o.test ? '<b>*** ESSAI ***</b>' : ''}${copie ? `<b class="fac-dup">DUPLICATA</b><span>Réimprimé le ${heure()}</span>` : ''}${codeQR(o) ? `${codeQR(o)}<span>${esc(X.D().enseigne || 'MamaBoon')} ${esc(o.boutiqueNom)}</span>` : `<b>${esc(X.D().enseigne || 'MamaBoon')}</b><span>${esc(o.boutiqueNom)}</span>`}<strong>Addition</strong>${o.num ? `<b class="fac-n">${esc(o.num)}</b>` : ''}<span>${esc(o.id)}</span><span>${esc(o.date.split('-').reverse().join('/'))} ${esc(o.heure || '')}</span>
    <table><tbody>${o.lignes.map(x => l(`${x.q} × ${esc(x.nom)}`, euro(x.cents * x.q))).join('')}${o.remise ? l(`${o.remise.points ? 'Points Club' : o.remise.caisse ? 'Remise' : 'Bonus membre'} ${String(o.remise.pct).replace('.', ',')} %`, '−' + euro(o.remise.cents)) : ''}${o.remiseGroupe ? l('Remise de groupe', '−' + euro(o.remiseGroupe.cents)) : ''}${o.frais ? l('Livraison', euro(o.frais)) : ''}${l('TOTAL', euro(o.total), 'fac-tot')}</tbody></table>${du(o) ? '<b class="fac-dup">À PAYER</b>' : ''}
    <b>${esc(o.paiement.texte)}</b>${o.interne ? `<span>${esc(o.interne)}</span>` : ''}<small>Ceci n’est pas un ticket de caisse</small></div>`; };
  const machine = () => { const p = S ? papier(S.o, S.copie) : ''; return window.MBTicket ? MBTicket.html(p, { son: false }) : p; };
  const reglee = () => { const b = S?.o.boutique || X.btq(), i = X.D()?.imprimante?.[b]; return ici() || !!i?.actif; };
  const contenu = () => { const o = S?.o; return `<div class="fac-h">${o ? `<div><b class="num" data-brut>${esc(o.num || o.id)}</b> <span data-brut>${esc(o.client.nom)}</span></div><div><b data-brut>${euro(o.total)}</b> <span class="paye ${o.paiement.etat}">${o.paiement.etat === 'payee' ? 'Payée' : o.paiement.etat === 'facture' ? 'Sur facture' : 'À payer'}</span></div>` : '<p>L’addition s’affiche ici.</p>'}</div>
      <div class="fac-c${S ? '' : ' vide-p'}">${machine()}</div><p class="fac-m ${S?.msg ? S.ok ? 'ok' : 'ko' : ''}" role="status">${esc(S?.msg || '')}</p>
      <div class="fac-b">${o ? `<button type="button" class="b plein" data-fac-i ${S.occupe ? 'disabled' : ''}>${ICO}${S.sorti ? 'Réimprimer l’addition' : 'Imprimer l’addition'}</button>${o.encaisser && !o.prixAConfirmer ? `<button type="button" class="b contour" data-enc="${esc(o.id)}">Encaisser</button>` : ''}${o.tenu ? `<button type="button" class="b contour" data-ann="${esc(o.id)}">Annuler</button>` : ''}` : ''}<button type="button" class="b contour" data-fac-r>${ICO}Imprimante<i class="fac-v${reglee() ? ' on' : ''}" aria-hidden="true"></i></button></div>`; };
  const zones = () => [$('#fac'), $('#fac-d')].filter(Boolean), maj = () => zones().forEach(z => { z.innerHTML = contenu(); });
  /** the panel, drawn with the sales page */
  const vue = () => { if (S && S.o.boutique !== X.btq()) S = null; return `<aside class="fac" id="fac" aria-label="Addition">${contenu()}</aside>`; };
  const fenetre = () => { if (large() && !$('#dlg').open) return; dialogue(`<div class="fac fac-d" id="fac-d">${contenu()}</div><div class="fin"><button type="button" class="b contour" data-fermer>Fermer</button></div>`); };
  const animer = async () => { const z = large() && !$('#dlg').open ? $('#fac') : $('#fac-d') || $('#fac'); if (!z || !window.MBTicket) return; z.querySelector('.fac-c').scrollTop = 0; await Promise.race([MBTicket.imprimer(z), pause(1600)]); };
  /** an order has just been paid: its bill shows on the screen by itself, the button prints it (owner, 30 Dec 2026) */
  const poser = o => { tour++; S = { o, sorti: false, copie: false, occupe: false, msg: o.qr && o.tenu ? 'En attente du paiement du client…' : '', ok: true }; maj(); fenetre(); animer(); veiller(); };
  /* while a payment code is on the screen: is it paid? The bill turns to « Payée » by itself */
  let veille = 0; function veiller() { clearInterval(veille); if (!S?.o.qr || !du(S.o)) return; const id = S.o.id, fin = Date.now() + 45 * 6e4;
    veille = setInterval(async () => { if (S?.o.id !== id || Date.now() > fin) return clearInterval(veille); if (S.occupe || document.hidden) return; let r; try { r = await api(`commandes/${encodeURIComponent(id)}/qr`); } catch (e) { if (e.code === 401) { clearInterval(veille); X.perdu(e); } return; }
      if (S?.o.id !== id || S.occupe || !du(S.o)) return; if (!du(r)) { clearInterval(veille); tour++; S = { o: r, sorti: false, copie: false, occupe: false, msg: 'Paiement reçu. La cuisine a la commande.', ok: true }; maj(); animer(); X.payee?.(r); }
      else if (r.etape === 'annulee') { clearInterval(veille); tour++; S = null; maj(); } }, 3000); }
  const dit = (msg, ok) => { if (!S) return; S.msg = msg; S.ok = ok; zones().forEach(z => { const p = z.querySelector('.fac-m'); p.textContent = msg; p.className = 'fac-m ' + (ok ? 'ok' : 'ko'); }); };
  /* the paper of this computer: the browser's own print window */
  function surOrdinateur(html) { let z = document.getElementById('papier'); if (!z) { z = document.createElement('div'); z.id = 'papier'; document.body.append(z); } z.setAttribute('data-brut', ''); z.innerHTML = html; document.body.classList.add('imprime'); const fin = () => { document.body.classList.remove('imprime'); z.innerHTML = ''; }; addEventListener('afterprint', fin, { once: true }); print(); }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  /* sent is not printed: say what the printer really did */
  async function suivre(o, n) { for (let i = 0; i < 14 && n === tour; i++) { await pause(i ? 1500 : 500); let j; try { j = (await api('impressions?b=' + encodeURIComponent(o.boutique))).liste.find(x => x.commande === o.id && x.type === (du(o) ? 'note' : 'addition')); } catch (e) { if (e.code === 401) return X.perdu(e); continue; } if (n !== tour) return;
      if (j?.etat === 'ok') return dit('Addition sortie de l’imprimante.', true); if (j?.erreur) return dit('Pas encore sortie : l’imprimante ne répond pas. Vérifiez qu’elle est allumée et qu’elle a du papier.', false); }
    if (n === tour) dit('Pas encore sortie : aucun appareil ne relie l’imprimante en ce moment. Touchez « Imprimante ».', false); }
  async function sortir() { if (!S || S.occupe) return; const o = S.o, n = ++tour, pc = ici(), regle = pc || !!X.D()?.imprimante?.[o.boutique]?.actif; S.occupe = true; maj(); let r = null;
    try { if (regle) r = await api('commandes/' + encodeURIComponent(o.id), { action: 'imprimer', type: 'addition', ...(pc ? { ici: true } : {}) }); } catch (e) { if (n !== tour) return; S.occupe = false; maj(); if (e.code === 401) return X.perdu(e); return dit(e.message, false); }
    if (n !== tour) return; S.copie = r ? r.impression === 'duplicata' : false; S.sorti = true; S.occupe = false; S.msg = regle ? pc ? 'Choisissez l’imprimante dans la fenêtre qui s’ouvre.' : 'Envoyée à l’imprimante…' : 'Affichée à l’écran seulement : aucune imprimante réglée. Touchez « Imprimante ».'; S.ok = regle; maj();
    await animer();
    if (n !== tour) return; if (pc) surOrdinateur(papier(o, S.copie)); else if (regle) suivre(o, n); }
  document.addEventListener('click', e => { const t = e.target.closest?.('[data-fac-i],[data-fac-r],[data-fac]'); if (!t || !X) return; if ('facI' in t.dataset) return void sortir(); if ('facR' in t.dataset) { const D = X.D(); return void imprimante(D.moi.boutique ? { [D.moi.boutique]: D.boutiques[D.moi.boutique] } : D.boutiques, X.btq()); }
    const o = X.commande(t.dataset.fac); if (o) { fermer(); poser(o); if (!$('#fac-d')) $('#fac')?.scrollIntoView({ block: 'nearest' }); } });
  /* a sample for « Essayer » in the printer window */
  const essayer = () => surOrdinateur(`<div class="fac-p" data-brut><b>${esc(X?.D()?.enseigne || 'MamaBoon')}</b><strong>Essai</strong><span>${heure()}</span><small>Imprimante de cet ordinateur : essai réussi.</small></div>`);
  /* the printer window has just read or changed the printer: no wait for the next refresh of the app */
  const regler = (b, etat) => { const D = X?.D(); if (D?.imprimante) { D.imprimante[b] = etat; document.querySelectorAll('.fac-v').forEach(v => v.classList.toggle('on', reglee())); } };
  /* an order just taken is not in the list of the app yet: « Encaisser » under its bill finds it here */ const ordre = id => S?.o.id === id ? S.o : null;
  return { vue, large, ordre, regler, reglee, poser, essayer, maj, brancher: x => { X = x; }, partir: () => { tour++; clearInterval(veille); S = null; } };
})();
