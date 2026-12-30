/* Kiosk: the two printer buttons of its header (owner, 30 Dec 2026: « add the print paper bill feature and choose and setup new printer button on top of kiosk and pos »).
   « Imprimer mon ticket » is on the page of the order only; the server sends it to the printer of the shop, three times at most (server/cuisine.mjs, imprimerBorne).
   « Imprimante » is for the team: name and password first, and the session is closed as soon as the window closes, so that a customer never finds the kiosk signed in. */
window.MBBorneImp = ({ T, boutique, boutiques }) => {
  const MARQUE = 'mb-borne-equipe', esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const appel = async (u, corps) => { let r; try { r = await fetch(u, { method: corps ? 'POST' : 'GET', headers: corps ? { 'content-type': 'application/json', 'x-mb': '1' } : {}, body: corps ? JSON.stringify(corps) : undefined, cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }); } catch { throw new Error(T('Pas de connexion. Réessayez.', 'No connection. Try again.')); }
    const b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.erreur || T('Le serveur ne répond pas. Réessayez.', 'The server does not answer. Try again.')); return b; };
  const marque = v => { try { if (v) localStorage.setItem(MARQUE, '1'); else localStorage.removeItem(MARQUE); } catch { /* private mode */ } }, marquee = () => { try { return !!localStorage.getItem(MARQUE); } catch { return false; } };
  /* the mark goes away only once the server has closed the session: a page left half-way closes it at the next load */
  const quitter = () => fetch('/api/cuisine/deconnexion', { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: '{}', keepalive: true }).then(r => { if (r.ok) marque(false); }).catch(() => { /* next load */ });
  if (marquee()) quitter(); addEventListener('pagehide', () => { if (marquee()) quitter(); });

  const d = document.createElement('dialog'); d.className = 'v2-dlg bi-dlg'; d.id = 'bi-dlg'; d.setAttribute('aria-labelledby', 'bi-t'); document.body.append(d);
  d.addEventListener('close', () => { if (marquee()) quitter(); d.innerHTML = ''; }); d.addEventListener('click', e => { if (e.target.closest('[data-bi-x]')) d.close(); });
  const montrer = h => { d.innerHTML = `<h2 id="bi-t">${T('Imprimante', 'Printer')}</h2>${h}<p class="bi-m" role="status"></p><div class="bi-fin"><button type="button" class="bi-b" data-bi-x>${T('Fermer', 'Close')}</button></div>`; if (!d.open) d.showModal(); return d.querySelector('form'); };
  const dit = (t, ok) => { const m = d.querySelector('.bi-m'); if (m) { m.textContent = t; m.dataset.ok = ok ? '1' : ''; } };

  const connexion = () => { const f = montrer(`<p>${T('Réservé à l’équipe. Connectez-vous pour régler l’imprimante.', 'For the team only. Sign in to set the printer.')}</p><form><label>${T('Nom d’utilisateur', 'User name')}<input name="nom" autocomplete="off" autocapitalize="none" required></label><label>${T('Mot de passe', 'Password')}<input name="mdp" type="password" autocomplete="off" required></label><button class="bi-b bi-plein">${T('Se connecter', 'Sign in')}</button></form>`);
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.bi-plein'); b.disabled = true; marque(true); try { await appel('/api/cuisine/connexion', { nom: f.nom.value, motdepasse: f.mdp.value }); if (!d.open) return void quitter(); await reglage(boutique()); } catch (x) { dit(x.message, false); if (b.isConnected) b.disabled = false; } }; };

  async function reglage(b, msg = '', ok = true) {
    const V = await appel('/api/cuisine/imprimante?b=' + encodeURIComponent(b)), regle = V.actif && V.ip, relie = regle && V.etat.enLigne; if (!d.open) return;
    const f = montrer(`<p class="bi-e" data-ok="${relie ? 1 : ''}">${regle ? `${T('Imprimante de la boutique', 'Printer of the shop')} ${esc(boutiques[b])} : <b data-brut>${esc(V.ip)}</b>, ${relie ? T('reliée', 'connected') : T('pas encore reliée', 'not connected yet')}.` : `${esc(boutiques[b])} : ${T('aucune imprimante réglée.', 'no printer set.')}`}</p>
      <form><div class="bi-2"><label>${T('Adresse IP', 'IP address')}<input name="ip" inputmode="decimal" autocomplete="off" required placeholder="192.168.1.50" value="${esc(V.ip)}"></label><label>Port<input name="port" type="number" min="1" max="65535" required value="${esc(V.port)}"></label></div>
      <label>${T('Papier', 'Paper')}<select name="large"><option value="48">80 mm</option><option value="32"${V.large === 32 ? ' selected' : ''}>58 mm</option></select></label>
      <button class="bi-b bi-plein">${T('Connecter et tester', 'Connect and test')}</button></form>${regle && !relie ? `<p class="bi-a">${T('Un appareil de la boutique doit rester allumé pour porter les tickets jusqu’à l’imprimante : ouvrez « Imprimante » dans la caisse pour le choisir.', 'One device in the shop must stay on to carry the tickets to the printer: open “Printer” in the counter app to choose it.')}</p>` : ''}`);
    dit(msg, ok);
    f.onsubmit = async e => { e.preventDefault(); const x = f.querySelector('.bi-plein'); x.disabled = true; dit(T('Essai en cours…', 'Testing…'), true);
      try { await appel('/api/cuisine/imprimante', { action: 'regler', boutique: b, ip: f.ip.value.trim(), port: Number(f.port.value), large: Number(f.large.value), copies: V.copies }); await appel('/api/cuisine/imprimante', { action: 'essai', boutique: b });
        /* saved is not connected: wait for what the printer really answers */ let r = null; for (let i = 0; i < 7 && f.isConnected; i++) { await new Promise(k => setTimeout(k, 1200)); r = await appel('/api/cuisine/imprimante?b=' + encodeURIComponent(b)); if (r.essai?.etat === 'ok' || r.essai?.erreur || !r.etat.enLigne && i > 1) break; } if (!f.isConnected) return;
        const sorti = r.essai?.etat === 'ok'; await reglage(b, sorti ? T('Imprimante connectée : le ticket d’essai est sorti.', 'Printer connected: the test ticket came out.') : r.essai?.erreur || r.etat.enLigne ? T('L’imprimante ne répond pas à cette adresse. Vérifiez l’adresse et qu’elle est allumée.', 'The printer does not answer at this address. Check the address and that it is on.') : T('Adresse enregistrée, mais aucun appareil ne relie encore l’imprimante.', 'Address saved, but no device carries the tickets to the printer yet.'), sorti);
      } catch (y) { dit(y.message, false); if (x.isConnected) x.disabled = false; } }; }

  document.addEventListener('click', async e => {
    if (e.target.closest?.('[data-borne-reg]')) return void connexion();
    const b = e.target.closest?.('[data-borne-imp]'); if (!b || b.disabled) return; const q = new URLSearchParams(location.search), id = q.get('id'), k = q.get('k'), dire = (t, ok) => { let p = document.getElementById('bi-dit'); if (!p) { p = document.createElement('p'); p.id = 'bi-dit'; p.setAttribute('role', 'status'); document.body.append(p); } p.textContent = t; p.dataset.ok = ok ? '1' : ''; clearTimeout(dire.t); dire.t = setTimeout(() => p.remove(), 7000); }; if (!id || !k) return;
    b.disabled = true; try { await appel('/api/orders/' + encodeURIComponent(id) + '/imprimer', { k }); dire(T('Votre ticket est envoyé à l’imprimante.', 'Your ticket has been sent to the printer.'), true); } catch (x) { dire(x.message, false); } setTimeout(() => { b.disabled = false; }, 4000); /* one press = one paper */ });
};
