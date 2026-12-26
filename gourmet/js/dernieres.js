/* « Justin vient de commander Boon Saïgon à Antibes » (owner, 26 Dec 2026, red box): a small card on the home page, on the left of the screen above
   the snow slider on computers (owner, same day, arrow: it was on the right), a slim strip under the radio on phones (owner, same day: small), one order after the other without end. EXEMPLES are invented, so each card says « Exemple »: never show them as real orders
   (misleading advertising). Admin › Site web › Site has the switch to the real orders
   (server/dernieres.mjs): no label then, « Un client », and words that fit their age; no real order yet = no card. */
(() => {
  if (!/^\/(index\.html)?$/.test(location.pathname) || /(^|\.)kiosk\./i.test(location.hostname) || new URLSearchParams(location.search).get('kiosque') === '1') return;
  /* first name, dish or menu (fr, en when it differs), town, picture in assets/traiteur */
  const EXEMPLES = [['Justin', 'Boon Saïgon', 'Antibes', 'boon-saigon-photo'], ['Camille', 'Phở bò', 'Sophia Antipolis', 'pho-bo'], ['Karim', ['le menu Midi Bánh mì', 'the Bánh mì lunch menu'], 'Cannes', 'banhmi-saigon'], ['Léa', ['des nems de porc', 'pork nems'], 'Antibes', 'nems'],
    ['Thomas', ['le menu Midi Cơm', 'the Cơm lunch menu'], 'Sophia Antipolis', 'com-saigon'], ['Inès', 'Bánh mì Hoï An', 'Antibes', 'banhmi-hoian'], ['Hugo', 'Boon Hanoï', 'Cannes', 'boon-hanoi-photo'], ['Linh', 'Cơm Saïgon', 'Antibes', 'com-saigon'],
    ['Sarah', ['le menu Midi Boon', 'the Boon lunch menu'], 'Sophia Antipolis', 'boon-saigon-photo'], ['Nicolas', 'Bánh mì Saïgon', 'Cannes', 'banhmi-saigon'], ['Emma', 'Boon Hanoï', 'Antibes', 'boon-hanoi-photo'], ['Paul', 'Phở bò', 'Cannes', 'pho-bo']];
  const D = document, H = D.documentElement, DUREE = 5000, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches, en = () => /^en/.test(H.lang);
  const bande = D.createElement('div'); bande.className = 'dc-bande'; const carte = D.createElement('aside'); carte.className = 'dc'; carte.hidden = true; carte.innerHTML = '<div class="dc-l"><img alt="" width="72" height="72"><p><span></span> <b></b> <span></span></p></div><small></small>';
  const [img, qui, quoi, ou, mot] = ['img', 'p span', 'p b', 'p span:last-child', 'small'].map(q => carte.querySelector(q)); let i = 0, main = false, LISTE = [];
  /* real orders: the dish's own photo, or Mama */
  const photoDe = x => x.photo || (typeof PHOTOS_REELLES !== 'undefined' && PHOTOS_REELLES.includes(x.id) ? `assets/carte-photo/${x.id}.webp` : 'assets/app-mascotte.png'), VERBE = { instant: ['Un client vient de commander', 'A customer just ordered'], jour: ['Un client a commandé aujourd’hui', 'A customer ordered today'], hier: ['Un client a commandé hier', 'A customer ordered yesterday'], semaine: ['Un client a commandé cette semaine', 'A customer ordered this week'] };
  const vue = (x, e) => Array.isArray(x) ? { qui: e ? `${x[0]} just ordered` : `${x[0]} vient de commander`, plat: Array.isArray(x[1]) ? x[1][e ? 1 : 0] : x[1], ville: x[2], photo: `assets/traiteur/${x[3]}.webp` } : { qui: (VERBE[x.quand] || VERBE.semaine)[e ? 1 : 0], plat: x.plat, ville: x.ville, photo: photoDe(x) };
  async function charger() { try { const r = await fetch('/api/v2/dernieres'); if (!r.ok) return; const d = await r.json(), l = d.cache ? [] : d.reel ? d.liste : EXEMPLES; if (d.reel !== charger.reel || JSON.stringify(l) !== JSON.stringify(LISTE)) { charger.reel = d.reel; LISTE = l; i = 0; mot.hidden = d.reel; ecrire(); placer(); } } catch { /* offline: as it was */ } }
  function ecrire() {
    if (!LISTE.length) return; const e = en(), { qui: q, plat, ville, photo } = vue(LISTE[i], e), ex = !charger.reel; carte.setAttribute('aria-label', (e ? 'Recent orders' : 'Commandes récentes') + (ex ? e ? ' (examples)' : ' (exemples)' : '')); if (img.getAttribute('src') !== photo) img.src = photo;
    qui.textContent = q; quoi.textContent = plat; ou.textContent = `${e ? 'in' : 'à'} ${ville}`; mot.textContent = e ? 'Example' : 'Exemple'; }
  function suivante() {
    if (carte.hidden || main || D.hidden || LISTE.length < 2) return; const l = carte.firstChild, entre = () => { i = (i + 1) % LISTE.length; ecrire(); new Image().src = vue(LISTE[(i + 1) % LISTE.length]).photo; };
    if (CALME) return entre(); l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-60px)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => { entre(); l.animate([{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }; }
  /* computers: bottom left corner, in the margin beside the panel (.dc-coin). Margin too narrow: left of the decorations (of the video when there are none), above the panel.
     Phones, or no room there either: the slim strip above the page. In the corner it makes way for the footer */
  function placer() { caser(); dispatchEvent(new Event('mb-carte')); /* js/bonshommes.js */ }
  function caser() {
    const c = D.getElementById('contenu'); if (!c) return; if (bande.nextElementSibling !== c) c.before(bande); bande.hidden = !LISTE.length; if (bande.hidden) return;
    const W = H.clientWidth, r = e => { const q = e?.getBoundingClientRect(); return q && q.height > 60 ? q : null; }, film = r(D.querySelector('.ms-haut .ms-place')), haut = r(D.querySelector('.ms-haut')), bijou = r(D.querySelector('.th-cotes:not(.th-coin) img')), bloc = haut || r(D.querySelector('.v2-une:not(.th-hors),.th-diapo:not(.th-hors),#intro-v3')), z = bijou || film;
    const marge = bloc ? bloc.left : 0, coin = W >= 1000 && marge >= 226, libre = z ? z.left : 0, cote = W >= 1000 && !coin && !!haut && libre >= 224, petit = W < 1000 || (!!bloc && !coin && !cote); bande.classList.toggle('dc-petit', petit); carte.classList.toggle('dc-coin', coin); carte.hidden = !petit && !coin && !cote; if (petit || carte.hidden) return carte.removeAttribute('style');
    const l = coin ? Math.min(268, marge - 30) : Math.min(300, libre - 28); carte.classList.toggle('dc-serre', l < 270); carte.style.cssText = `width:${l}px;left:16px`; if (cote) carte.style.top = Math.round(haut.bottom + scrollY - carte.offsetHeight - 24) + 'px'; pied(); }
  function pied() { const f = D.querySelector('footer'); carte.classList.toggle('dc-loin', carte.classList.contains('dc-coin') && !!f && f.getBoundingClientRect().top < innerHeight); }
  const partir = () => { bande.append(carte); placer(); charger(); setInterval(() => { if (!D.hidden) charger(); }, 60000); for (const e of ['mb-place', 'resize', 'load']) addEventListener(e, placer); D.addEventListener('mb-vue', placer); addEventListener('scroll', pied, { passive: true }); if (window.ResizeObserver) new ResizeObserver(placer).observe(D.body);
    carte.onpointerenter = () => { main = true; }; carte.onpointerleave = () => { main = false; }; /* a hand on it: it waits */ new MutationObserver(ecrire).observe(H, { attributes: true, attributeFilter: ['lang'] }); setInterval(suivante, DUREE); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
})();
