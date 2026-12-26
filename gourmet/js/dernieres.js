/* « Justin vient de commander Boon Saïgon à Antibes » (owner, 26 Dec 2026, red box): a small card on the home page, right of the decorations on
   computers, a slim strip under the radio on phones (owner, same day: small), one order after the other without end. EXEMPLES are invented, so each card says « Exemple »: never show them as real orders
   (misleading advertising). When real orders are used, keep first names only with the customer's agreement, and drop the label. */
(() => {
  if (!/^\/(index\.html)?$/.test(location.pathname) || /(^|\.)kiosk\./i.test(location.hostname) || new URLSearchParams(location.search).get('kiosque') === '1') return;
  /* first name, dish or menu (fr, en when it differs), town, picture in assets/traiteur */
  const EXEMPLES = [['Justin', 'Boon Saïgon', 'Antibes', 'boon-saigon-photo'], ['Camille', 'Phở bò', 'Sophia Antipolis', 'pho-bo'], ['Karim', ['le menu Midi Bánh mì', 'the Bánh mì lunch menu'], 'Cannes', 'banhmi-saigon'], ['Léa', ['des nems de porc', 'pork nems'], 'Antibes', 'nems'],
    ['Thomas', ['le menu Midi Cơm', 'the Cơm lunch menu'], 'Sophia Antipolis', 'com-saigon'], ['Inès', 'Bánh mì Hoï An', 'Antibes', 'banhmi-hoian'], ['Hugo', 'Boon Hanoï', 'Cannes', 'boon-hanoi-photo'], ['Linh', 'Cơm Saïgon', 'Antibes', 'com-saigon'],
    ['Sarah', ['le menu Midi Boon', 'the Boon lunch menu'], 'Sophia Antipolis', 'boon-saigon-photo'], ['Nicolas', 'Bánh mì Saïgon', 'Cannes', 'banhmi-saigon'], ['Emma', 'Boon Hanoï', 'Antibes', 'boon-hanoi-photo'], ['Paul', 'Phở bò', 'Cannes', 'pho-bo']];
  const D = document, H = D.documentElement, DUREE = 5000, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches, en = () => /^en/.test(H.lang);
  const bande = D.createElement('div'); bande.className = 'dc-bande'; const carte = D.createElement('aside'); carte.className = 'dc'; carte.hidden = true; carte.innerHTML = '<div class="dc-l"><img alt="" width="72" height="72"><p><span></span> <b></b> <span></span></p></div><small></small>';
  const [img, qui, quoi, ou, mot] = ['img', 'p span', 'p b', 'p span:last-child', 'small'].map(q => carte.querySelector(q)); let i = 0, main = false;
  function ecrire() {
    const [nom, plat, ville, photo] = EXEMPLES[i], e = en(); carte.setAttribute('aria-label', e ? 'Recent orders (examples)' : 'Commandes récentes (exemples)'); img.src = `assets/traiteur/${photo}.webp`;
    qui.textContent = e ? `${nom} just ordered` : `${nom} vient de commander`; quoi.textContent = Array.isArray(plat) ? plat[e ? 1 : 0] : plat; ou.textContent = `${e ? 'in' : 'à'} ${ville}`; mot.textContent = e ? 'Example' : 'Exemple'; }
  function suivante() {
    if (carte.hidden || main || D.hidden) return; const l = carte.firstChild, entre = () => { i = (i + 1) % EXEMPLES.length; ecrire(); new Image().src = `assets/traiteur/${EXEMPLES[(i + 1) % EXEMPLES.length][3]}.webp`; };
    if (CALME) return entre(); l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-60px)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => { entre(); l.animate([{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }; }
  /* computers: the free place right of the decorations (of the video when there are none), in the middle of it. Phones, or no room there: the slim strip above the page */
  function placer() {
    const c = D.getElementById('contenu'); if (!c) return; if (bande.nextElementSibling !== c) c.before(bande);
    const W = H.clientWidth, vis = e => e && e.getBoundingClientRect().height > 60, bijou = D.querySelector('.th-cotes:not(.th-coin) img:last-child'), film = D.querySelector('.ms-haut .ms-place'), z = vis(bijou) ? bijou : vis(film) ? film : null;
    const r = z?.getBoundingClientRect(), libre = z ? W - r.right : 0, l = Math.min(312, libre - 28), petit = W < 1000 || (!!z && l < 196); bande.classList.toggle('dc-petit', petit); carte.hidden = !petit && !z; if (petit) return carte.removeAttribute('style'); if (!z) return;
    Object.assign(carte.style, { width: l + 'px', left: Math.round(r.right + (libre - l) / 2) + 'px', top: Math.round(r.top + scrollY + r.height * (z === film ? .3 : .46)) + 'px' }); carte.classList.toggle('dc-serre', l < 270); }
  const partir = () => { ecrire(); bande.append(carte); placer(); for (const e of ['mb-place', 'resize', 'load']) addEventListener(e, placer); D.addEventListener('mb-vue', placer); if (window.ResizeObserver) new ResizeObserver(placer).observe(D.body);
    carte.onpointerenter = () => { main = true; }; carte.onpointerleave = () => { main = false; }; /* a hand on it: it waits */ new MutationObserver(ecrire).observe(H, { attributes: true, attributeFilter: ['lang'] }); setInterval(suivante, DUREE); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
})();
