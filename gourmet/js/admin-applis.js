/* MamaBoon admin › Apps (own section after Site web; owner, 30 Dec 2026, was on top of « Site »): the team's apps and their download links (owner, 27 Dec 2026: « add in site the list of apps, kitchen, pos, kiosk, pick up, and
   their link to download »). The Android files are made by android/build.sh, the same list is on applis.html. */
window.mbAdminApplis = (() => {
  const ip = (/([\d-]+\.sslip\.io)$/.exec(location.hostname) || [])[1], adr = (n, page) => ip ? `https://${n}.mamaboon.${ip}${page === '/' ? '/' : page}` : location.origin + (page !== '/' ? page : { pos: '/caisse.html', kitchen: '/cuisine.html', kiosk: '/index.html?kiosque=1', pickup: '/retrait.html' }[n]);
  const L = [
    ['Cuisine', 'cuisine', 'kitchen', '/', 'Pour la cuisine : recevoir et préparer toutes les commandes. Imprime les tickets.', '/assets/cuisine-192.png'],
    ['Caisse', 'caisse', 'pos', '/', 'Pour le comptoir : prendre les commandes au restaurant. Imprime les tickets.', '/assets/caisse-192.png'],
    ['Tickets', 'tickets', 'pos', '/tickets.html', 'L’imprimante à tickets du comptoir : chaque commande sort à l’écran, avec le nom, le téléphone, la date et l’heure. Imprime aussi sur papier.', '/assets/tickets-192.png'],
    ['Borne', 'borne', 'kiosk', '/', 'Pour les clients, en boutique : commander seul sur une tablette.', '/assets/borne-192.png'],
    ['Retrait', 'retrait', 'pickup', '/retrait.html', 'Écran tourné vers les clients : les commandes en préparation et prêtes.', '/assets/retrait-192.png']];
  const css = '#apl .apl-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:14px;margin:14px 0}#apl .apl-a{border:1px solid #d9e2cf;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:8px}#apl .apl-a h3{display:flex;align-items:center;gap:10px;margin:0}#apl .apl-a img{border-radius:12px}#apl .apl-a p{margin:0}#apl .apl-a .aide{flex:1}#apl .apl-a .btn{display:block;text-align:center}#apl .apl-b .lien{padding:0}#apl .apl-b{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}#apl .apl-q{display:flex;gap:16px;align-items:center;flex-wrap:wrap}#apl .apl-q>div:first-child{width:128px;flex:none}#apl .apl-q svg{width:128px;height:128px;display:block}#apl .apl-q>div:last-child{flex:1;min-width:230px}';
  const qr = () => window.MBQR ? Promise.resolve() : new Promise((ok, non) => { const s = document.createElement('script'); s.src = '/js/qr.js'; s.onload = ok; s.onerror = non; document.head.append(s); });
  return ({ $, esc, cadre, dire }) => {
    cadre('<h1>Apps</h1>'); const z = document.createElement('section'), page = location.origin + '/applis.html'; z.className = 'carte'; z.id = 'apl';
    z.innerHTML = `<style>${css}</style><h2>Nos applis</h2><p class="aide">Pour tablette ou téléphone Android 8 ou plus récent. Les applis suivent le site : pas de nouvelle installation quand le site change.</p>
      <div class="apl-g">${L.map(([t, f, n, p, d, i]) => `<div class="apl-a"><h3><img src="${i}" alt="" width="44" height="44">${t}</h3><p class="aide">${d}</p><p><a class="btn lime" href="/applis/MamaBoon-${t}.apk" download>Télécharger</a></p><p class="apl-b"><a href="${esc(adr(n, p))}" target="_blank" rel="noopener">Ouvrir dans le navigateur</a><button type="button" class="lien" data-apl="${esc(location.origin)}/applis/MamaBoon-${t}.apk">Copier le lien</button></p></div>`).join('')}</div>
      <div class="apl-q"><div id="apl-qr"></div><div><p><b>Sur la tablette</b> : scannez ce code, ou ouvrez <a href="/applis.html" target="_blank" rel="noopener">${esc(page.replace('https://', ''))}</a>. Les étapes d’installation y sont.</p><p class="aide">iPad ou télé : « Ouvrir dans le navigateur », puis Partager › « Sur l’écran d’accueil » sur iPad.</p></div></div>`;
    $('main').append(z);
    z.querySelectorAll('[data-apl]').forEach(b => { b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.apl); dire('Lien copié.'); } catch { prompt('Copiez ce lien :', b.dataset.apl); } }; });
    qr().then(() => { const q = $('#apl-qr'); if (q) q.innerHTML = MBQR.svg(page); }).catch(() => { $('#apl-qr')?.remove(); }); };
})();
