/* Shared by the kitchen app and the counter app: sign-in, server calls, sound, screen kept on, install. */
window.MB = (() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], APP = document.body.dataset.app, NOM = { cuisine: 'Cuisine', caisse: 'Caisse' }[APP];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), euro = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const lire = k => { try { return localStorage.getItem('mb-' + APP + '-' + k) || ''; } catch { return ''; } }, garder = (k, v) => { try { localStorage.setItem('mb-' + APP + '-' + k, v); } catch { /* private mode */ } };
  async function api(chemin, corps) {
    let r; try { r = await fetch('/api/cuisine/' + chemin, { method: corps ? 'POST' : 'GET', headers: corps ? { 'content-type': 'application/json', 'x-mb': '1' } : {}, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }); }
    catch { const e = new Error('Pas de connexion. Vérifiez le Wi-Fi.'); e.reseau = true; throw e; }
    const b = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(b.erreur || 'Le serveur ne répond pas. Réessayez.'); e.code = r.status; e.reseau = r.status >= 502; throw e; } return b;
  }
  let mt; const dire = (t, ok = true) => { const p = $('#toast'); p.textContent = t; p.className = ok ? '' : 'ko'; p.hidden = false; clearTimeout(mt); mt = setTimeout(() => { p.hidden = true; }, ok ? 3500 : 7000); };

  /* sound: browsers need one touch before any sound */
  let ctx = null; const reveiller = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; } veille(); };
  document.addEventListener('click', reveiller, true);
  const sonner = () => { if (!ctx || ctx.state !== 'running') return false; [[880, 0], [1175, .18], [1568, .36]].forEach(([f, t]) => { const o = ctx.createOscillator(), g = ctx.createGain(), d = ctx.currentTime + t; o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, d); g.gain.exponentialRampToValueAtTime(.5, d + .02); g.gain.exponentialRampToValueAtTime(.0001, d + .5); o.start(d); o.stop(d + .55); }); return true; };
  const sonPret = () => !!ctx && ctx.state === 'running';
  let verrou = null; async function veille() { if (verrou || !navigator.wakeLock || document.visibilityState !== 'visible') return; try { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } catch { verrou = null; } }
  document.addEventListener('visibilitychange', veille);

  /* install */
  let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
  const propre = /kitchenapp|-pos\./i.test(location.hostname), installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const boutonInstaller = () => installee() ? '' : '<button type="button" class="b contour" data-installer>Installer l’appli</button>';
  document.addEventListener('click', e => { if (!e.target.closest('[data-installer]')) return; if (invite) { invite.prompt(); invite = null; return; }
    dialogue(`<h2>Installer l’appli</h2>${ios() ? '<ol><li>Ouvrez cette page dans <b>Safari</b>.</li><li>Touchez <b>Partager</b> (le carré avec une flèche).</li><li>Touchez <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li></ol>' : '<ol><li>Ouvrez cette page dans <b>Chrome</b>.</li><li>Touchez le menu <b>⋮</b> en haut à droite.</li><li>Touchez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li></ol>'}<div class="fin"><button type="button" class="b plein" data-fermer>Compris</button></div>`); });
  /* installed from its own address only */
  if (propre) { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw-tablette.js').catch(() => {}); } else document.querySelector('link[rel=manifest]')?.remove();

  const D = () => $('#dlg'), dialogue = (html, large = false) => { const d = D(); d.className = large ? 'large' : ''; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; return d; }, fermer = () => D().open && D().close();
  document.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) fermer(); });

  const connexion = (apres, msg = '') => { fermer(); $('#app').innerHTML = `<main class="entree"><form id="cx"><img src="/assets/logo-fr.webp" alt="MamaBoon Gourmet" width="230"><h1>${NOM}</h1><p>Le même compte que l’administration, avec l’onglet « Commandes ».</p><label>Nom d’utilisateur<input name="nom" autocomplete="username" autocapitalize="none" required></label><label>Mot de passe<input name="motdepasse" type="password" autocomplete="current-password" required></label><p class="ko" id="cx-m" role="alert">${esc(msg)}</p><button class="b plein">Ouvrir</button>${boutonInstaller()}</form></main>`;
    $('#cx').onsubmit = async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true; try { await api('connexion', { nom: f.nom.value, motdepasse: f.motdepasse.value }); apres(); } catch (x) { $('#cx-m').textContent = x.message; b.disabled = false; } }; };
  const sortir = async apres => { try { await api('deconnexion', {}); } catch { /* the cookie goes at the next sign-in */ } connexion(apres); };
  return { $, $$, esc, euro, lire, garder, api, dire, sonner, sonPret, dialogue, fermer, connexion, sortir, boutonInstaller };
})();
