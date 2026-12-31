/* Basket of a demonstration website (Boon POS Factory, server/solution.mjs). It adds up and shows; it sends nothing anywhere. */
(() => {
  const P = document.getElementById('panier'); if (!P) return; const L = new Map(), ul = P.querySelector('ul'), ok = P.querySelector('.btn'), fin = P.querySelector('.fi'), eur = c => (c / 100).toLocaleString(document.body.dataset.l, { style: 'currency', currency: 'EUR' });
  const bouton = (t, nom, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', nom); b.onclick = f; return b; };
  const changer = (n, c, k) => { const q = (L.get(n)?.q || 0) + k; if (q > 0) L.set(n, { c, q }); else L.delete(n); fin.textContent = ''; dessiner(); };
  function dessiner() { ul.textContent = ''; let t = 0; for (const [n, { c, q }] of L) { t += c * q; const li = document.createElement('li'), s = document.createElement('span'); s.textContent = q + ' × ' + n; li.append(bouton('−', P.dataset.moins + ' ' + n, () => changer(n, c, -1)), s, eur(c * q)); ul.append(li); } P.querySelector('.vd').hidden = L.size > 0; ok.hidden = !L.size; P.querySelector('.tn').textContent = eur(t); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) return changer(b.dataset.n, +b.dataset.c, 1); const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' }); } });
  ok.onclick = () => { L.clear(); dessiner(); fin.textContent = P.dataset.fin; };
})();
