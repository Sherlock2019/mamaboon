/* « Installer l'app » for the apps that have no install button of their own: pickup screen and self-order kiosk
   (owner, 21 Dec 2026: « add the install app on the home screen button for all of the apps, it must run on iOS and Android »).
   Android / Chrome / Edge: the browser's own install dialog (beforeinstallprompt, kept but never preventDefault-ed, so the
   browser's own offer stays). iPhone / iPad (Safari has no install dialog) and browsers without the event: the steps.
   Any element with [data-mb-installer] opens it; it is hidden once the app runs installed (home-screen icon).
   window.MBInstaller.bouton(cls) gives the button; .installee() tells whether it runs installed. */
(() => {
  let invite = null;
  addEventListener('beforeinstallprompt', e => { invite = e; });
  const installee = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const samsung = () => /SamsungBrowser/i.test(navigator.userAgent);
  const en = () => (document.documentElement.lang || '').startsWith('en');
  const T = (fr, an) => en() ? an : fr;
  const ICONE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 20h16"/></svg>';
  const bouton = (cls = '') => installee() ? '' : `<button type="button" class="mb-inst${cls ? ' ' + cls : ''}" data-mb-installer>${ICONE}<span>${T('Installer l’app', 'Install the app')}</span></button>`;
  const css = () => { if (document.getElementById('mb-inst-css')) return; const s = document.createElement('style'); s.id = 'mb-inst-css';
    s.textContent = '.mb-inst{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 16px;border-radius:99px;border:2px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}'
      + '#mb-inst-d{border:0;border-radius:18px;padding:22px;width:min(460px,92vw);background:#fff;color:#033217;font:17px/1.45 system-ui,"Segoe UI",sans-serif}#mb-inst-d::backdrop{background:#021a10cc}'
      + '#mb-inst-d h2{margin:0 0 10px;font-size:22px}#mb-inst-d ol{list-style:decimal;margin:0 0 16px;padding-left:24px;display:grid;gap:8px}#mb-inst-d .f{display:flex;justify-content:flex-end}'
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
    if (invite) { const e = invite; invite = null; try { await e.prompt(); } catch { /* already used: show the steps next time */ } return; }
    css(); let d = document.getElementById('mb-inst-d'); if (!d) { d = document.createElement('dialog'); d.id = 'mb-inst-d'; document.body.append(d); }
    d.innerHTML = `<h2>${T('Installer l’app', 'Install the app')}</h2><ol>${etapes()}</ol><div class="f"><button type="button" data-fin>${T('Compris', 'Got it')}</button></div>`;
    d.querySelector('[data-fin]').onclick = () => d.close(); d.showModal ? d.showModal() : d.setAttribute('open', '');
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-mb-installer]')) { e.preventDefault(); ouvrir(); } });
  addEventListener('appinstalled', () => document.querySelectorAll('[data-mb-installer]').forEach(b => b.remove()));
  css();
  /* buttons written in the page itself start hidden; shown here unless the app already runs installed */
  const montrer = () => { if (!installee()) document.querySelectorAll('[data-mb-installer][hidden]').forEach(b => { b.hidden = false; }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montrer); else montrer();
  window.MBInstaller = { bouton, installee, ouvrir, ios };
})();
