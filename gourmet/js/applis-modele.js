/* Boon Factory › Studio des applis: the template of the counter, the kitchen and the pickup screen (server/studio.mjs, css/applis-carre.css).
   Each « Publier » is taken once by every device; after that, a counter may still choose another look on its own.
   ?studio=carre.jaune shows a template without keeping it (preview in the admin). */
(() => {
  const H = document.documentElement, app = document.body.dataset.app || (/retrait/.test(location.pathname) ? 'retrait' : ''), X = (window.MB_APPLIS || {})[app === 'tickets' ? 'caisse' : app] /* Tickets is the counter's other window: same template */, K = 'mb-' + app + '-', L = k => { try { return localStorage.getItem(K + k) || ''; } catch { return ''; } }, G = (k, v) => { try { localStorage.setItem(K + k, v); } catch { /* private mode */ } };
  const q = /^(boonos|carre)(?:\.(#?[0-9a-f]{6}))?$/i.exec(new URLSearchParams(location.search).get('studio') || ''), couleur = c => { if (/^#[0-9a-f]{6}$/i.test(c || '')) H.style.setProperty('--lime', c); };
  if (q) { window.MB_LOOK = q[1]; H.dataset.modele = q[1]; if (q[2]) couleur('#' + q[2].replace('#', '')); return; }
  if (!X) return; if (L('look-le') !== X.le) { G('look', X.modele); G('look-le', X.le); } H.dataset.modele = app === 'caisse' ? L('look') || X.modele : X.modele; couleur(X.accent);
})();
