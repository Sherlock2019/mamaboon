/* A little train since 2 Jan 2027 (owner: « attach the 2 brothers' sledge just behind the cart, then the kids' sledge attached behind them »): in calculer, the first sledge (E) is the brothers', pulled by the rope; the children (E2) go
   exactly where the brothers went, one rope further back. Everything said below about « the sledge » is true of both: each one bumps into the snowman in its turn.
   Mamaboon's cart tows the children's sledge across the top of the home page (owner, 1 Jan 2027, red arrows: « make the 2 kids slide across the screen, bump into the snowman, slide back in loop », « make MamaBoon kart tow the sledge »).
   One loop: from the children's place along the snow of the green panel; she turns up over the snowman while the sledge glides on and bumps into him (snow, he wobbles); the rope tightens and she brings them
   home over the video; she turns above them and starts again. Every theme, computers, at the top of the page only: once the page scrolls the children are back in their corner (js/bonshommes.js) and she flies her
   usual way (js/theme.js, which calls plan, lancer and finir). Everything is worked out before each start, as two lists of positions, one every 40 ms; only the rope and the snow are drawn on the way. */
window.MBLuge = (() => {
  const D = document, H = D.documentElement, PAS = .04, borne = (a, x, b) => Math.max(a, Math.min(b, x)), doux = x => { x = borne(0, x, 1); return x * x * (3 - 2 * x); };
  let marche = null;

  /** Where everything stands, or null when there is no room, no figures, or the page has been scrolled. */
  function plan(enRoute, l) {
    const T = window.MB_THEME, F = window.mbFigures?.(); if (!T || T.luge === false || window.MB_UI4 /* the backup version stays as it was */ || !F || H.clientWidth < 1000) return null;
    const r = s => { const e = [...D.querySelectorAll(s)].find(x => x.offsetHeight), q = e?.getBoundingClientRect(); return q && { l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY }; }, film = r('.ms-haut .ms-cadre'), P = r('.th-diapo:not(.th-hors),.v2-une:not(.th-hors),#intro-v3:not(.th-hors)'), menu = r('.v2-nav,#menu'); if (!film || !P) return null;
    const { S, K } = F, pied = Math.max(S.b, K.b); if (scrollY > (enRoute ? borne(4, P.t - pied - 1, 60) : 4)) return null;
    const corde = Math.max(40, l * .28), G = l * .42 + corde + (K.r - K.l) * .44; if ((K.l + K.r) / 2 - G - S.r - 1.5 * l < 180) return null;
    const W = H.clientWidth, cle = [W, innerHeight, l, S.l, S.r, S.t, S.b, K.l, K.r, K.t, K.b, P.t].map(x => Math.round(x / 6)).join();
    return { cle, W, B: innerHeight, l, S, K, film, P, haut: menu ? menu.b : 0, corde, G }; }

  /* a smooth line through the points, closed, cut into equal steps */
  function boucle(Q) {
    const n = Q.length, fin = []; for (let i = 0; i < n; i++) { const p = [-1, 0, 1, 2].map(k => Q[(i + k + n) % n]), t = [0]; for (let k = 1; k < 4; k++) t.push(t[k - 1] + Math.max(1, Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))));
      const m = (a, b, ta, tb, x) => [0, 1].map(q => (a[q] * (tb - x) + b[q] * (x - ta)) / (tb - ta)); for (let s = 0; s < 40; s++) { const x = t[1] + (t[2] - t[1]) * s / 40, a = m(p[0], p[1], t[0], t[1], x), b = m(p[1], p[2], t[1], t[2], x), c = m(p[2], p[3], t[2], t[3], x), d = m(a, b, t[0], t[2], x), e = m(b, c, t[1], t[3], x); fin.push([...m(d, e, t[1], t[2], x), i + s / 40]); } }
    fin.push([...fin[0].slice(0, 2), n]); const long = [0]; for (let j = 1; j < fin.length; j++) long.push(long[j - 1] + Math.hypot(fin[j][0] - fin[j - 1][0], fin[j][1] - fin[j - 1][1]));
    let j = 0; return { long: long.at(-1), en: s => { if (s < long[j]) j = 0; while (j < fin.length - 2 && long[j + 1] < s) j++; const t = borne(0, (s - long[j]) / (long[j + 1] - long[j] || 1), 1); return [0, 1, 2].map(q => fin[j][q] + (fin[j + 1][q] - fin[j][q]) * t); } }; }
  /* y for each x, through a few points, without a corner */
  const courbe = Q => { const n = Q.length, p = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }); return x => { x = borne(Q[0][0], x, Q[n - 1][0]); let i = 0; while (i < n - 2 && Q[i + 1][0] < x) i++; const [x0, y0] = Q[i], [x1, y1] = Q[i + 1], e = x1 - x0, t = (x - x0) / e, u = 1 - t; return y0 * u * u * (1 + 2 * t) + p[i] * e * t * u * u + y1 * t * t * (1 + 2 * u) - p[i + 1] * e * t * t * u; }; };

  function calculer(Z, lent = .7) {
    const { W, B, l, S, K, film, P, haut, corde, G } = Z, hc = l * .45, kw = K.r - K.l, kh = K.b - K.t, kx = (K.l + K.r) / 2, sw = S.r - S.l, sh = S.b - S.t, yh = Math.max(haut, film.t - 40) + hc / 2 + 10, fh = film.b - film.t;
    const choc = S.r - sw * .1 + kw * .46, repos = choc + kw * .2, arete = Math.max(K.b, S.b, Math.min(P.t + 7, B - 36 /* low screens: above the edge, the buffalo's legs too */)), g0 = Math.max(repos + kw * .35, P.l + kw * .3), d0 = Math.min(kx - kw * .6, P.r - kw * .1);
    /* the sledge's runners: along the top of the panel on the way to him, over the video on the way home */
    const aller = x => x >= d0 ? K.b + (arete - K.b) * doux((kx - x) / (kx - d0)) : x >= g0 ? arete : S.b + (arete - S.b) * doux((x - choc) / (g0 - choc));
    const retour = courbe([[repos, S.b], [repos + (film.l - repos) * .5, Math.max(yh + kh * .5, film.t + fh * .34 + kh * .4)], [film.l + (film.r - film.l) * .35, film.t + fh * .5 + kh * .4], [film.r, film.t + fh * .58 + kh * .4], [(film.r + kx) / 2, Math.max(film.t + fh * .7 + kh * .3, K.b - kh * .35)], [kx, K.b]]);
    /* Mamaboon: q = index of the point where each part of the way starts */
    const Q = [], va = (x, y) => Q.push([borne(l / 2 + 6, x, W - l / 2 - 6), Math.max(yh, y)]), bas = x => aller(x) - Math.max(kh * .5, hc * .62), xs = kx - G, xt = S.r + l * 1.05;
    for (let i = 0; i <= 4; i++) { const x = xs + (xt - xs) * i / 4; va(x, bas(x)); } const q1 = Q.length - 1;
    va(S.r + l * .42, S.t + sh * .36); va(S.r - sw * .12, S.t - sh * .02); /* ht: beside the bigger video (2 Jan 2027) she climbs no higher above them than the rope allows */ const ht = (y, t, k) => Math.max(y, t - l * k); va(S.r + l * .2, ht(Math.min(S.t - hc * .75, yh + 24), S.t, .55)); va(S.r + l * .95, ht(Math.min(S.t - hc * .3, yh + 40), S.t, .45)); const q2 = Q.length - 1;
    const dessus = x => retour(x) - kh * .55, x2 = S.r + l * 1.7, x3 = K.l - l * .75; for (let i = 0; i <= 3; i++) { const x = x2 + (x3 - x2) * i / 3; va(x, dessus(x)); } const q3 = Q.length - 1;
    va(K.l + kw * .25, K.t + kh * .1); va(K.r - kw * .05, K.t - hc * .35); va(kx + kw * .05, ht(Math.min(K.t - hc * .9, yh + 14), K.t, .6)); va(K.l - l * .3, ht(Math.min(K.t - hc * .55, yh + 46), K.t, .45)); va(xs - l * .02, K.t + kh * .12);
    const L = boucle(Q), V = borne(150, W * .135, 290), n = Q.length, allure = q => q < q1 ? .55 + .45 * doux(q / .8) : q < q2 ? .92 : q < q3 ? 1 : lent + (1 - lent) * (q < q3 + 1 ? 1 - doux(q - q3) : 0) - (lent - .45) * doux(q - n + 1.5);
    const C = []; for (let s = 0; s < L.long;) { const [x, y, q] = L.en(s); C.push([borne(l / 2 - 6, x, W - l / 2 + 6) /* the smooth line may swing out past its points: never off the screen */, y, q]); s += V * Math.max(.3, allure(q)) * PAS; } const N = C.length;

    /* the sledge, moment by moment: it follows at the end of the rope, glides when she turns, bounces, and stops at home */
    const E = []; let x = kx, v = 0, phase = 0, tp = 0, iChoc = 0, x0 = 0, v0 = 0, duree = 0;
    for (let i = 0; i < N; i++) { const [cx, , q] = C[i], vc = i ? (cx - C[i - 1][0]) / PAS : 0; let y, face = 1, sec = 0; tp += PAS;
      if (phase === 0) { const but = cx + G; if (q < q1 + .6 && x > but) v += (14 * (but - x) - 7 * (v - Math.min(0, vc))) * PAS; else v = q < q1 + .6 ? v * .985 : Math.min(-170, v * .998); x += v * PAS; if (x <= choc) { x = choc; phase = 1; tp = 0; iChoc = i; } y = aller(x); }
      else if (phase === 1) { const u = Math.min(1, tp / .95); x = choc + (repos - choc) * (1 - (1 - u) ** 2); y = S.b + (aller(repos) - S.b) * 0 - kh * .17 * Math.abs(Math.sin(u * 6.283)) * (1 - u); sec = 11 * Math.sin(u * 9.42) * (1 - u); if (u === 1 && q > q2 - 1 && cx - x > G * .8) { phase = 2; tp = 0; v = 0; } }
      else if (phase === 2) { const but = cx - G; face = 1 - 2 * doux(tp / .55); if (x < but) v += (11 * (but - x) - 6 * (v - Math.max(0, vc))) * PAS; else v *= .99; v = Math.max(0, v); x = Math.max(repos, x + v * PAS); y = retour(x); if (cx >= K.l - l * .2 || q > q3 + .6) { phase = 3; tp = 0; x0 = x; v0 = Math.max(120, v); duree = borne(.9, 2 * (kx - x) / v0, 4); } }
      else if (phase === 3) { const u = Math.min(1, tp / duree), e = kx - x0; x = x0 + v0 * duree * u * (1 - u) ** 2 + e * u * u * (3 - 2 * u); face = -1; y = retour(x); if (u === 1) { phase = 4; tp = 0; } }
      else { x = kx; y = K.b; face = -1 + 2 * doux((tp - .25) / .7); }
      E.push([x, y, face, sec]); }
    /* not home in time, or not yet turned round: she takes her time above them */
    if ((phase !== 4 || tp < 1) && lent > .25) return calculer(Z, lent - .1); if (phase !== 4) return null;

    const tour = i => (i + N) % N, corde2 = Math.max(24, kw * .2), D2 = kw * .83 + corde2;
    /* the children: on the brothers' track, D2 further back; they turn round when their own way turns */
    const A = [0]; for (let i = 1; i <= N; i++) A.push(A[i - 1] + Math.hypot(E[i % N][0] - E[i - 1][0], E[i % N][1] - E[i - 1][1])); const LT = A[N], J = []; let j0 = 0;
    for (let i = 0; i < N; i++) { const s = (A[i] - D2 + LT) % LT; if (s < A[j0]) j0 = 0; while (j0 < N - 1 && A[j0 + 1] <= s) j0++; J.push(j0 + borne(0, (s - A[j0]) / (A[j0 + 1] - A[j0] || 1), 1)); }
    const sens0 = J.map(j => E[tour(Math.floor(j))][2] > 0 ? 1 : -1); let coins = sens0.map((c, i) => c > 0 || [1, 2, 3, 4, 5, 6, 7, 8].some(q => sens0[tour(i - q)] > 0 || (sens0[tour(i + q)] > 0)) ? 1 : -1); /* they face her side a little sooner at home, and a little later at the snowman: first the bump, then the turn, and the rope never pulls across them */
    for (let k = 0; k < 2; k++) coins = coins.map((_, i) => { let f = 0; for (let q = -4; q <= 4; q++) f += coins[tour(i + q)]; return f / 9; });
    const iChoc2 = J.findIndex((j, i) => j >= iChoc && i && J[i - 1] < iChoc), E2 = J.map((j, i) => { const a = E[tour(Math.floor(j))], b = E[tour(Math.floor(j) + 1)], t = j % 1, u = (i - iChoc2) * PAS / .95; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, coins[i], iChoc2 >= 0 && u >= 0 && u < 1 ? 11 * Math.sin(u * 9.42) * (1 - u) : 0]; }); if (iChoc2 < 0) return null;
    const pente = (E, i, ic) => { let p = 0; for (let k = -6; k <= 6; k++) { const A = E[tour(i + k - 2)], Z2 = E[tour(i + k + 2)], dx = Z2[0] - A[0]; p += Math.abs(dx) > 2 ? borne(-32, Math.atan((Z2[1] - A[1]) / dx) * 57.3, 32) : 0; } return i > ic && i < ic + 30 ? E[i][3] : p / 13 * .8 + E[i][3]; };
    /* slopes, sides and the two ends of each rope */
    const R = Math.max(3, Math.round(l * .3 / (V * PAS))), sens = []; let cote = -1; for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { const a = C[tour(i - 2)], b = C[tour(i + 2)], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs(b[0] - a[0]) / g > .35) cote = Math.sign(b[0] - a[0]); sens[i] = [cote, (b[1] - a[1]) / g]; }
    const M = C.map(([cx, cy], i) => { let f = 0, u = 0; for (let k = -R; k <= R; k++) { f += sens[tour(i + k)][0]; u += sens[tour(i + k)][1]; } f /= 2 * R + 1; u /= 2 * R + 1; const a = f * borne(-52, Math.asin(borne(-1, u, 1)) * 57.3, 52) * .8, [ex, ey, face] = E[i], p = pente(E, i, iChoc), [fx, fy, face2] = E2[i], p2 = pente(E2, i, iChoc2), pose = (x, y, p, f) => `translate(${(x - kx).toFixed(1)}px,${(y - K.b).toFixed(1)}px) perspective(900px) rotate(${p.toFixed(1)}deg) rotateY(${(90 - 90 * f).toFixed(1)}deg)`;
      const t = (x, y, d) => { const r = d / 57.3; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; }, c = t(-.42 * l * Math.sin(f * 1.5708), hc * .24, a), e = t(-.43 * kw * face, -.15 * kh, p), q = t(.4 * kw * face, -.13 * kh, p), h = t(-.43 * kw * face2, -.15 * kh, p2);
      return { v: `translate(${(cx - l / 2).toFixed(1)}px,${(cy - hc / 2).toFixed(1)}px) perspective(900px) rotate(${a.toFixed(1)}deg) rotateY(${(90 - 90 * f).toFixed(1)}deg)`, f: pose(ex, ey, p, face), ph: `scaleX(${face < 0 ? -1 : 1})` /* their photo is never seen back to front */, d: pose(fx, fy, p2, face2), a: [cx + c[0], cy + c[1]], b: [ex + e[0], ey + e[1]], a2: [ex + q[0], ey + q[1]], b2: [fx + h[0], fy + h[1]], x: ex, y: ey, x2: fx, y2: fy }; });
    /* the loop starts when the children are in their own place */ let r = 0; E2.forEach((e, i) => { if (Math.hypot(e[0] - kx, e[1] - K.b) < Math.hypot(E2[r][0] - kx, E2[r][1] - K.b) - .01) r = i; }); M.push(...M.splice(0, r)); const chocs = [iChoc, iChoc2].map(i => tour(i - r));
    return { M, N, chocs, duree: N * PAS * 1000, kw, kh, corde, corde2, S }; }

  /** Starts the loop; what comes back is used by js/theme.js like a single animation. */
  function lancer(Z, v, ciel) {
    const F = window.mbFigures(), c = calculer(Z); if (!c) return null; const { M, N } = c, { d, g, freres } = F, { K } = Z, opt = { duration: c.duree, iterations: Infinity }; v.style.width = Z.l + 'px';
    const svg = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'th-corde'); svg.innerHTML = '<path/>'.repeat(4); ciel.prepend(svg); d.classList.add('bn-tire'); const w = D.createElement('div'), bal = D.createElement('span'); w.className = 'lg2-tire'; w.style.cssText = `left:${K.l}px;top:${K.t}px;width:${c.kw}px;height:${c.kh}px`; w.append(bal); for (const s of freres) { s.hidden = false; bal.append(s); } ciel.insertBefore(d, v); ciel.insertBefore(w, v);
    const A = [v.animate([...M, M[0]].map(m => ({ transform: m.v })), opt), d.animate([...M, M[0]].map(m => ({ transform: m.d })), opt), w.animate([...M, M[0]].map(m => ({ transform: m.f })), opt), freres[1].animate([...M, M[0]].map(m => ({ transform: m.ph })), opt)], an = { get effect() { return A[0].effect; }, get playState() { return A[0].playState; }, get playbackRate() { return A[0].playbackRate; }, set playbackRate(x) { const t = A[0].currentTime; for (const a of A) { a.playbackRate = x; a.currentTime = t; } }, get currentTime() { return A[0].currentTime; }, set currentTime(x) { for (const a of A) a.currentTime = x; }, pause() { A.forEach(a => a.pause()); }, play() { A.forEach(a => a.play()); for (const a of A) a.currentTime = A[0].currentTime; }, cancel() { A.forEach(a => a.cancel()); } };
    marche = { d, c: F.c, svg, w, freres, garer: F.garer, image: 0, avant: 0, neige: 0 }; const traits = svg.children;
    const flocon = (x, y, dx, dy, t, ms) => { const e = D.createElement('i'); e.className = 'th-poudre'; e.style.cssText = `left:${x - t / 2}px;top:${y - t / 2}px;width:${t}px;height:${t}px`; ciel.append(e); e.animate([{ transform: 'scale(.5)', opacity: .95 }, { transform: `translate(${dx}px,${dy}px) scale(1.15)`, opacity: .9, offset: .45 }, { transform: `translate(${dx * 1.35}px,${dy + 46}px) scale(.4)`, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => e.remove(); };
    /* the bump: snow flies, he rocks back and forth and comes to rest */
    const boum = () => { const x = c.S.r - (c.S.r - c.S.l) * .14, y = c.S.b - (c.S.b - c.S.t) * .22; for (let i = 0; i < 22; i++) { const a = -Math.PI * (.08 + .84 * Math.random()), f = 34 + Math.random() * 92; flocon(x, y, Math.cos(a) * f, Math.sin(a) * f, 7 + Math.random() * 13, 850 + Math.random() * 500); }
      g.firstElementChild.animate([0, -11, 8, -5.5, 3.4, -1.6, 0].map(r => ({ transform: `rotate(${r}deg)`, easing: 'ease-in-out' })), { duration: 1500, composite: 'add' }); window.MBLuge.chocs++; };
    const dessiner = () => { if (!marche || marche.svg !== svg) return; marche.image = requestAnimationFrame(dessiner); if (D.hidden) return; const p = (A[0].effect.getComputedTiming().progress || 0) * N, i = Math.floor(p) % N, j = (i + 1) % N, t = p - Math.floor(p), m = M[i], n = M[j], k = (a, b) => a + (b - a) * t;
      [['a', 'b', c.corde], ['a2', 'b2', c.corde2]].forEach(([A1, B1, lc], q) => { const [ax, ay, bx, by] = [k(m[A1][0], n[A1][0]), k(m[A1][1], n[A1][1]), k(m[B1][0], n[B1][0]), k(m[B1][1], n[B1][1])], ecart = Math.hypot(ax - bx, ay - by), long = lc * 1.3, mou = ecart < long ? Math.min(70, Math.sqrt(long * long - ecart * ecart) * .7) : 2, tr = `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2 + mou).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`; traits[2 * q].setAttribute('d', tr); traits[2 * q + 1].setAttribute('d', tr); });
      for (const x of c.chocs) if (marche.avant <= x && i > x && i - marche.avant < 25) boum(); marche.avant = i;
      /* powder behind the runners */ const [X, Y] = marche.tour2 ? ['x', 'y'] : ['x2', 'y2'], vx = (n[X] - m[X]) / PAS, h = performance.now(); if (Math.abs(vx) > 60 && h - marche.neige > 55) { marche.neige = h; marche.tour2 = !marche.tour2; const s = Math.sign(vx); flocon(k(m[X], n[X]) - s * c.kw * (.3 + Math.random() * .2), k(m[Y], n[Y]) - 4 - Math.random() * 8, -s * (14 + Math.random() * 30), -6 - Math.random() * 20, 5 + Math.random() * 9, 600 + Math.random() * 400); } };
    dessiner(); return an; }

  /** The children are put back in their corner. */
  function finir() { if (!marche) return; const { d, c, image, w, freres, garer } = marche; cancelAnimationFrame(image); marche.svg.remove(); D.body.append(...freres); w.remove(); marche = null; garer(); /* the brothers wait beside the panel again */ d.classList.remove('bn-tire'); c.append(d); d.animate([{ opacity: 0 }, { opacity: 1 }], 450); }
  return { plan, lancer, finir, calculer, chocs: 0 };
})();
