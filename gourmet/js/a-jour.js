/* An open tab follows the releases (owner, 27 Dec 2026: a tab opened before a fix still showed the old page hours later).
   The page knows its release (window.MB_VERSION, /api/ui.js) and asks for the live one: when the visitor comes back to the tab, and every 5 minutes
   while it is on screen. A new one = the page reloads: at once on coming back, else after 2 minutes without a touch (10 with a video playing).
   Never while something is open, typed, or the radio plays; never on the basket, order and sign-up pages, the kiosk or a page inside another;
   once per release. The basket is kept by the browser. Nothing happens in a hidden tab: its videos would start with their sound. */
(() => {
  const V = window.MB_VERSION, D = document; if (!V || self !== top || /(^|\.)kiosk\./i.test(location.hostname) || new URLSearchParams(location.search).get('kiosque') === '1' || /^\/(panier|commande|inscription)(\.html)?$/.test(location.pathname)) return;
  const MS = window.__MB_MAJ_MS || 300000, MIN = MS / 5; let vue = 0, geste = Date.now(), absent = 0; const touches = new Set();
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(e, () => { geste = Date.now(); }, { passive: true, capture: true });
  D.addEventListener('input', e => { if (e.target.matches?.('textarea,input:not([type=checkbox],[type=radio],[type=range])')) touches.add(e.target); }, true);
  const occupe = () => !!D.querySelector('dialog[open]') || !!(D.fullscreenElement || D.webkitFullscreenElement) || [...touches].some(x => x.isConnected && x.value) || [...D.querySelectorAll('audio')].some(x => !x.paused);
  const sonne = () => !!window.MB_CHANSON?.joue() || [...D.querySelectorAll('video')].some(x => !x.paused && !x.muted);
  async function voir(retour) {
    if (D.hidden || Date.now() - vue < MIN / 2) return; vue = Date.now();
    try {
      const r = await fetch('/api/version', { cache: 'no-store' }), v = r.ok ? (await r.json()).v : ''; if (!v || v === V || D.hidden || occupe()) return;
      if (!retour && Date.now() - geste < (sonne() ? 10 : 2) * MIN) return;
      if (sessionStorage.getItem('mb-maj') === v) return; sessionStorage.setItem('mb-maj', v); location.reload();
    } catch { /* offline or private window: next time */ } }
  const part = () => { absent ||= Date.now(); }, revient = () => { const loin = absent && Date.now() - absent >= MIN / 2; absent = 0; if (loin) voir(true); };
  D.addEventListener('visibilitychange', () => D.hidden ? part() : revient()); addEventListener('blur', part); addEventListener('focus', revient); addEventListener('pageshow', e => { if (e.persisted) voir(true); });
  setInterval(voir, MIN);
})();
