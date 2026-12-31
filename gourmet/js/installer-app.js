/* « Installer l'app » for the apps that have no install button of their own: pickup screen and self-order kiosk
   (owner, 21 Dec 2026: « add the install app on the home screen button for all of the apps, it must run on iOS and Android »).
   Android / Chrome / Edge: the browser's own install dialog (beforeinstallprompt, kept but never preventDefault-ed, so the
   browser's own offer stays). iPhone / iPad (Safari has no install dialog) and browsers without the event: the steps.
   Any element with [data-mb-installer] opens it. Owner, 27 Dec 2026 (« add the install app button inside the borne and retrait apps »): the button always
   shows, inside the installed app too, where it says so and gives a code to scan for another tablet. On Android without the browser's window: the real app
   (applis/MamaBoon-Borne.apk or MamaBoon-Retrait.apk). window.MBInstaller.bouton(cls) gives the button; .installee() tells whether it runs installed. */
(() => {
  let invite = null;
  addEventListener('beforeinstallprompt', e => { invite = e; document.querySelector('#mb-inst-d [data-direct]')?.removeAttribute('hidden'); });
  const retrait = /retrait/.test(location.pathname), FICHIER = `/applis/MamaBoon-${retrait ? 'Retrait' : 'Borne'}.apk`, android = () => !window.MB_RESTO /* the Android files are MamaBoon's: another restaurant installs from the browser */ && /Android/.test(navigator.userAgent);
  const installee = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true || /; wv\)/.test(navigator.userAgent); /* wv: our Android app */
  const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const samsung = () => /SamsungBrowser/i.test(navigator.userAgent);
  const en = () => (document.documentElement.lang || '').startsWith('en');
  const T = (fr, an) => en() ? an : fr;
  const ICONE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 20h16"/></svg>';
  const bouton = (cls = '') => `<button type="button" class="mb-inst${cls ? ' ' + cls : ''}" data-mb-installer>${ICONE}<span>${T('Installer l’app', 'Install the app')}</span></button>`;
  const css = () => { if (document.getElementById('mb-inst-css')) return; const s = document.createElement('style'); s.id = 'mb-inst-css';
    s.textContent = '.mb-inst{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 16px;border-radius:99px;border:0;background:#f7c934;color:#032f17;font:inherit;font-weight:800;cursor:pointer}'
      + '#mb-inst-d{margin:auto;border:0;border-radius:18px;padding:22px;width:min(460px,92vw);background:#fff;color:#033217;font:17px/1.45 system-ui,"Segoe UI",sans-serif}#mb-inst-d::backdrop{background:#021a10cc}'
      + '#mb-inst-d h2{margin:0 0 10px;font-size:22px}#mb-inst-d ol{list-style:decimal;margin:0 0 16px;padding-left:24px;display:grid;gap:8px}#mb-inst-d p{margin:0 0 14px}#mb-inst-d .f{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}#mb-inst-d .qr svg{display:block;width:190px;height:190px;margin:0 auto 14px}#mb-inst-d a.g,#mb-inst-d button.g{display:flex;align-items:center;justify-content:center;min-height:52px;margin:0 0 14px;padding:6px 22px;border-radius:99px;background:#f7c934;color:#032f17;font-weight:800;text-decoration:none;width:100%;box-sizing:border-box}#mb-inst-d [hidden]{display:none!important}'
      + '#mb-inst-d button{min-height:48px;padding:6px 22px;border-radius:99px;border:0;background:#033217;color:#fff;font:inherit;font-weight:700;cursor:pointer}';
    document.head.append(s); };
  const etapes = () => ios()
    ? T('<li>Ouvrez cette page dans <b>Safari</b>.</li><li>Touchez <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Touchez <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li>',
        '<li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b> (the square with an arrow pointing up).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>')
    : samsung()
      ? T('<li>Touchez le menu <b>≡</b> en bas.</li><li>Touchez <b>Ajouter la page à</b>, puis <b>Écran d’accueil</b>.</li>', '<li>Tap the <b>≡</b> menu at the bottom.</li><li>Tap <b>Add page to</b>, then <b>Home screen</b>.</li>')
      : T('<li>Ouvrez cette page dans <b>Chrome</b>.</li><li>Touchez le menu <b>⋮</b> en haut à droite.</li><li>Touchez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li>',
          '<li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu at the top right.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>');
  const ouvrir = async () => {
    if (invite && !installee()) { const e = invite; invite = null; document.getElementById('mb-inst-d')?.close(); try { await e.prompt(); return; } catch { /* already used: the steps */ } }
    css(); let d = document.getElementById('mb-inst-d'); if (!d) { d = document.createElement('dialog'); d.id = 'mb-inst-d'; document.body.append(d); }
    const page = location.origin + '/applis.html';
    if (installee()) { d.innerHTML = `<h2>${T('App déjà installée', 'App already installed')} ✓</h2><p>${T('Pour l’installer sur une autre tablette, scannez ce code avec elle.', 'To install it on another tablet, scan this code with it.')}</p><div class="qr"></div><p>${page.replace('https://', '')}</p><div class="f"><button type="button" data-fin>${T('Fermer', 'Close')}</button></div>`;
      const code = () => { const q = d.querySelector('.qr'); if (q && window.MBQR) q.innerHTML = MBQR.svg(page); }; if (window.MBQR) code(); else { const s = document.createElement('script'); s.src = '/js/qr.js'; s.onload = code; document.head.append(s); }
      d.querySelector('[data-fin]').onclick = () => d.close(); if (!d.open) d.showModal(); return; }
    d.innerHTML = `<h2>${T('Installer l’app', 'Install the app')}</h2><button type="button" class="g" data-mb-installer data-direct hidden>${T('Installer maintenant', 'Install now')}</button>${android() ? `<a class="g" href="${FICHIER}" download>${T('Télécharger l’app Android', 'Download the Android app')}</a><p>${T('Puis ouvrez le fichier téléchargé et touchez <b>Installer</b>. Ou, sans téléchargement :', 'Then open the downloaded file and tap <b>Install</b>. Or, without a download:')}</p>` : ''}<ol>${etapes()}</ol><div class="f"><button type="button" data-fin>${T('Compris', 'Got it')}</button></div>`;
    d.querySelector('[data-fin]').onclick = () => d.close(); if (!d.open) d.showModal ? d.showModal() : d.setAttribute('open', '');
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-mb-installer]')) { e.preventDefault(); ouvrir(); } });
  addEventListener('appinstalled', () => document.getElementById('mb-inst-d')?.close());
  css();
  /* buttons written in the page itself start hidden; shown here */
  const montrer = () => { document.querySelectorAll('[data-mb-installer][hidden]').forEach(b => { b.hidden = false; }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montrer); else montrer();
  window.MBInstaller = { bouton, installee, ouvrir, ios };
})();
