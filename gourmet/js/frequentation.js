/* MamaBoon — admin "Site": website audience and click heatmap (cookie-free, no IP stored).
   The heatmap loads the live page in a same-origin frame and paints the clicks inside it. */
(() => {
  const A = () => window.MB_ADMIN;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const nbf = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const duree = s => s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')}`;
  const PER = [['1', 'Aujourd’hui'], ['7', '7 jours'], ['30', '30 jours'], ['90', '90 jours'], ['365', '12 mois']];
  const NOMS = { '/index.html': 'Accueil (MamaBoon Traiteur)', '/market.html': 'MamaBoon Market', '/recettes.html': 'Idées de Recettes', '/boutiques.html': 'Où nous trouver', '/panier.html': 'Panier', '/epicerie.html': 'Épicerie', '/produit.html': 'Fiche produit', '/culture.html': 'Notre histoire', '/inscription.html': 'Inscription', '/commande.html': 'Suivi de commande' };
  const nomPage = p => NOMS[p] ? `${NOMS[p]} (${p})` : p;
  /* fixed colour per origin (validated categorical palette; every bar also carries its label and value) */
  const coulSrc = k => ({ google: '#257de0', direct: '#8c8c8c', instagram: '#ee7fac', facebook: '#6a4ce2', 'mamaboon.fr': '#f47230' })[k] || (/^qr/.test(k) ? '#f2a600' : '#00b894');
  const coulDev = k => ({ mobile: '#f47230', ordinateur: '#257de0', tablette: '#00b894' })[k] || '#8c8c8c';
  const mix = (a, b, t) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - t) + parseInt(b.slice(1 + i, 3 + i), 16) * t).toString(16).padStart(2, '0')).join('');
  const bleu = t => mix('#84b9f3', '#0e3d7e', t);
  const S = { jours: '30', demo: false, data: null, page: '/index.html', dev: 'ordinateur', zone: 'europe' };
  /* visitor map (owner, 3 Dec 2026): countries from the browser time zone, outlines from Natural Earth (public domain), drawn as SVG */
  const nomsPays = (() => { try { return new Intl.DisplayNames(['fr'], { type: 'region' }); } catch { return null; } })();
  const nomPays = k => { if (k === '?') return 'Pays inconnu'; try { return (nomsPays && nomsPays.of(k)) || MONDE?.pays[k]?.n || k; } catch { return MONDE?.pays[k]?.n || k; } };
  const nomSrc = k => k === 'direct' ? 'accès direct' : k;
  let MONDE = null;
  const ZONES = { europe: '455 70 160 100', monde: '0 20 1000 400' };
  async function carteMonde(d) {
    const z = $('#f-carte'); if (!z) return;
    try { MONDE = MONDE || await (await fetch('assets/carte-monde.json')).json(); } catch { z.innerHTML = '<p class="aide">Carte indisponible.</p>'; return; }
    const n = Object.fromEntries((d.pays || []).map(x => [x.k, x.n])), max = Math.max(1, ...Object.values(n));
    z.innerHTML = `<svg viewBox="${ZONES[S.zone]}" role="img" aria-label="Carte des visiteurs par pays">${Object.entries(MONDE.pays).map(([k, p]) => { const v = n[k] || 0; return `<path d="${p.d}" fill="${v ? bleu(Math.log(1 + v) / Math.log(1 + max)) : '#dfe6d7'}"${v ? ' class="f-vu"' : ''}><title>${esc(nomPays(k))} : ${v} visite${v > 1 ? 's' : ''}</title></path>`; }).join('')}</svg>`;
  }
  function exclusions(d) {
    const z = $('#f-exclus'); if (!z) return; const l = d.exclus || [], moi = l.some(x => x.moi);
    if (d.demo) { z.innerHTML = ''; return; }
    z.innerHTML = `<span>✓ Cet appareil n’est pas compté, même déconnecté. Pour vos autres appareils, connectez-vous une fois au back office depuis chacun (téléphone : 3 touches rapides sur le logo du site).${moi ? ' Votre adresse internet n’est pas comptée non plus.' : ''}</span>
      ${moi ? '' : '<button type="button" id="f-moi">Ne plus compter mon adresse</button>'}${l.length ? ` <small>${l.length} adresse(s) exclue(s) : ${l.map(x => `ajoutée le ${x.le.split('-').reverse().join('/')}${x.moi ? ' (la vôtre)' : ''} <button type="button" class="lien" data-ex="${esc(x.id)}">retirer</button>`).join(' · ')}</small>` : ''}
      <button type="button" class="lien" id="f-effacer">Effacer les visites enregistrées</button>`;
    const maj = r => { S.data.exclus = r.exclus; exclusions(S.data); };
    if ($('#f-moi')) $('#f-moi').onclick = A().action(async () => { maj(await A().api('suivi/exclus', { action: 'ajouter' })); A().dire('Votre adresse n’est plus comptée. Elle peut changer (box, 4G) : refaites-le si besoin.'); });
    $$('[data-ex]').forEach(b => { b.onclick = A().action(async () => maj(await A().api('suivi/exclus', { action: 'retirer', id: b.dataset.ex }))); });
    $('#f-effacer').onclick = A().action(async () => { if (!confirm('Effacer toutes les visites et tous les clics enregistrés jusqu’ici ? Cette action est définitive.')) return; await A().api('suivi/exclus', { action: 'effacer' }); await charger(); dessiner(); A().dire('Visites effacées.'); });
  }
  const LAYOUTS = { ordinateur: { w: 1366, devs: ['ordinateur', 'tablette'], nom: 'Ordinateur' }, mobile: { w: 390, devs: ['mobile'], nom: 'Mobile' } };
  const HAUT = 680, RES = 0.5, RAYON = 40;
  const STOPS = [[0, [255, 237, 160]], [0.35, [254, 178, 76]], [0.7, [240, 59, 32]], [1, [128, 0, 38]]];
  const teinte = t => { for (let i = 1; i < STOPS.length; i++) { const [t1, c1] = STOPS[i], [t0, c0] = STOPS[i - 1]; if (t <= t1) { const k = (t - t0) / (t1 - t0); return [0, 1, 2].map(j => Math.round(c0[j] + (c1[j] - c0[j]) * k)); } } return STOPS.at(-1)[1]; };
  const PAL = Array.from({ length: 256 }, (_, i) => teinte(i / 255));

  /* ── demo report: invented, labelled, never mixed with real data ── */
  const demo = () => {
    let g = 4242 + Number(S.jours); const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647, n = Number(S.jours), parJour = {};
    const t = new Date(); for (let i = 0; i < n; i++) { const d = new Date(+t - i * 864e5), w = d.getDay(); parJour[d.toISOString().slice(0, 10)] = Math.round((w === 0 ? 70 : w === 6 ? 150 : 190) * (0.8 + rnd() * 0.4)); }
    const v = Object.values(parJour).reduce((a, b) => a + b, 0), part = (l) => l.map(([k, p]) => ({ k, n: Math.round(v * p * (0.9 + rnd() * 0.2)) }));
    return { demo: true, visites: v, visiteurs: Math.round(v * 0.86), pagesVues: Math.round(v * 2.4), dureeMoy: 96 + rnd() * 30, rebond: 0.38, parJour,
      pages: part([['/index.html', 0.92], ['/recettes.html', 0.34], ['/market.html', 0.22], ['/boutiques.html', 0.2], ['/panier.html', 0.18], ['/epicerie.html', 0.14], ['/culture.html', 0.06]]).map(x => ({ ...x, dep: 40 + Math.round(rnd() * 45) })),
      sources: part([['google', 0.41], ['direct', 0.29], ['instagram', 0.13], ['facebook', 0.05], ['qr-hotels', 0.05], ['mamaboon.fr', 0.07]]),
      langues: part([['fr-FR', 0.71], ['en-GB', 0.09], ['en-US', 0.06], ['it-IT', 0.05], ['de-DE', 0.04], ['es-ES', 0.02], ['ru-RU', 0.02], ['vi-VN', 0.01]]),
      appareils: part([['mobile', 0.68], ['ordinateur', 0.28], ['tablette', 0.04]]),
      pays: part([['FR', 0.78], ['IT', 0.05], ['GB', 0.04], ['DE', 0.03], ['US', 0.03], ['BE', 0.02], ['CH', 0.02], ['VN', 0.01], ['RU', 0.01], ['NL', 0.01]]), exclus: [],
      boutons: part([['Commander en ligne', 0.21], ['Ajouter au panier', 0.19], ['Idées de Recettes', 0.12], ['Livraison sur Uber Eats', 0.09], ['Menus Équipe', 0.07], ['Où nous trouver', 0.07], ['Télécharger l’app MamaBoon', 0.05], ['À Sophia Antipolis', 0.04], ['Composer mon repas', 0.04]]).map(x => ({ ...x, href: '' })),
      clics: [] };
  };

  /* ── charts ── */
  const barres = (rows, coul, fmt = x => nbf(x.n)) => { const max = Math.max(1, ...rows.map(r => r.n)); return rows.length ? `<ul class="vb-l">${rows.map(r => `<li title="${esc(r.nom + ' : ' + fmt(r))}"><span class="vb-nom">${esc(r.nom)}</span><span class="vb-barre"><i style="width:${(r.n / max * 100).toFixed(1)}%;background:${coul(r, r.n / max)}"></i></span><span class="vb-val">${esc(fmt(r))}</span></li>`).join('')}</ul>` : '<p class="aide">Pas encore de données.</p>'; };
  const colonnes = (vals, noms, coul) => { const max = Math.max(1, ...vals), pas = Math.ceil(vals.length / 16); return `<div class="vb-cols" style="--n:${vals.length}" role="img" aria-label="${esc(noms.map((x, i) => x + ' ' + vals[i]).join(', '))}">${vals.map((v, i) => `<div class="vb-col" title="${esc(noms[i] + ' : ' + v + ' visites')}"><span class="vb-v">${vals.length <= 14 && v ? v : ''}</span><i style="height:${(v / max * 100).toFixed(1)}%;background:${coul(v / max)}"></i><span class="vb-x">${i % pas ? '' : esc(noms[i])}</span></div>`).join('')}</div>`; };

  function vue() {
    A().cadre(`<h1>Statistiques du site</h1>
      ${A().admin?.() ? '<p><button type="button" class="tab-b" data-vers-ventes>Ventes et parcours des commandes ›</button></p>' : ''}
      <div class="v-filtres" role="group" aria-label="Filtres"><div class="v-per">${PER.map(([k, t]) => `<button type="button" data-fj="${k}" aria-pressed="${S.jours === k}">${t}</button>`).join('')}</div>
        <label class="bascule"><input type="checkbox" id="f-demo"${S.demo ? ' checked' : ''}> Données de démonstration</label></div>
      <p class="aide">Mesure interne sans cookie : l’adresse IP n’est pas enregistrée, l’identifiant de visiteur change chaque jour. Vos visites ne sont pas comptées quand vous êtes connecté à l’administration.</p>
      <div class="f-exclus" id="f-exclus"></div>
      <div id="f-corps"><p class="aide">Chargement…</p></div>`);
    $('main').classList.add('large');
    $$('[data-fj]').forEach(b => { b.onclick = A().action(async () => { S.jours = b.dataset.fj; $$('[data-fj]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (!S.demo) await charger(); dessiner(); }); });
    $('#f-demo').onchange = A().action(async e => { S.demo = e.target.checked; if (!S.demo) await charger(); dessiner(); });
    A().action(async () => { await charger(); dessiner(); })();
  }
  const charger = async () => { S.data = await A().api('suivi?jours=' + S.jours); };

  function dessiner() {
    const d = S.demo ? demo() : S.data; if (!d || !$('#f-corps')) return; /* tab left before the figures came (Jeff, 26 Dec 2026) */
    const n = Number(S.jours), jours = Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toISOString().slice(0, 10));
    const pagesHeat = [...new Set([...(d.pages || []).map(p => p.k), '/index.html'])];
    if (!pagesHeat.includes(S.page)) S.page = pagesHeat[0];
    $('#f-corps').innerHTML = `${d.demo ? '<p class="v-demo">Données de démonstration : visites et clics inventés pour essayer la page. Décochez la case pour voir les vraies visites.</p>' : ''}
      ${!d.visites && !d.demo ? '<section class="carte"><h2>Pas encore de visite enregistrée sur cette période</h2><p>Le comptage a commencé avec cette version du site. Revenez plus tard, ou cochez « Données de démonstration » pour voir la page remplie.</p></section>' : ''}
      <div class="v-kpi"><div><span>Visiteurs</span><b>${nbf(d.visiteurs)}</b><small>comptés par jour${(d.sources || []).length ? ' · surtout ' + esc(nomSrc(d.sources[0].k)) : ''}${(d.pays || []).filter(x => x.k !== '?').length ? ' · ' + esc(nomPays(d.pays.filter(x => x.k !== '?')[0].k)) + ' en tête' : ''}</small></div><div><span>Visites</span><b>${nbf(d.visites)}</b><small>${d.visites ? nbf(d.pagesVues / d.visites) + ' pages par visite' : ''}${d.visites && (d.appareils || []).length ? ' · ' + d.appareils.map(x => `${x.k === 'mobile' ? '📱' : x.k === 'tablette' ? '📟' : '💻'} ${Math.round(x.n / d.visites * 100)} % ${esc(x.k)}`).join(' · ') : ''}</small></div><div><span>Pages vues</span><b>${nbf(d.pagesVues)}</b><small>${d.visites ? Math.round(d.rebond * 100) + ' % repartent après 1 page' : ''}</small></div><div><span>Temps moyen par visite</span><b>${duree(d.dureeMoy || 0)}</b><small>temps actif sur la page</small></div></div>
      <section class="carte"><h2>Visites ${n > 62 ? 'par semaine' : 'par jour'}</h2>${(() => { if (n <= 62) return colonnes(jours.map(j => d.parJour[j] || 0), jours.map(j => j.slice(8) + '/' + j.slice(5, 7)), bleu); const sem = []; for (let i = 0; i < jours.length; i += 7) sem.push([jours[i], jours.slice(i, i + 7).reduce((a, j) => a + (d.parJour[j] || 0), 0)]); return colonnes(sem.map(x => x[1]), sem.map(x => x[0].slice(8) + '/' + x[0].slice(5, 7)), bleu); })()}</section>
      <section class="carte f-monde"><div class="f-m-tete"><h2>Carte des visiteurs</h2><span class="v-per" role="group" aria-label="Zone"><button type="button" data-zone="europe" aria-pressed="${S.zone === 'europe'}">Europe</button><button type="button" data-zone="monde" aria-pressed="${S.zone === 'monde'}">Monde</button></span></div>
        <div class="f-m-grille"><div class="f-m-carte" id="f-carte"><p class="aide">Chargement de la carte…</p></div><div>${barres((d.pays || []).slice(0, 12).map(x => ({ nom: nomPays(x.k), n: x.n })), (r, t) => bleu(t))}</div></div>
        <p class="aide">Pays d’après le fuseau horaire et la langue du navigateur (sans adresse IP) : la ville n’est pas connue. Windows confond Hanoï et Bangkok : avec une langue du Viêt Nam, la visite compte pour le Viêt Nam.${d.tests ? ` ${nbf(d.tests)} visite${d.tests > 1 ? 's' : ''} de nos tests automatiques retirée${d.tests > 1 ? 's' : ''} du calcul.` : ''} Fond de carte Natural Earth (domaine public).</p></section>
      <section class="carte heat"><h2>Carte des clics</h2><p class="aide">Où les visiteurs cliquent, dessiné sur la vraie page. Plus la couleur est chaude, plus il y a de clics.</p>
        <div class="v-imp"><label>Page<select id="h-page">${pagesHeat.map(p => `<option value="${esc(p)}"${p === S.page ? ' selected' : ''}>${esc(nomPage(p))}</option>`).join('')}</select></label>
          <span class="v-per" role="group" aria-label="Écran">${Object.entries(LAYOUTS).map(([k, l]) => `<button type="button" data-dev="${k}" aria-pressed="${S.dev === k}">${l.nom}</button>`).join('')}</span>
          <span class="h-legende" aria-hidden="true">moins <i></i> plus de clics</span></div>
        <p class="aide" id="h-statut" aria-live="polite">Chargement de la page…</p>
        <div class="h-boite" id="h-boite"><iframe id="h-frame" name="mb-carte-clics" title="Carte des clics de ${esc(S.page)}" src="${esc(S.page)}"></iframe></div></section>
      <div class="v-grille">
        <section class="carte"><h2>Boutons et liens les plus cliqués</h2>${barres((d.boutons || []).map(x => ({ nom: x.k, n: x.n })), (r, t) => mix('#fec98a', '#c2410c', t))}<p class="aide">Ce que les visiteurs font : commander, ajouter au panier, appeler…</p></section>
        <section class="carte"><h2>Pages</h2>${barres((d.pages || []).map(x => ({ nom: nomPage(x.k), n: x.n, dep: x.dep })), (r, t) => bleu(t), x => `${nbf(x.n)} vues · lue à ${x.dep} %`)}<p class="aide">« Lue à » : jusqu’où les visiteurs descendent dans la page, en moyenne.</p></section>
        <section class="carte"><h2>D’où viennent les visiteurs</h2>${barres((d.sources || []).map(x => ({ nom: x.k === 'direct' ? 'Accès direct ou inconnu' : x.k, k: x.k, n: x.n })), r => coulSrc(r.k))}<p class="aide">Pour suivre un QR code ou une campagne : ajoutez <code>?src=nom</code> au lien.</p></section>
        <section class="carte"><h2>Langue du navigateur</h2>${barres((d.langues || []).map(x => ({ nom: x.k, n: x.n })), (r, t) => bleu(t))}</section>
        <section class="carte"><h2>Appareils</h2>${barres((d.appareils || []).map(x => ({ nom: x.k, k: x.k, n: x.n })), r => coulDev(r.k))}</section>
      </div>`;
    $$('[data-zone]').forEach(b => { b.onclick = () => { S.zone = b.dataset.zone; $$('[data-zone]').forEach(x => x.setAttribute('aria-pressed', x === b)); carteMonde(d); }; });
    carteMonde(d); exclusions(d);
    $('#h-page').onchange = e => { S.page = e.target.value; dessiner(); };
    $$('[data-dev]').forEach(b => { b.onclick = () => { S.dev = b.dataset.dev; dessiner(); }; });
    carte(d);
  }

  /* ── heatmap inside the frame ── */
  function carte(d) {
    const fr = $('#h-frame'), boite = $('#h-boite'), L = LAYOUTS[S.dev], echelle = Math.min(1, boite.clientWidth / L.w);
    Object.assign(fr.style, { width: L.w + 'px', height: HAUT / echelle + 'px', transform: `scale(${echelle})` }); boite.style.height = HAUT + 'px';
    const clics = (d.clics || []).filter(c => c.path === S.page && L.devs.includes(c.dev));
    fr.onload = () => {
      let win; try { win = fr.contentWindow; win.document.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, true); } catch { $('#h-statut').textContent = 'La page ne peut pas être affichée ici.'; return; }
      const peindre = () => { try { const n = paint(win, d.demo ? demoPoints(win) : clics, L.w); $('#h-statut').textContent = n ? `${n} clic${n > 1 ? 's' : ''} affiché${n > 1 ? 's' : ''}${d.demo ? ' (démonstration)' : ''}` : 'Pas encore de clic pour cette page et cet écran.'; } catch { $('#h-statut').textContent = 'Impossible de dessiner la carte sur cette page.'; } };
      peindre(); let h0 = 0; const iv = win.setInterval(() => { const h = win.document.documentElement.scrollHeight; if (h !== h0) { h0 = h; peindre(); } }, 1000); win.setTimeout(() => win.clearInterval(iv), 15000);
    };
  }
  /* demo: clicks spread over the page's real buttons and links, more on the top ones */
  let demoCache = null;
  function demoPoints(win) {
    const key = S.page + S.dev; if (demoCache?.key === key) return demoCache.p;
    let g = 99; const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647, doc = win.document;
    const els = [...doc.querySelectorAll('a,button,select,summary,input[type=checkbox]')].map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.width > 8 && x.r.height > 8);
    const p = [];
    for (const { e, r } of els) {
      const y = r.top + win.scrollY, poids = (/lime|ajout|zelty|uber|panier/i.test(e.className + (e.dataset.ajout || '') + (e.getAttribute('href') || '')) ? 3 : 1) * Math.max(0.15, 1 - y / 6000), k = Math.round(poids * (2 + rnd() * 6));
      for (let i = 0; i < k; i++) p.push({ abs: [r.left + win.scrollX + r.width * (0.2 + rnd() * 0.6), y + r.height * (0.2 + rnd() * 0.6)] });
    }
    demoCache = { key, p }; return p;
  }
  function paint(win, clics, largeur) {
    const doc = win.document, root = doc.documentElement;
    let c = doc.getElementById('mb-heat'); if (!c) { c = doc.createElement('canvas'); c.id = 'mb-heat'; Object.assign(c.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none', zIndex: '2147483647' }); doc.body.appendChild(c); }
    c.style.width = c.style.height = '0px';
    const W = root.scrollWidth, H = root.scrollHeight; c.width = Math.ceil(W * RES); c.height = Math.ceil(H * RES); c.style.width = W + 'px'; c.style.height = H + 'px';
    const ctx = c.getContext('2d'); if (!ctx || !clics.length) return 0;
    const pts = clics.map(k => { if (k.abs) return k.abs; let el = null; try { el = k.sel ? doc.querySelector(k.sel) : null; } catch { el = null; } const r = el && el.getBoundingClientRect(); return r && (r.width || r.height) ? [r.left + win.scrollX + k.ox * r.width, r.top + win.scrollY + k.oy * r.height] : [k.w ? k.x * largeur / k.w : k.x, k.y]; });
    const rad = RAYON * RES; ctx.globalAlpha = Math.min(0.85, Math.max(0.2, 3 / Math.sqrt(pts.length)));
    for (const [x, y] of pts) { const px = x * RES, py = y * RES, gr = ctx.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
    const img = ctx.getImageData(0, 0, c.width, c.height), dd = img.data;
    for (let i = 0; i < dd.length; i += 4) { const a = dd[i + 3]; if (a < 6) { dd[i + 3] = 0; continue; } const [r, g2, b] = PAL[a]; dd[i] = r; dd[i + 1] = g2; dd[i + 2] = b; dd[i + 3] = Math.min(235, Math.round(a * 1.7)); }
    ctx.putImageData(img, 0, 0); return pts.length;
  }

  window.mbSite = vue;
})();
