/* MamaBoon — shared header/footer, basket and page rendering. No dependency, no build step. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
/* French and English are our own texts; the other languages are Google Translate, loaded only for visitors who chose one,
     and never on the pages where people type or read personal data (those show English instead). */
  const LANGUES = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['ru', 'Русский'], ['de', 'Deutsch'], ['it', 'Italiano']];
  const AUTRES = [['vi', 'Tiếng Việt'], ['ar', 'العربية'], ['bg', 'Български'], ['ca', 'Català'], ['zh-CN', '中文 (简体)'], ['zh-TW', '中文 (繁體)'], ['hr', 'Hrvatski'], ['cs', 'Čeština'], ['da', 'Dansk'], ['nl', 'Nederlands'], ['et', 'Eesti'], ['fi', 'Suomi'], ['el', 'Ελληνικά'], ['he', 'עברית'], ['hi', 'हिन्दी'], ['hu', 'Magyar'], ['id', 'Bahasa Indonesia'], ['ja', '日本語'], ['km', 'ខ្មែរ'], ['ko', '한국어'], ['lo', 'ລາວ'], ['lv', 'Latviešu'], ['lt', 'Lietuvių'], ['no', 'Norsk'], ['fa', 'فارسی'], ['pl', 'Polski'], ['pt', 'Português'], ['ro', 'Română'], ['sr', 'Српски'], ['sk', 'Slovenčina'], ['sl', 'Slovenščina'], ['sv', 'Svenska'], ['th', 'ไทย'], ['tr', 'Türkçe'], ['uk', 'Українська']];
  const GT = (() => { try { if (new URLSearchParams(location.search).has('lang')) localStorage.removeItem('mbg-gt'); const l = localStorage.getItem('mbg-gt'); return [...LANGUES.slice(2), ...AUTRES].some(x => x[0] === l) ? l : ''; } catch { return ''; } })();
  const SANS_GOOGLE = ['panier', 'commande', 'inscription'].includes(document.body.dataset.page);
  /* where the visit came from (?utm_source= or ?src= for QR codes, or the referring site), kept 30 days, sent with an order */
  const SOURCE = (() => { try {
    const u = new URLSearchParams(location.search); let v = (u.get('utm_source') || u.get('src') || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
    if (!v) { try { const h = document.referrer ? new URL(document.referrer).hostname : ''; if (h && h !== location.hostname) v = /(^|\.)google\./.test(h) ? 'google' : /instagram/.test(h) ? 'instagram' : /facebook|(^|\.)fb\./.test(h) ? 'facebook' : /bing|duckduckgo|qwant|ecosia|yahoo/.test(h) ? 'autre-moteur' : /mamaboon\.fr$/.test(h) ? 'mamaboon.fr' : h.replace(/^www\./, '').replace(/[^a-z0-9._-]/g, '').slice(0, 40); } catch { /* none */ } }
    const old = JSON.parse(localStorage.getItem('mbg-source') || 'null');
    if (v) { localStorage.setItem('mbg-source', JSON.stringify({ v, t: Date.now() })); return v; }
    return old && Date.now() - old.t < 30 * 864e5 ? old.v : 'direct';
  } catch { return 'direct'; } })();
  const LANGUE = (() => { let l = new URLSearchParams(location.search).get('lang'); try { if (l === 'en' || l === 'fr') localStorage.setItem('mbg-langue', l); else l = localStorage.getItem('mbg-langue'); } catch { /* keep */ } if (GT) return SANS_GOOGLE ? 'en' : 'fr'; return l === 'en' ? 'en' : 'fr'; })();
  /* language of the customer reviews = language of the page, the one on the language button (owner, 14 Dec 2026); other languages: Google Translate translates the page, reviews included */
  const LG_AVIS = LANGUE; window.MB_LG_AVIS = LG_AVIS;
  /* Google's script copies its cookie to parent domains: clear every level */
  const cookieGoogle = l => {
    const p = location.hostname.split('.'), d = ['']; for (let i = 0; i < p.length - 1; i++) { const x = p.slice(i).join('.'); d.push('; domain=' + x, '; domain=.' + x); }
    d.forEach(x => { document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + x; });
    if (l) document.cookie = `googtrans=/fr/${l}; path=/; SameSite=Lax`;
  };
  const choisirLangue = l => {
    if (l !== 'fr' && l !== 'en') { try { localStorage.setItem('mbg-gt', l); } catch { return; } }
    const u = new URL(location.href); if (l === 'fr' || l === 'en') u.searchParams.set('lang', l); else u.searchParams.delete('lang');
    if (u.href === location.href) location.reload(); else { location.href = u.href; if (u.hash) location.reload(); }
  };
  cookieGoogle(GT && !SANS_GOOGLE ? GT : '');
  function lancerGoogle() {
    if (!GT || SANS_GOOGLE) return;
    document.body.insertAdjacentHTML('beforeend', '<div id="gt" hidden></div>');
    /* the texts change length: place the orange bar again */
    let tm; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(cadrer, 250); }).observe($('#entete'), { childList: true, subtree: true, characterData: true });
    window.mbgGoogle = () => { const T = window.google && google.translate && google.translate.TranslateElement; if (T) new T({ pageLanguage: 'fr', autoDisplay: false }, 'gt'); };
    /* never fail silently (owner, 3 Dec 2026): if blocked or not translated after 14 s, tell the visitor why, with a retry */
    const traduit = () => /translated-(ltr|rtl)/.test(document.documentElement.className);
    const echec = () => { if (traduit()) return; const n = $('.gt-note'); if (!n || n.querySelector('.gt-ko')) return; n.insertAdjacentHTML('beforeend', ' <span class="gt-ko">· La traduction Google ne s’est pas chargée (bloqueur de publicité, protection contre le pistage ou connexion lente). <button type="button" class="lien" id="gt-re">Réessayer</button> ou utilisez « Traduire » de votre navigateur.</span>'); $('#gt-re').onclick = () => location.reload(); };
    const charger = r => { const x = document.createElement('script'); x.src = 'https://translate.google.com/translate_a/element.js?cb=mbgGoogle' + (r ? '&r=' + Date.now() : ''); x.async = true; x.onerror = echec; document.body.append(x); };
    charger(false); setTimeout(echec, 14000); /* never load Google's script twice: it breaks (stack overflow) */
  }
  const bandes = (v, ...c) => c.map((k, i) => `<path fill="${k}" d="${v ? `M${i * 8} 0h8v16h-8z` : `M0 ${(i * 16 / 3).toFixed(2)}h24v5.340H0z`}"/>`).join('');
  const DRAPEAUX = { fr: bandes(1, '#0055a4', '#fff', '#ef4135'), it: bandes(1, '#009246', '#fff', '#ce2b37'), de: bandes(0, '#111', '#d00', '#ffce00'), ru: bandes(0, '#fff', '#0039a6', '#d52b1e'), es: '<path fill="#aa151b" d="M0 0h24v16H0z"/><path fill="#f1bf00" d="M0 4h24v8H0z"/>', en: '<path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.200" d="M0 0l24 16M24 0L0 16"/><path stroke="#c8102e" stroke-width="1.200" d="M0 0l24 16M24 0L0 16"/><path stroke="#fff" stroke-width="5.200" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3" d="M12 0v16M0 8h24"/>' };
  const drapeau = l => DRAPEAUX[l] ? `<svg class="drapeau" viewBox="0 0 24 16" width="24" height="16" aria-hidden="true">${DRAPEAUX[l]}</svg>` : '<svg class="drapeau globe" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg>';
  if (LANGUE === 'en') EN.donnees();
  for (let i = RAYONS.length - 1; i >= 0; i--) if (RAYONS_CACHES.includes(RAYONS[i].id)) RAYONS.splice(i, 1);
  for (let i = PRODUITS.length - 1; i >= 0; i--) if (RAYONS_CACHES.includes(PRODUITS[i].rayon)) PRODUITS.splice(i, 1);
  const CONFIG = { zelty: COMMANDES_ZELTY, vente: false, methodes: [], prix: {}, vendables: [], produits: {}, remiseEquipe: REMISE_EQUIPE, croisiere: { theme: 'azur', fond: '', photos: {} } };
  const enVente = id => !CONFIG.vente || ((MENUS_EQUIPE.find(m => m.id === id) || {}).ids || [id === AJOUT.id ? AJOUT.base : id]).every(x => CONFIG.vendables.includes(x) && !enRupture(x));
  const enRupture = id => ((CONFIG.ruptures || {})[boutique] || []).includes(id); /* sold out today at the chosen shop */
  const vendable = id => !enRupture(id) && (enVente(id) || !!platVente(id));
  /* the pickup number of the order page as a ticket coming out of the printer (js/ticket.js; owner, 30 Dec 2026). Shown as the plain card when the ticket's files do not come: the number is never missing.
     The paper comes out at the first view only, not at each change of the order */
  window.MBRecu = async (z, o) => {
    if (!z) return; const poser = () => { if (!z.isConnected) return; const id = params.get('id'), k = params.get('k'), lien = window.MBQR && id && k ? `${location.origin}/commande.html?id=${encodeURIComponent(id)}&k=${encodeURIComponent(k)}` : ''; MBTicket.retrait(z, o, { en: LANGUE === 'en', lien, borne: !!document.documentElement.dataset.kiosque && !window.MB_MINI, anime: !window.MBRecu.vu }); window.MBRecu.vu = true; };
    if (window.MBTicket && window.MBRecu.vu) return poser(); z.style.visibility = 'hidden'; const carte = setTimeout(() => { z.style.visibility = ''; }, 2500);
    try { const js = u => new Promise((ok, non) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = non; document.head.append(s); }); await Promise.all([window.MBTicket || js('/js/ticket.js'), window.MBQR || js('/js/qr.js').catch(() => { /* the ticket without its code */ }), window.MBCode128 || js('/js/code128.js').catch(() => { /* without the barcode */ })]); await MBTicket.pret; poser(); } catch { /* the card */ } clearTimeout(carte); z.style.visibility = ''; };
  const euro = n => n.toLocaleString(LANGUE === 'en' ? 'en-GB' : 'fr-FR', { style: 'currency', currency: 'EUR' });
  const sansAccent = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
  const params = new URLSearchParams(location.search);
  /* menus created in the admin "Menus" tab (owner, 3 Dec 2026): published ones come with /api/config; ?apercu=1 shows drafts to a logged-in owner */
  let MENUS_APERCU = null; const MENUS_PERSO = () => MENUS_APERCU || CONFIG.menus || [];
  const horsCarte = id => HORS_CARTE.flatMap(s => s.plats).find(p => p.id === id);
  const platVente = id => PLATS_VENTE().find(p => p.id === id);
  /* legal notices per dish, from Admin > Allergènes et viandes: alcohol in the basket shows the « 18 ans ou plus » box (25 Dec 2026) */
  const basesDe = id => (window.MB_PROMOS || {})[id]?.plat ? [window.MB_PROMOS[id].plat] : (MENUS_EQUIPE.find(m => m.id === id) || {}).ids || [id === AJOUT.id ? AJOUT.base : id];
  const marquerAlcool = p => { const oui = Object.keys(p || {}).some(id => p[id] > 0 && basesDe(id).some(x => (CONFIG.fiches || {})[x]?.al)); document.body.dataset.alcool = oui ? 'oui' : 'non'; $$('[name=majeur]').forEach(i => { i.required = oui && !!i.closest('.pc-carte'); }); };
  const TXT_18 = 'Interdit aux moins de 18 ans. L’abus d’alcool est dangereux pour la santé, à consommer avec modération.';
  const produit = id => PRODUITS.find(p => p.id === id) || platVente(id) || (window.MB_PROMOS || {})[id];
  const lienAncre = h => ({ tickets: 'business.html', 'menus-equipe': 'business.html', 'calc-equipe': 'business.html', yacht: 'croisiere.html' }[h] || 'index.html') + '#' + h;
  const lienProduit = p => p.plat ? lienAncre(/^e[qbed]-/.test(p.id) ? 'menus-equipe' : p.sous === 'menus' || horsCarte(p.id) ? 'tickets' : p.sous === 'traiteur' ? 'traiteur' : 'plat-' + p.id) : 'produit.html?id=' + p.id;
  const rayon = id => RAYONS.find(r => r.id === id);

  /* ── storage (falls back to memory if the browser blocks it) ── */
  const mem = {};
  const lire = (k, d) => { try { return JSON.parse(localStorage.getItem('mbg-' + k)) ?? d; } catch { return mem[k] ?? d; } };
  /* name, logo and shops from the back office, sent by /api/ui.js before the page is drawn (25 Dec 2026) */
  const ENS = window.MB_ENSEIGNE ||= { nom: 'MamaBoon', logo: '/assets/logo-mamaboon.png', points: {} }, MARQUE = ENS.nom, LK = ENS.taille && ENS.taille !== 100 && document.documentElement.style.setProperty('--lk', ENS.taille / 100), LOGO = `<img class="logo-m" src="${esc(ENS.logo)}" alt="${esc(MARQUE)}">`;
  /* open or closed right now, worked out by the server from the shop's hours (it used to be a fixed sentence) */
  const ETAT = () => POINT(boutique).etat || {}, ETAT_TXT = () => ETAT().fr ? `${esc(MARQUE)} ${esc(shop().nom)}${LANGUE === 'en' ? ': ' + esc(ETAT().en) : ' : ' + esc(ETAT().fr)}` : esc(shop().horaires);
  const POINT = k => ENS.points[k] || {}, VISIBLES = () => Object.entries(BOUTIQUES).filter(([k]) => POINT(k).actif !== false);
  for (const [k, p] of Object.entries(ENS.points)) if (BOUTIQUES[k] && p.horaires) BOUTIQUES[k].horaires = LANGUE === 'en' ? p.horairesEn : p.horaires;
  /* what is only for a shop added in the admin (its own menus) is hidden at the others, like site.css does for Sophia and Antibes */
  { const l = Object.keys(BOUTIQUES).filter(k => k !== 'sophia' && k !== 'antibes'); if (l.length) { const st = document.createElement('style'); st.textContent = l.map(k => `body[data-boutique]:not([data-boutique=${k}]) [data-pour=${k}]{display:none!important}`).join(''); document.head.append(st); } }
  if (MARQUE !== 'MamaBoon') document.title = document.title.replace(/\| MamaBoon$/, () => '| ' + MARQUE);
  /* « Last Minute Promotion » (V3 only): the offers of js/promos.js, kept here so a basket with one always has a name and a price */
  window.MB_PROMOS = window.MB_V3 ? lire('lm', {}) || {} : {};
  const ecrire = (k, v) => { mem[k] = v; try { localStorage.setItem('mbg-' + k, JSON.stringify(v)); } catch { /* memory only */ } if (k === 'panier') { marquerAlcool(v); const m = lire('menus', {}) || {}, g = Object.fromEntries(Object.entries(m).filter(([id]) => v[id])); if (Object.keys(g).length !== Object.keys(m).length) ecrire('menus', g); } };

  /* arriving from another version of the site to order in a group: its shop, and its basket when it has one (prices are always the server's) */
  if (window.MB_V3 && (/^(retrait|livraison)$/.test(params.get('groupe') || '') || params.get('promo') === '1' || params.get('encore') === '1') && Object.hasOwn(BOUTIQUES, params.get('gb') || '') && POINT(params.get('gb')).actif !== false) {
    ecrire('boutique', params.get('gb')); const l = Object.fromEntries((params.get('gp') || '').slice(0, 4000).split('~').map(x => /^([\w-]{1,60})\.([1-9]\d?)$/.exec(x)).filter(Boolean).map(x => [x[1], +x[2]])); if (Object.keys(l).length) { ecrire('panier', l); if (params.get('encore') === '1') window.MB_ENCORE = Object.fromEntries((params.get('gx') || '').slice(0, 6000).split('~').map(x => /^([\w-]{1,60})\.(\d{1,6})$/.exec(x)).filter(Boolean).map(x => [x[1], +x[2]])); }
    const u = new URL(location.href); ['gb', 'gp', 'gx', 'ui', 'encore'].forEach(k => u.searchParams.delete(k)); history.replaceState(history.state, '', u); }
  /* only shops shown in Admin › Points de vente can be chosen */
  const PREMIERE = (VISIBLES().find(([k]) => k === 'antibes') || VISIBLES()[0] || ['antibes'])[0];
  if (Object.hasOwn(BOUTIQUES, params.get('boutique') || '') && POINT(params.get('boutique')).actif !== false) ecrire('boutique', params.get('boutique')); /* a link to one shop */
  let boutique = lire('boutique', PREMIERE);
  if (!Object.hasOwn(BOUTIQUES, boutique) || POINT(boutique).actif === false) boutique = PREMIERE;
  if (POINT(boutique).livraison === false) { document.body.dataset.livraison = 'non'; if (lire('v2-mode', '') === 'livraison') ecrire('v2-mode', 'retrait'); }
  if (document.body.dataset.vue === 'croisiere' && POINT('antibes').actif === false) location.replace('index.html');
  /* 8 Dec 2026: Boon Business is offered at both shops (owner chose "Business for both"), so the business page keeps the visitor's shop
     (the 7 Dec rule that forced Sophia there is withdrawn) */
  const shop = () => BOUTIQUES[boutique];
  document.body.dataset.boutique = boutique;

  /* UI V2 (owner, 13 Dec 2026): chosen in Admin › Version du site, or ?ui=v2 as a preview. Everything below is V1 unless V2() is true. */
  const V2 = () => window.MB_UI === 'v2' && !!window.MBV2;
  const radioHaut = () => !!$('#v2-haut #radio, #v2-rh #radio, #v2-rtop #radio, #v2-tete #radio'); /* V2: the one player is already in the header, or at the top of the page on phones */
  /* ── basket ── */
  let panier = {};
  /* the dessert at the formula price: one per formula in the basket */
  const plafonner = () => { const n = NB_FORMULES(panier); if (!((panier[AJOUT.id] || 0) > n)) return false; if (n) panier[AJOUT.id] = n; else delete panier[AJOUT.id]; return true; };
  const viderEquipe = () => Object.keys(panier).filter(id => /^e[qbed]-/.test(id)).forEach(id => { delete panier[id]; });
  const chargerPanier = () => { Object.entries(lire('panier', {}) || {}).forEach(([id, q]) => { if (produit(id) && Number.isInteger(q) && q > 0) panier[id] = Math.min(q, 99); }); if (!EQUIPE_OK(NB_EQUIPE(panier)) || !BOISSONS_EQUIPE_OK(panier)) viderEquipe(); plafonner(); };
  const nbArticles = () => Object.values(panier).reduce((a, b) => a + b, 0);
  const total = () => Object.entries(panier).reduce((t, [id, q]) => t + produit(id).prix * q, 0);
  /* « Commander à nouveau »: a new price or a missing dish is said before paying (owner, 31 Dec 2026) */
  window.MBEncoreAvis = dispo => { const E = window.MB_ENCORE, en = LANGUE === 'en', L = []; if (!E) return ''; let partis = 0;
    for (const [id, avant] of Object.entries(E)) { const p = produit(id); if (!p) { partis++; continue; } if (!panier[id]) continue; const n = Math.round(p.prix * 100); if (!dispo(id)) L.push(`<b>${p.nom}</b> : ${en ? 'not available today' : 'pas disponible aujourd’hui'}`); else if (n !== avant) L.push(`<b>${p.nom}</b> : <span data-brut>${euro(avant / 100)} → ${euro(n / 100)}</span>`); }
    if (partis) L.push(en ? `${partis} dish(es) of that order are no longer sold` : `${partis} plat(s) de cette commande ne sont plus en vente`);
    return L.length ? `<div class="encore-avis" role="status"><b>${en ? 'Changed since your last order' : 'Ce qui a changé depuis votre commande'}</b><ul>${L.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''; };
  const fixer = (id, q) => {
    if (!produit(id)) return;
    if (q > 0) panier[id] = Math.min(q, 99); else delete panier[id];
    if (plafonner()) toast(`Un Mama Mango Coco à ${euro(AJOUT.prix)} par formule.`);
    ecrire('panier', panier); majCompteur();
    if (document.body.dataset.page === 'panier' && !V2()) pages.panier();
  };
  const majCompteur = () => {
    const n = nbArticles(); if (V2()) window.MBV2.maj();
    $$('[data-pl]').forEach(z => { if (!z.firstElementChild) return; const id = z.dataset.pl, v = String(panier[id] || 0); if ((z.dataset.n || (z.querySelector('.pl-pas b')?.textContent ?? '0')) === v) return; const foc = z.contains(document.activeElement); z.dataset.n = v; z.innerHTML = actPlat(id); if (foc) z.querySelector('button:last-of-type, [data-ajout]')?.focus(); });
    $('#compteur').textContent = n; $('#montant').textContent = euro(total()); const nb = $('.onglets .nb'); if (nb) nb.textContent = n || '';
    $('#lien-panier').setAttribute('aria-label', `Panier, ${n} article${n > 1 ? 's' : ''}`);
  };
  let timer;
  const toast = msg => { if (DANS && parent.MB_TOAST) return parent.MB_TOAST(msg); /* inside another page's frame: say it there */
    const t = $('#toast'); t.innerHTML = msg; t.classList.add('on');
    clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2800);
  };

  window.MB_TOAST = msg => toast(msg);

  /* ── shared pieces ── */
  const visuel = p => p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : CONTENU_COFFRET[p.id] ? `<span class="coffret-v">${CONTENU_COFFRET[p.id].map(x => `<img src="${PHOTOS[x]}" alt="" loading="lazy">`).join('')}</span>` : dessin(p.dessin, p.couleur, p.vn);
  const carte = p => `<article class="produit">
    <a class="visuel" href="${lienProduit(p)}" tabindex="-1" aria-hidden="true">${visuel(p)}</a>
    <h3><a href="${lienProduit(p)}">${p.nom}</a></h3>
    ${p.plat ? '<p class="vn">MamaBoon Traiteur</p>' : `<p class="vn" lang="vi">${p.vn}</p>`}
    <div class="bas"><p class="prix">${p.prix ? euro(p.prix) : '<span>Prix en boutique</span>'} ${p.plat ? '' : `<span>${p.format}</span>`}</p>
    ${!p.prix ? `<a class="plus" href="${lienProduit(p)}">Voir</a>` : vendable(p.id) ? `<button class="plus" data-ajout="${p.id}" aria-label="Ajouter ${esc(p.nom)} au panier">Ajouter</button>` : '<button class="plus" disabled>Bientôt</button>'}</div></article>`;
  const noteDemo = () => MARCHE_OUVERT ? '' : '<p class="note">MamaBoon Market ouvre en février 2027. Références et prix à confirmer d’ici là.</p>';
  /* online ordering link per shop: set in admin « Caisse & plateformes », else the shop's built-in link (owner, 3 Dec 2026) */
  const lienCmd = b => { const k = typeof b === 'string' ? b : Object.keys(BOUTIQUES).find(x => BOUTIQUES[x] === b); return ((CONFIG.caisse || {}).liens || {})[k] || (BOUTIQUES[k] || {}).zelty || '#'; };
  const lienZelty = (txt, cls = 'btn lime') => `<a class="${cls}" data-zelty href="${lienCmd(shop())}" target="_blank" rel="noopener">${txt}</a>`;
  const traiteurOn = TRAITEUR_ACTIF || params.get('apercu') === 'traiteur';
  const plan = () => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('MamaBoon ' + shop().adresse);
  const tel = () => 'tel:' + shop().tel.replace(/\s/g, '');
  /* owner, 19 Dec 2026: « Appeler la boutique » = +33 4 93 00 13 56: a phone call on mobiles, WhatsApp on computers. Returns the link attributes. */
  const WA_BOUTIQUE = '33493001356', waBoutique = () => matchMedia('(pointer: coarse)').matches ? `href="tel:+${WA_BOUTIQUE}"` : `href="https://wa.me/${WA_BOUTIQUE}" target="_blank" rel="noopener"`;
  /* ── onboard radio under the Port Vauban webcam (owner, 7 Dec 2026) ──
     Stations from Radio Browser (open directory, no key), RMC by default. The stream plays straight from the station
     to the visitor's device: our server never carries the audio. Only https streams the browser can play natively. */
  const RADIO_API = ['https://all.api.radio-browser.info', 'https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info'];
  /* built-in French stations (official https streams, checked 8 Dec 2026), used when the directory cannot be reached
     (blocked network, ad blocker, server down): the radio always plays something */
  const RADIO_SECOURS = [['RMC', 'https://audio.bfmtv.com/rmcradio_128.mp3'], ['BFM Business', 'https://audio.bfmtv.com/bfmbusiness_128.mp3'], ['France Inter', 'https://icecast.radiofrance.fr/franceinter-midfi.mp3'],
    ['franceinfo', 'https://icecast.radiofrance.fr/franceinfo-midfi.mp3'], ['FIP', 'https://icecast.radiofrance.fr/fip-midfi.mp3'], ['France Culture', 'https://icecast.radiofrance.fr/franceculture-midfi.mp3']]
    .map(([name, url_resolved]) => ({ name, url_resolved, stationuuid: 'mb-' + name.toLowerCase().replace(/\W+/g, '-'), codec: 'MP3', hls: 0 }));
  const RADIO_PAYS = [['FR', 'France'], ['IT', 'Italia'], ['ES', 'España'], ['DE', 'Deutschland'], ['GB', 'United Kingdom'], ['US', 'United States'], ['BE', 'Belgique'], ['CH', 'Suisse'], ['MC', 'Monaco'], ['NL', 'Nederland'], ['PT', 'Portugal'], ['RU', 'Россия'], ['VN', 'Việt Nam']];
  /* owner 7 Dec 2026: a slim one-row band (play + station, country and station pickers, volume); no title, no search */
  /* default station per shop: RMC at Antibes, BFM Business at Sophia (owner 7 Dec 2026) */
  const RADIO_DEF = { antibes: { q: 'RMC', url: /\/rmcradio/i, nom: 'RMC', nomRe: /^rmc\b/i, pas: /gold|lounge|story/i }, sophia: { q: 'BFM', url: /\/bfmbusiness/i, nom: 'BFM Business', nomRe: /^bfm business/i, pas: /^$/ } };
  /* the season pill + live Port Vauban webcam (Menu Croisière page, and the Antibes franchise offer since 8 Dec 2026) */
  /* saison=false: webcam only, no "De mai à septembre" pill (franchise page, owner 8 Dec 2026) */
  const blocWebcam = (saison = true) => (saison ? '<p class="yt-saison-info">' + (YACHT_BIENTOT ? '<span class="yt-annee">Saison 2027</span>' : '') /* the season pill here, left of "De mai à septembre" (owner 10 Dec 2026) */ + '<span class="yt-soleil" aria-hidden="true"><svg viewBox="0 0 64 64" width="34" height="34" focusable="false"><g fill="none" stroke="#b4540a" stroke-width="4" stroke-linecap="round"><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12.2 12.2l5.7 5.7M46.1 46.1l5.7 5.7M51.8 12.2l-5.7 5.7M17.9 46.1l-5.7 5.7"/></g><circle cx="32" cy="32" r="13" fill="#ffd04d" stroke="#b4540a" stroke-width="4"/></svg></span> <b>De mai à septembre</b> <span class="yt-sep" aria-hidden="true">·</span> <a href="mailto:' + CONTACT.email + '?subject=' + encodeURIComponent('Commande hors saison – Menu Croisière') + '">Contactez-nous pour vos commandes hors saison</a></p>' : '') + '<iframe class="yt-photo-port yt-cam" src="https://pv.viewsurf.com/1722/CCI-Nice-Port-Vauban?i=NjY5ODp1bmRlZmluZWQ" title="Webcam en direct du port Vauban d’Antibes" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  /* data-radio = the station it opens on; the band itself shows at both shops (owner 8 Dec 2026) */
  /* the design: the shop's (admin), or the visitor's own choice under the radio (owner, 30 Dec 2026, red box), kept on the device until the shop picks another one */
  const RADIOS_D = [['bois', 'Bois'], ['cassette', 'Cassette'], ['bleu', 'Bleu']], RADIO_TEL = matchMedia('(max-width:999px)') /* phones, tablets and the mobile app: always the classic blue (owner, 1 Jan 2027) */, radioBase = () => window.MB_RADIO || 'bois', radioDesign = () => { if (RADIO_TEL.matches || window.MB_MINI) return 'bleu'; let c = []; try { c = (localStorage.getItem('mb-radio-design') || '').split('|'); } catch { /* private window */ } return c[1] === radioBase() && RADIOS_D.some(x => x[0] === c[0]) ? c[0] : radioBase(); };
  const blocRadio = (pour = 'antibes') => `<div class="radio radio-band" id="radio" data-design="${radioDesign()}" data-radio="${pour}" aria-label="Radio" role="region"><button type="button" class="radio-play" id="radio-play" aria-label="Écouter la radio">▶</button><div class="radio-nom"><b id="radio-station">${(RADIO_DEF[pour] || RADIO_DEF.antibes).nom}</b><small id="radio-etat" role="status">Touchez ▶ pour écouter</small></div>
    <form class="radio-r" role="search"><label><span class="hors-ecran">Chercher une radio</span><input type="search" id="radio-q" placeholder="Chercher une radio" maxlength="40" autocomplete="off"></label></form>
    <label class="radio-p"><span class="hors-ecran">Pays</span><select id="radio-pays"></select></label><label class="radio-l"><span class="hors-ecran">Stations</span><select id="radio-liste"><option value="">Chargement…</option></select></label><label class="radio-vol"><span class="hors-ecran">Volume</span><input type="range" id="radio-vol" min="0" max="1" step="0.05" value="0.8"></label><audio id="radio-audio" preload="none"></audio><div class="radio-choix" role="group" aria-label="Modèle de radio">${RADIOS_D.map(([k, n]) => `<button type="button" data-rd="${k}" aria-pressed="${k === radioDesign()}">${n}</button>`).join('')}</div></div>`;
  function lancerRadio() {
    const z = $('#radio'); if (!z) return;
    const au = $('#radio-audio'), bt = $('#radio-play'), et = $('#radio-etat'), nom = $('#radio-station'), sel = $('#radio-liste'), pays = $('#radio-pays');
    let liste = [], courante = null;
    const lang = (navigator.language || 'fr-FR').split('-'), p0 = (lang[1] || { fr: 'FR', it: 'IT', es: 'ES', de: 'DE', en: 'GB', nl: 'NL', pt: 'PT', ru: 'RU', vi: 'VN' }[lang[0]] || 'FR').toUpperCase();
    pays.innerHTML = RADIO_PAYS.map(([c, n]) => `<option value="${c}"${c === (RADIO_PAYS.some(x => x[0] === p0) ? p0 : 'FR') ? ' selected' : ''}>${n}</option>`).join('');
    const jouable = s => /^https:\/\//.test(s.url_resolved || '') && !s.hls && (!s.codec || /mp3|aac/i.test(s.codec));
    /* each directory server gets 6 s, then the next one (a hanging server used to block the radio) */
    const api = async q => { for (const b of RADIO_API) { const ac = new AbortController(), to = setTimeout(() => ac.abort(), /name=/.test(q) && !/countrycode/.test(q) ? 10000 : 6000); /* worldwide searches are bigger */
      try { const r = await fetch(b + '/json/stations/search?' + q, { headers: { accept: 'application/json' }, signal: ac.signal }); if (r.ok) return (await r.json()).filter(jouable); } catch {} finally { clearTimeout(to); } } throw new Error('radio'); };
    const remplir = () => { sel.innerHTML = liste.length ? liste.map((s, i) => `<option value="${i}"${courante && s.stationuuid === courante.stationuuid ? ' selected' : ''}>${esc(s.name.trim().slice(0, 60))}</option>`).join('') : '<option value="">Aucune radio trouvée</option>'; };
    const charger = async (texte = '') => { sel.innerHTML = '<option value="">Chargement…</option>';
      /* a search looks in every country (search box back, owner 8 Dec 2026); without one, the chosen country's list */
      try { liste = await api(new URLSearchParams({ ...(texte ? { name: texte } : { countrycode: pays.value }), hidebroken: 'true', order: 'clickcount', reverse: 'true', limit: '80' })); if (courante && !texte && !liste.some(s => s.stationuuid === courante.stationuuid)) liste.unshift(courante); remplir(); }
      catch { const n = texte.toLowerCase(); liste = RADIO_SECOURS.filter(s => !n || s.name.toLowerCase().includes(n)); if (courante && !texte && !liste.some(s => s.stationuuid === courante.stationuuid)) liste.unshift(courante); remplir(); } };
    const choisir = s => { courante = s; nom.textContent = s.name.trim().slice(0, 60); au.src = s.url_resolved; };
    for (const e of ['playing', 'pause', 'emptied']) au.addEventListener(e, () => z.toggleAttribute('data-joue', !au.paused)); /* the red light of the radio */
    z.querySelector('.radio-choix').onclick = e => { const b = e.target.closest('[data-rd]'); if (!b) return; z.dataset.design = b.dataset.rd; try { localStorage.setItem('mb-radio-design', b.dataset.rd + '|' + radioBase()); } catch { /* private window */ } z.querySelectorAll('[data-rd]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); dispatchEvent(new Event('mb-radio')); };
    RADIO_TEL.addEventListener('change', () => { z.dataset.design = radioDesign(); z.querySelectorAll('[data-rd]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.rd === z.dataset.design))); });
    const jouer = () => { if (!courante) return; et.textContent = 'Connexion…'; au.volume = +$('#radio-vol').value; au.play().then(() => { bt.textContent = '⏸'; bt.setAttribute('aria-label', 'Mettre la radio en pause'); et.textContent = 'En direct'; }).catch(() => { et.textContent = 'Cette radio ne répond pas, choisissez-en une autre.'; }); };
    const pause = () => { au.pause(); bt.textContent = '▶'; bt.setAttribute('aria-label', 'Écouter la radio'); et.textContent = 'En pause'; };
    bt.onclick = () => au.paused ? jouer() : pause();
    $('#radio-vol').oninput = e => { au.volume = +e.target.value; };
    sel.onchange = () => { const s = liste[+sel.value]; if (!s) return; choisir(s); jouer(); };
    pays.onchange = () => { if ($('#radio-q')) $('#radio-q').value = ''; charger(); };
    { const q = $('#radio-q'); let tq; if (q) { const go = () => charger(q.value.trim()); q.closest('form').onsubmit = e => { e.preventDefault(); clearTimeout(tq); go(); }; q.oninput = () => { clearTimeout(tq); tq = setTimeout(go, 450); }; } }
    au.onerror = () => { if (au.src) et.textContent = 'Cette radio ne répond pas, choisissez-en une autre.'; };
    /* the shop's default station (RMC / BFM Business, France), then the visitor's country list */
    const D = RADIO_DEF[z.dataset.radio] || RADIO_DEF.antibes;
    (async () => { try { const r = await api(new URLSearchParams({ name: D.q, countrycode: 'FR', hidebroken: 'true', order: 'clickcount', reverse: 'true', limit: '15' }));
        /* the official stream (audio.bfmtv.com/rmcradio… or /bfmbusiness…), shown under its plain name; not RMC Gold / Lounge */
        const s0 = r.find(s => D.url.test(s.url_resolved)) || r.find(s => D.nomRe.test(s.name.trim()) && !D.pas.test(s.name)) || r[0]; if (s0) { if (D.url.test(s0.url_resolved)) s0.name = D.nom; choisir(s0); } } catch {}
      /* directory unreachable: the shop's station from the built-in list */
      if (!courante) { const s1 = RADIO_SECOURS.find(s => D.url.test(s.url_resolved)); if (s1) choisir(s1); }
      await charger(); if (!courante && liste[0]) choisir(liste[0]); remplir(); if (!courante) et.textContent = 'Radios indisponibles pour le moment'; })();
  }
  /* the band at the top of the page, moved into the free space of the menu bar right of Notre Histoire on wide screens
     when it fits (owner 7-8 Dec 2026); BFM Business on Boon Business and at Sophia, RMC at Antibes */
  /* Google reviews with the customers' photos, large, on the home page and Menu Business of V1, V2 and V3 (owner, 14 Dec 2026).
     Texts and photos: /api/v2/config (server/v2.mjs, or the list saved in the admin). Each card opens Google: its own link when the admin has one, else the reviews of the Antibes page. */
  const GOOGLE_AVIS = 'https://www.google.com/maps/search/?api=1&query=MamaBoon+Antibes&query_place_id=ChIJ75XS_afVzRIRXKOzg6o8asg';
  /* owner, 14 Dec 2026: "add the v3 intro section to v1 above Menu Gourmet". Same texts and buttons as V3's home banner, in V1's own code (V1 loads no V2 file). */
  function introV3() {
    const men = $('#traiteur'); if (V2() || !men || $('#intro-v3')) return;
    const en = LANGUE === 'en', T = (f, e) => en ? e : f, svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const I = { sac: '<path d="M5 8h14l1 12H4Z M8.5 8V6.5a3.500 3.500 0 0 1 7 0V8"/>', camion: '<path d="M2 6h12v10H2Z M14 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>', equipe: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.500"/><path d="M15.500 14.200A5 5 0 0 1 21 19"/>', lieu: '<path d="M12 22s7-7.300 7-12.500a7 7 0 0 0-14 0C5 14.700 12 22 12 22Z"/><circle cx="12" cy="9.500" r="2.500"/>' };
    const COUL = { uber: ['iv-uber', 'Uber Direct', T('Coursier jusqu’à votre adresse', 'Courier to your address')], deliveroo: ['iv-deliv', 'deliveroo express', T('Coursier jusqu’à votre adresse', 'Courier to your address')], cyclo: ['iv-cyclo', '🚲 CycloSophia', T('À vélo-cargo, Sophia Antipolis', 'By cargo bike, Sophia Antipolis')] };
    const z = document.createElement('section'); z.id = 'intro-v3'; z.className = 'iv iv-droite'; z.setAttribute('data-brut', '');
    z.innerHTML = `<div class="iv-g"><div class="iv-a"><img class="iv-logo logo-m" src="${esc(ENS.logo)}" alt="${esc(MARQUE)}"><h2>${T('Le Meilleur du Vietnam et de la France dans votre assiette', 'The best of Vietnam and France on your plate')}</h2><p>${T('Le goût du Vietnam, avec les saveurs des produits locaux.', 'The taste of Vietnam, with the flavours of local produce.')}</p>
      <div class="iv-l">${/* owner, 20 Dec 2026 (V3 screenshot, arrow, « move it on all version »): « Où nous trouver » leaves the order box for the first place of this row */ ''}<a class="iv-ou" href="boutiques.html">${svg(I.lieu)}${T('Où nous trouver', 'Find us')}</a><button type="button" class="iv-membre"></button><a class="iv-insc" href="inscription.html">${T('Inscrivez-vous à nos dégustations<br>gratuites et promotions', 'Sign up for our free tastings<br>and special offers')}</a></div><img class="iv-photo" src="assets/banniere/antibes-boon.webp" width="1600" height="728" alt="${T('Bol MamaBoon, nems et légumes frais face au vieil Antibes', 'MamaBoon bowl, nems and fresh vegetables facing old Antibes')}"></div>
      <div class="iv-b"><h3>${T('Régalez-vous en 2 étapes', 'Enjoy your meal in 2 steps')}</h3>
      <div class="iv-l"><label class="iv-suis">${svg(I.lieu)}<span>${T('Je suis à', 'I am in')}</span><select>${VISIBLES().map(([k, b]) => `<option value="${k}">${esc(b.nom)}</option>`).join('')}</select></label><div class="iv-modes" role="group" aria-label="${T('Retrait ou livraison', 'Pickup or delivery')}"><button type="button" data-iv="retrait">${svg(I.sac)}${T('Retrait', 'Pickup')}</button><button type="button" data-iv="livraison">${svg(I.camion)}${T('Livraison', 'Delivery')}</button></div><span class="iv-lieu"><span class="iv-h">${esc(shop().horaires)}</span></span></div>
      <div class="iv-liv" hidden></div><img class="iv-livimg" src="assets/banniere/livraison-scooter.webp" width="600" height="698" alt="${T('Livraison MamaBoon en scooter', 'MamaBoon delivery by scooter')}" hidden></div></div><aside class="iv-avis" aria-label="${T('Avis Google', 'Google reviews')}" hidden></aside>
      <div class="iv-go"><a class="iv-b1" href="#la-carte">${T('Commander maintenant', 'Order now')}</a></div>`;
    men.before(z);
    const sel = z.querySelector('select'), liv = z.querySelector('.iv-liv'), im = z.querySelector('.iv-livimg');
    const aff = () => { const m = lire('v2-mode', 'retrait'), l = ((CONFIG.coursiers || {})[boutique] || []).filter(k => COUL[k]), c = lire('v2-coursier', ''); sel.value = boutique; z.querySelectorAll('[data-iv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.iv === m)); liv.hidden = m !== 'livraison'; z.querySelector('.iv-livimg').hidden = m !== 'livraison'; /* delivery picture under the box (owner, 16 Dec 2026) */
      const ap = `<a class="iv-tel" ${waBoutique()}>${T('Appeler la boutique', 'Call the shop')}</a>`;
      liv.innerHTML = l.length ? `<p><b>${T('La livraison par :', 'Delivery by:')}</b></p><div class="iv-l">${l.map(k => `<button type="button" class="iv-cou ${COUL[k][0]}" data-iv-cou="${k}" aria-pressed="${c === k}"><b class="notranslate" translate="no">${COUL[k][1]}</b><small>${COUL[k][2]}</small></button>`).join('')}${ap}</div><p>${T('Vous commandez ici, une seule fois. La boutique confirme le prix de la livraison par téléphone.', 'You order here, only once. The shop confirms the delivery price by phone.')}</p>` : `<p>${T('La livraison est fermée pour le moment.', 'Delivery is closed for now.')}</p>${ap}`; liv.prepend(im); /* the picture inside the box, on the right (owner, 16 Dec 2026) */ };
    z.addEventListener('click', e => { const m = e.target.closest('[data-iv]'), k = e.target.closest('[data-iv-cou]'); if (m) { ecrire('v2-mode', m.dataset.iv); aff(); }
      if (k) { ecrire('v2-mode', 'livraison'); ecrire('v2-coursier', k.dataset.ivCou); if (Object.keys(panier).length) { location.href = 'panier.html'; return; } aff(); const n = COUL[k.dataset.ivCou][1].replace(/^🚲 /, ''); toast(T(`Livraison par ${n}. Choisissez vos plats.`, `Delivery by ${n}. Choose your dishes.`)); $('#la-carte')?.scrollIntoView(); } });
    /* owner, 16 Dec 2026 (drawing): on V1's home page THIS selector is the shop choice (the one of the blue bar is hidden there) and it decides
       the menu row: the page reloads on the same page for the chosen shop, it does not jump to Boon Business */
    sel.onchange = () => { ecrire('boutique', sel.value); history.replaceState(null, '', location.pathname + location.search); location.reload(); }; $('#boutique')?.addEventListener('change', () => setTimeout(aff)); aff();
    window.MBCompte?.bouton(z.querySelector('.iv-membre'), en);
    /* owner, 15 Dec 2026 (drawing on V1): no review card, « Régalez-vous en 2 étapes » and the order buttons on the right; Admin > Version du site can bring the card back (v1Haut = carte) */
    /* V4 (owner, 19 Dec 2026, drawing with arrows): « Régalez-vous en 2 étapes » goes up beside the logo, « Commander maintenant » beside the
       two yellow buttons, and the scrolling reviews use the whole width of the banner. */
    /* third drawing (owner, 19 Dec 2026, 01:05): sub-title and yellow buttons kept; one row under them: the yellow buttons, then « Régalez-vous en 2 étapes »,
       then « Commander maintenant » further right */
    if (window.MB_V4) { z.classList.add('iv-v4'); const a = z.querySelector('.iv-a'), bt = a.querySelector(':scope > .iv-l'), l = document.createElement('div');
      l.className = 'iv4-l'; bt.before(l); l.append(bt, z.querySelector('.iv-b'), z.querySelector('.iv-go')); }
    /* V1 (owner, 19 Dec 2026, drawing with arrows): « Régalez-vous en 2 étapes » beside the yellow buttons, « Commander maintenant » right under it;
       the buttons and the Antibes photo stay on the left. Phones: same order as before (buttons, photo, 2 steps, order). */
    else { z.classList.add('iv-v1b'); const a = z.querySelector('.iv-a'), bt = a.querySelector(':scope > .iv-l'), ph = a.querySelector('.iv-photo'), w = document.createElement('div'), g = document.createElement('div'), d = document.createElement('div');
      w.className = 'iv1-bas'; g.className = 'iv1-g'; d.className = 'iv1-d'; bt.before(w); g.append(bt, ph); d.append(z.querySelector('.iv-b'), z.querySelector('.iv-go')); w.append(g, d); }
    if (window.MB_V4) avisBanniere(z, en, T);
    fetch('/api/v2/config').then(r => r.json()).then(o => { if (o.v1Haut !== 'carte' || window.MB_V4) return; z.classList.remove('iv-droite'); const q = (((o.boutiques || {})[boutique] || {}).citations || []).filter(c => c.photo); if (!q.length) return; const LG = LG_AVIS, dit = c => { const t = c.trad || {}, v = t.de !== LG && t[LG]; return v ? [v, T(' · traduit', ' · translated')] : [c.texte, '']; }, mois = m => m ? new Date(m + '-15T12:00:00').toLocaleDateString(en ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' }) : '';
      const a = z.querySelector('.iv-avis'); a.hidden = false; a.innerHTML = `<div class="iv-at"><a href="${GOOGLE_AVIS}" target="_blank" rel="noopener"><img src="assets/google-avis.png" width="178" height="40" alt="${T('Google, 993 avis', 'Google, 993 reviews')}"></a>${q.length > 1 ? `<button type="button" aria-label="${T('Avis suivant', 'Next review')}"></button>` : ''}</div><div class="iv-af"></div><small>Gault&amp;Millau 2024 2025</small>`;
      const b = a.querySelector('button'); let i = 0; const voir = () => { const c = q[i], [tx, tr] = dit(c), ph = c.photos || (c.photo ? [c.photo] : []); if (b) b.textContent = `${i + 1} / ${q.length} ›`; a.querySelector('.iv-af').innerHTML = `<div class="iv-qui"><i aria-hidden="true">${esc([...c.nom][0].toUpperCase())}</i><span><b class="notranslate" translate="no">${esc(c.nom)}</b><small><em role="img" aria-label="${T(`${c.note} étoiles sur 5`, `${c.note} out of 5 stars`)}">${'★'.repeat(c.note)}</em> ${mois(c.mois)}${tr}</small></span></div><a class="iv-tx${ph.length ? '' : ' iv-seul'}" href="${esc(c.lien || GOOGLE_AVIS)}" target="_blank" rel="noopener">${esc(tx)}</a>${ph.length ? `<div class="iv-ph">${ph.slice(0, 2).map(p => `<img src="${esc(p)}" alt="${T('Plat MamaBoon, photo de', 'MamaBoon dish, photo by')} ${esc(c.nom)}">`).join('')}</div>` : ''}`; };
      voir(); const va = () => { i = (i + 1) % q.length; voir(); }, h = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(() => { if (!document.hidden && a.offsetParent && !a.matches(':hover') && !a.contains(document.activeElement)) va(); }, 6000); if (b) b.onclick = () => { clearInterval(h); va(); }; }).catch(() => { /* no review card */ });
  }
  /* V4 (owner, 18 Dec 2026, screenshot: red cross on the banner photo, arrow from « Ils ont adoré » into the banner): the Google reviews
     move inside V1's green banner, in place of the Antibes photo, and scroll by themselves (pause on hover or keyboard focus; still, and
     scrollable by hand, when the visitor asks for reduced motion). The list is shown twice so the loop has no seam; the copy is hidden
     from screen readers and the keyboard. Same reviews and order as the block below the banner, which V4 no longer shows on the home page. */
  function avisBanniere(z, en, T) {
    fetch('/api/v2/config').then(r => r.json()).then(o => {
      const av = c => !!(c.photos && c.photos.length); const l = (((o.boutiques || {})[boutique] || {}).citations || []).filter(av); /* only with a photo (Jeff, 26 Dec 2026) */
      const ph = z.querySelector('.iv-photo'); if (!l.length || !ph || z.querySelector('.iv-defil')) return;
      const LG = LG_AVIS, dit = c => { const t = c.trad || {}, v = t.de !== LG && t[LG]; return v || c.texte; }, mois = m => m ? new Date(m + '-15T12:00:00').toLocaleDateString(en ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' }) : '';
      const carte = (c, copie) => `<li${copie ? ' aria-hidden="true"' : ''}><a href="${esc(c.lien || GOOGLE_AVIS)}" target="_blank" rel="noopener"${copie ? ' tabindex="-1"' : ''}>${av(c) ? `<img src="${esc(c.photos[0])}" alt="${T('Plat MamaBoon, photo de', 'MamaBoon dish, photo by')} ${esc(c.nom)}" loading="lazy" width="400" height="300">` : ''}<span class="ivd-tx"><span class="ivd-qui"><i aria-hidden="true">${esc([...c.nom][0].toUpperCase())}</i><span><b class="notranslate" translate="no">${esc(c.nom)}</b><small>${mois(c.mois)}</small></span></span><span class="ivd-et" role="img" aria-label="${T(`${c.note} étoiles sur 5`, `${c.note} out of 5 stars`)}">${'★'.repeat(c.note)}</span><q>${esc(dit(c))}</q></span></a></li>`;
      const d = document.createElement('div'); d.className = 'iv-defil';
      d.innerHTML = `<div class="ivd-tete"><b>${T('Ils ont adoré, en photos', 'They loved it, in pictures')}</b><a href="${GOOGLE_AVIS}" target="_blank" rel="noopener"><img src="assets/google-avis.png" width="178" height="40" alt="${T('Google, 993 avis', 'Google, 993 reviews')}"></a></div><div class="ivd-fen" tabindex="0" aria-label="${T('Avis Google avec photos, défilement automatique, survolez pour arrêter', 'Google reviews with photos, scrolling, hover to stop')}"><ul class="ivd-piste" style="--n:${l.length}">${l.map(c => carte(c)).join('')}${l.map(c => carte(c, true)).join('')}</ul></div>`;
      ph.replaceWith(d);
    }).catch(() => { /* the photo stays */ });
  }
  async function avisClients() {
    const vue = document.body.dataset.vue || 'traiteur'; if (document.body.dataset.page !== 'trattoria' || !/^(traiteur|business)$/.test(vue) || $('#avis-clients')) return;
    let l = []; try { l = (((await (await fetch('/api/v2/config')).json()).boutiques || {})[boutique] || {}).citations || []; } catch { return; }
    const av = c => !!(c.photos && c.photos.length); l = l.filter(av); /* only with a photo (Jeff, 26 Dec 2026) */ if (!l.length || $('#avis-clients')) return;
    const en = LANGUE === 'en', T = (f, e) => en ? e : f, mois = m => m ? new Date(m + '-15T12:00:00').toLocaleDateString(en ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' }) : '';
    /* reviews in the visitor's language: French or English from the server; other languages are translated by Google Translate from the French text (owner, 14 Dec 2026) */
    const LG = LG_AVIS, dit = c => { const t = c.trad || {}, v = t.de !== LG && t[LG]; return v ? { texte: v, lg: LG, note: LG === 'fr' ? 'Traduit de l’anglais' : 'Translated from French' } : { texte: c.texte, lg: t.de || '', note: '' }; };
    const s = document.createElement('section'); s.className = 'av'; s.id = 'avis-clients';
    s.innerHTML = `<div class="av-tete"><h2 data-brut>${T('Ils ont adoré, en photos', 'They loved it, in pictures')}</h2><a class="av-badge" href="${GOOGLE_AVIS}" target="_blank" rel="noopener"><img src="assets/google-avis.png" width="178" height="40" alt="${T('Google, 993 avis', 'Google, 993 reviews')}"></a><div class="av-fl"><button type="button" data-av="-1" aria-label="${T('Avis précédents', 'Previous reviews')}">‹</button><button type="button" data-av="1" aria-label="${T('Avis suivants', 'Next reviews')}">›</button></div></div>
      <ul class="av-piste" tabindex="0" aria-label="${T('Avis Google avec photos', 'Google reviews with photos')}">${l.map(c => `<li><a href="${esc(c.lien || GOOGLE_AVIS)}" target="_blank" rel="noopener">${av(c) ? `<span class="av-ph${c.photos.length > 1 ? ' av-2' : ''}">${c.photos.slice(0, 2).map(p => `<img src="${esc(p)}" alt="${T('Plat MamaBoon, photo de', 'MamaBoon dish, photo by')} ${esc(c.nom)}" loading="lazy" width="400" height="300">`).join('')}</span>` : ''}<span class="av-tx${av(c) ? '' : ' av-seul'}"><span class="av-qui"><i aria-hidden="true">${esc([...c.nom][0].toUpperCase())}</i><span><b class="notranslate" translate="no" data-brut>${esc(c.nom)}</b><small data-brut>${[mois(c.mois), 'MamaBoon Antibes'].filter(Boolean).join(' · ')}</small></span></span><span class="av-et" role="img" aria-label="${T(`${c.note} étoiles sur 5`, `${c.note} out of 5 stars`)}">${'★'.repeat(c.note)}</span><q${dit(c).lg ? ` lang="${dit(c).lg}"` : ''} data-brut>${esc(dit(c).texte)}</q>${dit(c).note ? `<small class="av-tr" data-brut>${dit(c).note}</small>` : ''}<span class="av-g" data-brut>${T('Voir sur Google', 'See on Google')} ›</span></span></a></li>`).join('')}</ul>`;
    const z = $('#contenu'), v2 = V2() && window.MBV2.prise;
    if (vue === 'business') { const c = !v2 && ($('#tickets') || $('#traiteur')); c ? c.before(s) : z.append(s); } /* business: reviews first, above "Ticket Resto Menu" (owner, 15 Dec 2026) */
    else if (!v2) { if (window.MB_V4) return; /* V4: the reviews are in the banner (avisBanniere) */ const a = $('#traiteur'); a ? a.before(s) : z.append(s); } /* V1 home: reviews above « Nos best sellers » (owner, 17 Dec 2026) */
    else { const a = window.MB_V3 ? $('.v2-une') : $('#v2-ventes') || $('.v2-une'); a ? a.after(s) : z.append(s); }
    const u = s.querySelector('ul'); s.querySelectorAll('[data-av]').forEach(b => { b.onclick = () => { const w = u.firstElementChild.offsetWidth + 18, fin = u.scrollLeft + u.clientWidth >= u.scrollWidth - 4; u.scrollTo({ left: b.dataset.av > 0 && fin ? 0 : u.scrollLeft + b.dataset.av * w, behavior: 'smooth' }); }; });
  }
  function radioEnHaut() {
    const ct = $('#contenu'), ul = $('#menu>ul'); if (!ct || $('#radio')) return;
    /* the station follows the shop: RMC at Antibes on every page, Boon Business included; BFM Business at Sophia (owner, 8 Dec 2026) */
    ct.insertAdjacentHTML('afterbegin', blocRadio(boutique === 'sophia' ? 'sophia' : 'antibes')); lancerRadio();
    const r = $('#radio'), li = document.createElement('li'); li.className = 'radio-li';
    /* owner 13 Dec 2026: the band moves OUT of the menu row and onto the green ".ouverture" line,
       right of "MamaBoon Traiteur : actuellement ouvert". The menu row keeps its full width, so the
       serre/tres-serre squeeze is no longer triggered by the player. */
    const placer = () => { const ov = $('.ouverture'); if (!ov) return;
      if (r.parentNode === li) { ct.prepend(r); li.remove(); }
      const ba = $('.barre'), hh = $('#horaires'); if (r.parentNode === ov || r.parentNode === ba) ct.prepend(r); ba?.classList.remove('avec-radio', 'radio-serre');
      ba?.classList.remove('radio-ligne'); r.classList.remove('dans-menu', 'dans-barre', 'dans-barre-mob', 'dans-barre-ligne', 'avec-nom', 'dans-ouverture', 'sans-vol', 'sans-pays', 'sans-rech', 'mini'); r.style.width = '';
      /* owner, 16 Dec 2026 (V1 phone screenshot, red box: « move the radio up there »): on phones the one radio sits in the
         light-blue top line next to the flag (and the App button when shown); no band lower down. Tight line: country, then name, fold away. */
      if (!V2() && innerWidth <= 620 && ba) { r.classList.add('dans-barre', 'dans-barre-mob', 'sans-rech', 'sans-vol'); ba.classList.add('avec-radio'); ba.append(r);
        /* pages with the « Je suis à » shop picker leave no room on the line: the radio takes its own row inside the same light-blue bar */
        const w = () => r.getBoundingClientRect().width; if (w() < 150) { r.classList.add('dans-barre-ligne'); ba.classList.add('radio-ligne'); }
        if (w() < 250) r.classList.add('sans-pays'); if (w() >= 320) r.classList.add('avec-nom'); return; }
      /* 1270: below it the menu is the swipe strip (owner 10 Dec 2026), the radio stays at the top of the page there */
      if (innerWidth <= 1270 || V2()) return;
      /* owner, 13 Dec 2026 (screenshot, arrow): the band sits in the light-blue top bar, after the app button.
         Owner, 14 Dec 2026 (screenshot, arrow): the opening hours moved next to « Où nous trouver », the band takes the right end.
         When the bar is tight, the app button uses its short label and the hours take two lines. Where it still cannot fit, the green line below is used. */
      if (ba && hh) { const vis = x => x.getBoundingClientRect().width > 0, place = () => { const g = parseFloat(getComputedStyle(ba).columnGap) || 14, d = Math.max(...[...ba.children].filter(vis).map(x => x.getBoundingClientRect().right)); return Math.floor(ba.getBoundingClientRect().right - parseFloat(getComputedStyle(ba).paddingRight) - d - g); };
        let l = place(); if (l < 380) { ba.classList.add('radio-serre'); l = place(); }
        if (l >= 230) { const w = Math.min(520, l); r.style.width = w + 'px'; r.classList.add('sans-rech', 'dans-barre'); r.classList.toggle('sans-vol', w < 380); r.classList.toggle('mini', w < 300); ba.classList.add('avec-radio'); ba.append(r); return; }
        ba.classList.remove('radio-serre'); }
      /* Measured 13 Dec 2026: the top strip (.barre) has only ~228px free at 1920 - putting the band
         there broke the opening hours onto 3 lines. This green line carries just the status text, so
         the full band fits. Never the search box, always the country (owner 8 Dec 2026). */
      const pris = [...ov.children].filter(x => x !== r && x.offsetParent).reduce((t, x) => t + x.getBoundingClientRect().width, 0);
      const libre = ov.clientWidth - pris - 40; if (libre < 260) return;
      const larg = Math.min(560, libre);
      r.style.width = larg + 'px'; r.classList.add('sans-rech'); r.classList.toggle('sans-vol', larg < 380); r.classList.toggle('mini', larg < 300);
      r.classList.add('dans-ouverture'); ov.append(r); };
    placer(); addEventListener('resize', () => setTimeout(placer, 80)); $('#boutique')?.addEventListener('change', () => setTimeout(placer, 80)); document.fonts?.ready.then(placer);
  }

  /* ── franchise map (owner, 7 Dec 2026): France + a Côte d'Azur zoom, our shops and the cities targeted for a franchise.
     Inline SVG from real lon/lat (equirectangular, x scaled by cos 46.5°), no map service, nothing to allow in the CSP. ── */
  const FR_PT = (lon, lat) => [+((lon + 5) * 27.52).toFixed(1), +((51.3 - lat) * 40).toFixed(1)];
  const FR_CONTOUR = [[2.37,51.05],[2.55,51.09],[3.0,50.78],[3.25,50.7],[3.6,50.5],[4.15,50.0],[4.8,50.15],[4.85,49.8],[5.4,49.6],[6.0,49.45],[6.4,49.47],[7.0,49.15],[7.6,49.05],[8.2,48.97],[7.8,48.5],[7.55,47.95],[7.55,47.58],[7.0,47.45],[6.9,47.35],[6.45,46.95],[6.1,46.6],[6.15,46.25],[6.6,46.4],[6.8,46.4],[6.85,46.15],[7.05,45.9],[6.8,45.65],[7.15,45.25],[6.6,45.1],[6.95,44.55],[6.9,44.4],[7.0,44.15],[7.7,44.1],[7.53,43.79],
    [7.42,43.74],[7.3,43.69],[7.2,43.66],[7.14,43.55],[7.07,43.57],[7.02,43.55],[6.94,43.5],[6.86,43.43],[6.77,43.41],[6.68,43.33],[6.72,43.26],[6.66,43.2],[6.53,43.17],[6.37,43.13],[6.18,43.09],[6.15,43.03],[6.06,43.08],[5.93,43.1],[5.8,43.11],[5.6,43.17],[5.5,43.2],[5.36,43.25],[5.3,43.34],[5.15,43.33],[4.85,43.35],[4.6,43.45],[4.1,43.55],[3.6,43.35],[3.1,43.05],[3.05,42.6],[3.17,42.43],
    [2.5,42.35],[1.75,42.5],[1.45,42.6],[0.7,42.85],[0.0,42.7],[-0.75,42.95],[-1.4,43.05],[-1.78,43.37],[-1.55,43.5],[-1.25,44.2],[-1.25,44.65],[-1.1,45.5],[-1.2,45.85],[-1.15,46.16],[-1.8,46.5],[-2.15,46.9],[-2.2,47.27],[-2.9,47.5],[-3.5,47.7],[-4.35,47.8],[-4.7,48.05],[-4.78,48.4],[-4.6,48.6],[-3.9,48.7],[-3.0,48.8],[-2.5,48.6],[-1.95,48.65],[-1.4,48.65],[-1.6,48.9],[-1.95,49.7],[-1.6,49.65],[-1.25,49.7],[-1.15,49.35],[-0.2,49.3],[0.15,49.45],[0.6,49.85],[1.4,50.05],[1.6,50.4],[1.6,50.85],[1.85,50.95]];
  const FR_CORSE = [[9.4,43.0],[9.55,42.7],[9.55,42.15],[9.35,41.65],[9.15,41.38],[8.75,41.6],[8.6,42.1],[8.55,42.4],[8.8,42.65],[9.3,42.7]];
  const FR_BOUTIQUES = [['Antibes', 7.125, 43.58], ['Sophia Antipolis', 7.05, 43.62]];
  /* zone, cities [name, lon, lat, Côte d'Azur zoom label: [dx, dy, anchor, leader line]] — dense around Antibes, so callouts */
  const FR_ZONES = [
    ['Côte d’Azur', [['Nice', 7.26, 43.70, [2.9, 3.6, 'start']], ['Cannes', 7.01, 43.55, [0, 5.2, 'middle', 1]], ['Grasse', 6.92, 43.66, [-1.5, .8, 'end']], ['Cagnes-sur-Mer', 7.15, 43.66, [0, -8.1, 'middle', 1]], ['Menton', 7.50, 43.78, [0, -1.6, 'middle']], ['Saint-Raphaël · Fréjus', 6.77, 43.42, [-1.3, .8, 'end']], ['Saint-Tropez', 6.64, 43.27, [-1.3, .8, 'end']], ['Toulon', 5.93, 43.12, [0, -1.6, 'middle']], ['Marseille', 5.37, 43.30, [0, -1.6, 'middle']], ['Aix-en-Provence', 5.45, 43.53, [0, -1.6, 'middle']]]],
    ['Paris et alentours', [['Paris', 2.35, 48.86], ['Boulogne-Billancourt', 2.24, 48.84], ['La Défense', 2.24, 48.89], ['Versailles', 2.13, 48.80], ['Saint-Denis', 2.36, 48.94]]],
    ['Biarritz et Pays basque', [['Biarritz', -1.56, 43.48], ['Bayonne', -1.47, 43.49], ['Anglet', -1.52, 43.50], ['Saint-Jean-de-Luz', -1.66, 43.39], ['Hossegor', -1.40, 43.66], ['Dax', -1.05, 43.71], ['Pau', -0.37, 43.30]]],
    ['Lyon et les Alpes', [['Lyon', 4.83, 45.76], ['Villeurbanne', 4.88, 45.77], ['Annecy', 6.13, 45.90], ['Grenoble', 5.72, 45.19]]],
    ['Bordeaux', [['Bordeaux', -0.58, 44.84], ['Arcachon', -1.17, 44.66]]],
    ['Lille', [['Lille', 3.06, 50.63], ['Roubaix', 3.17, 50.69]]],
    ['Et aussi', [['Toulouse', 1.44, 43.60], ['Montpellier', 3.88, 43.61], ['Nantes', -1.55, 47.22], ['Strasbourg', 7.75, 48.58]]]];
  /* labels on the France view: [text, lon, lat, side] */
  const FR_ETIQ = [['Paris et alentours', 2.35, 48.86, 'd'], ['Lille', 3.06, 50.63, 'd'], ['Strasbourg', 7.75, 48.58, 'b'], ['Nantes', -1.55, 47.22, 'd'], ['Lyon', 4.83, 45.76, 'd'], ['Annecy', 6.13, 45.90, 'h'], ['Grenoble', 5.72, 45.19, 'd'], ['Bordeaux', -0.58, 44.84, 'd'], ['Biarritz', -1.56, 43.48, 'h'], ['Pau', -0.37, 43.30, 'b'], ['Toulouse', 1.44, 43.60, 'h'], ['Montpellier', 3.88, 43.61, 'b']];
  const carteFrance = () => {
    const d = l => 'M' + l.map(p => FR_PT(...p).join(' ')).join('L') + 'Z', terre = `<path class="fc-terre" d="${d(FR_CONTOUR)}"/><path class="fc-terre" d="${d(FR_CORSE)}"/>`;
    const etiq = (t, x, y, c, f) => { const o = { d: [f * .55, f * .35, 'start'], g: [-f * .55, f * .35, 'end'], h: [0, -f * .6, 'middle'], b: [0, f * 1.25, 'middle'] }[c || 'd']; return `<text x="${(x + o[0]).toFixed(1)}" y="${(y + o[1]).toFixed(1)}" text-anchor="${o[2]}" font-size="${f}">${esc(t)}</text>`; };
    /* our shops = the MamaBoon logo (hat mascot) instead of a red star (owner, 8 Dec 2026) */
    const etoile = (x, y, r, n = '') => `<g class="fc-shop-logo"><circle cx="${x}" cy="${y}" r="${(r * 1.12).toFixed(2)}"/><image href="assets/embleme.png" x="${(x - r).toFixed(2)}" y="${(y - r).toFixed(2)}" width="${(2 * r).toFixed(2)}" height="${(2 * r).toFixed(2)}"><title>MamaBoon ${esc(n)}</title></image></g>`;
    const villes = FR_ZONES.flatMap(([z, l]) => l.map(v => [z, ...v]));
    /* France view */
    const vF = `<svg class="fc-svg fc-france" viewBox="0 0 410 405" role="img" aria-label="Carte de France : nos boutiques à Antibes et Sophia Antipolis, et les villes ciblées pour une franchise">${terre}
      <g class="fc-pts">${villes.map(([z, n, lo, la]) => { const [x, y] = FR_PT(lo, la); return `<circle cx="${x}" cy="${y}" r="4"><title>${esc(n)} · ${esc(z)}</title></circle>`; }).join('')}</g>
      <g class="fc-txt">${FR_ETIQ.map(([t, lo, la, c]) => etiq(t, ...FR_PT(lo, la), c, 12)).join('')}</g>
      ${FR_BOUTIQUES.map(([n, lo, la]) => etoile(...FR_PT(lo, la), 12, n)).join('')}
      <g class="fc-zone" data-fr-vue="azur" tabindex="0" role="button" aria-label="Zoomer sur la Côte d’Azur"><rect x="${FR_PT(5.2, 0)[0]}" y="${FR_PT(0, 44.05)[1]}" width="${(FR_PT(7.7, 0)[0] - FR_PT(5.2, 0)[0]).toFixed(1)}" height="${(FR_PT(0, 42.95)[1] - FR_PT(0, 44.05)[1]).toFixed(1)}" rx="8"/>${etiq('Côte d’Azur', ...FR_PT(6.45, 44.05), 'h', 13)}</g></svg>`;
    /* Côte d'Azur zoom: same projection, smaller window */
    const [ax, ay] = FR_PT(4.9, 44.15), [bx, by] = FR_PT(7.75, 42.95), F = 2.4;
    const callout = (n, x, y, [dx, dy, an, trait], f = F) => `${trait ? `<line class="fc-trait" x1="${x}" y1="${y}" x2="${(x + dx).toFixed(1)}" y2="${(y + dy + (dy < 0 ? .5 : -f * .8)).toFixed(1)}"/>` : ''}<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${an}" font-size="${f}">${esc(n)}</text>`;
    const vA = `<svg class="fc-svg fc-azur" viewBox="${ax} ${ay} ${(bx - ax).toFixed(1)} ${(by - ay).toFixed(1)}" role="img" aria-label="Zoom Côte d’Azur" hidden>${terre}
      <g class="fc-pts">${FR_ZONES[0][1].map(([n, lo, la]) => { const [x, y] = FR_PT(lo, la); return `<circle cx="${x}" cy="${y}" r=".75"><title>${esc(n)}</title></circle>`; }).join('')}</g>
      <g class="fc-txt">${FR_ZONES[0][1].map(([n, lo, la, c]) => callout(n, ...FR_PT(lo, la), c)).join('')}${callout('Antibes', ...FR_PT(7.125, 43.58), [4.3, 4.4, 'start', 1], F * 1.15)}${callout('Sophia Antipolis', ...FR_PT(7.05, 43.62), [-10.1, -6.6, 'middle', 1], F * 1.15)}</g>
      ${FR_BOUTIQUES.map(([n, lo, la]) => etoile(...FR_PT(lo, la), 2.4, n)).join('')}<text class="fc-mer" x="${FR_PT(6.2, 0)[0]}" y="${FR_PT(0, 43.0)[1]}" text-anchor="middle" font-size="${F * 1.1}">Mer Méditerranée</text></svg>`;
    return `<figure class="fr-carte" aria-labelledby="fc-t"><figcaption><b id="fc-t">Où ouvrir votre MamaBoon ?</b><span class="fc-onglets" role="group" aria-label="Vue de la carte"><button type="button" data-fr-vue="france" aria-pressed="true">France</button><button type="button" data-fr-vue="azur" aria-pressed="false">Côte d’Azur</button></span></figcaption>
      ${vF}${vA}<p class="fc-leg"><span><img class="fc-l-logo" src="assets/embleme.png" alt="" width="20" height="20" aria-hidden="true"> Nos boutiques : Antibes, Sophia Antipolis</span><span><i class="fc-l-pt" aria-hidden="true"></i> Villes ciblées pour une franchise</span></p>
      <ul class="hors-ecran">${FR_ZONES.map(([z, l]) => `<li>${esc(z)} : ${l.map(v => esc(v[0])).join(', ')}</li>`).join('')}</ul></figure>`;
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-fr-vue]'); if (!b) return; const v = b.dataset.frVue, f = b.closest('.fr-carte'); if (!f) return;
    f.querySelector('.fc-france').toggleAttribute('hidden', v !== 'france'); f.querySelector('.fc-azur').toggleAttribute('hidden', v !== 'azur'); /* SVG has no .hidden property */
    f.querySelectorAll('.fc-onglets button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.frVue === v))); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-fr-vue]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });

  /* accepted cards, small drawn badges (owner, 7 Dec 2026) */
  const CARTE_SVG = {
    cb: ['CB', '<rect width="46" height="30" rx="5" fill="#1b4f8c"/><path d="M23 0h18a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H23z" fill="#1aa37a"/><text x="23" y="20.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="14" fill="#fff">CB</text>'],
    visa: ['Visa', '<rect width="46" height="30" rx="5" fill="#fff"/><text x="23" y="20.5" text-anchor="middle" font-family="Arial,sans-serif" font-style="italic" font-weight="900" font-size="14" fill="#1a1f71">VISA</text>'],
    mc: ['Mastercard', '<rect width="46" height="30" rx="5" fill="#fff"/><circle cx="18.5" cy="15" r="9" fill="#eb001b"/><circle cx="27.5" cy="15" r="9" fill="#f79e1b" opacity=".9"/>'],
    amex: ['American Express', '<rect width="46" height="30" rx="5" fill="#2e77bc"/><text x="23" y="19.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="11" fill="#fff">AMEX</text>']
  };
  const cartes = l => l.map(k => `<svg class="carte-b" viewBox="0 0 46 30" width="46" height="30" role="img" aria-label="${CARTE_SVG[k][0]}"><title>${CARTE_SVG[k][0]}</title>${CARTE_SVG[k][1]}</svg>`).join('');
  /* a French number: phones call it, computers open WhatsApp (owner, 7 Dec 2026) */
  const TACTILE = () => matchMedia('(pointer: coarse)').matches;
  const intl = n => '33' + n.replace(/\D/g, '').replace(/^0/, ''), waLien = n => 'https://wa.me/' + intl(n);
  const appelOuWa = n => TACTILE() ? 'tel:+' + intl(n) : waLien(n);
  const photoPlat = p => {
    if (p.photo || p.nouveau) return p.photo || '';
    const [s, i] = p.id.split('-');
    if (s !== 'aussi') return 'assets/carte/' + p.id + '.webp';
    const f = PHOTOS_AUSSI[i]; return f ? 'assets/' + (f.includes('.') ? f : f + '.webp') : '';
  };
  const btnAjout = (ids, cls = 'btn vert') => `<button class="${cls}" data-ajout="${ids}">Ajouter au panier</button>`;
  /* owner, 14 Dec 2026: V1 dish cards like V3: photo on top, price left, "+" right, then a counter once the dish is in the basket */
  const actPlat = id => panier[id] ? `<span class="pl-pas"><button type="button" data-fixer="${id}" data-q="${panier[id] - 1}" aria-label="Retirer un ${esc(produit(id)?.nom || '')}">−</button><b>${panier[id]}</b><button type="button" data-fixer="${id}" data-q="${panier[id] + 1}" aria-label="Ajouter un ${esc(produit(id)?.nom || '')}">+</button></span>` : btnAjout(id, 'plus');
  const platLigne = p => `<li id="plat-${p.id}" class="plat${p.indispo || enRupture(p.id) ? ' off' : ''}">${photoPlat(p) ? `<img src="${photoPlat(p)}" alt="">` : ''}<div><h3>${p.nom}${p.vegetal ? ' <span class="feuille" title="Végétal ou végétarien">végé</span>' : ''}</h3><p class="prix">${p.prix ? euro(p.prix) : '<span>Prix en boutique</span>'}${enRupture(p.id) ? ' <span class="indispo">Épuisé</span>' : p.indispo ? ' <span class="indispo">Indisponible en ligne</span>' : ''}</p><p>${p.desc}</p>${p.allergenes ? `<p class="allergenes">Allergènes : ${p.allergenes}</p>` : ''}${p.origine ? `<p class="allergenes"><span>Origine de la viande :</span> <span>${esc(p.origine)}</span></p>` : p.viande ? '<p class="allergenes">Origine de la viande : à demander en boutique</p>' : ''}${p.alcool ? `<p class="allergenes">${TXT_18}</p>` : ''}<div class="pl-b"${p.prix ? ` data-pl="${p.id}"` : ''}>${p.prix ? (enRupture(p.id) || p.indispo && !vendable(p.id) ? '' : actPlat(p.id)) : lienZelty('Commander en ligne', 'plus')}</div></div></li>`;


  /* ── dish filter (owner, 7 Dec 2026): type of dish, no pork, price order. One bar in each tool (Ticket Resto, Composer,
     Menus Équipe, team calculator), all kept in sync. Type = the main dish; no pork and Végétarien also apply to entrées,
     desserts and drinks. Plat du jour (unknown content) is left out when no pork or Végétarien is on. ── */
  const FP = { type: '', sansPorc: false, tri: 'asc' }, fpAbonnes = [];
  const FP_TYPES = [['', 'Tous les plats'], ['banhmi', 'Sandwichs (bánh mì)'], ['coms', 'Riz (cơm)'], ['boons', 'Bò bún'], ['salade', 'Salades'], ['vege', 'Végétarien']];
  const FP_VIANDE = /porc|poulet|bœuf|boeuf|canard|crevette|poisson|langouste|jambon|lardon|saucisse|pork|chicken|beef|duck|shrimp|prawn|fish|lobster|\bham\b|bacon|sausage/i;
  const fpPlat = id => id === MENU_BANH_BAO.id ? { id, nom: MENU_BANH_BAO.nom, desc: 'bánh bao porc' } : CARTE.flatMap(s => s.plats).find(p => p.id === id) || horsCarte(id);
  const fpCote = id => /^(entrees|desserts|boissons)-/.test(id) || id === AJOUT.id;
  const fpTexte = p => (p.nom + ' ' + (p.desc || '')).toLowerCase();
  const fpPorc = p => !p || /^jour-/.test(p.id) || /porc|jambon|lardon|pork|\bham\b|bacon/i.test(fpTexte(p));
  const fpVege = p => !!p && !/^jour-/.test(p.id) && (!!p.vegetal || (!FP_VIANDE.test(fpTexte(p)) && /tofu|végé|vegan|vegetarian/i.test(fpTexte(p))));
  const fpType = p => !p ? '' : /salade/i.test(p.nom) ? 'salade' : (p.id.match(/^(banhmi|coms|boons)-/) || [])[1] || '';
  const fpOkPlat = (id, cote = fpCote(id)) => { const p = fpPlat(id); if (FP.sansPorc && fpPorc(p)) return false;
    if (cote) return FP.type !== 'vege' || !p || !FP_VIANDE.test(fpTexte(p));
    if (!FP.type) return true; return FP.type === 'vege' ? fpVege(p) : fpType(p) === FP.type; };
  const fpOkIds = ids => fpOkPlat(ids[0]) && ids.slice(1).every(id => fpOkPlat(id, true));
  const fpActif = () => !!FP.type || FP.sansPorc;
  const fpTri = (l, prix) => [...l].sort((a, b) => (FP.tri === 'desc' ? -1 : 1) * (prix(a) - prix(b)));
  const fpVide = () => FP.type === 'salade' ? 'Aucune salade pour l’instant.' : 'Aucun plat avec ce filtre.';
  /* the voucher budget box has one dropdown, « Votre Style »: the dish types and « Sans porc » (owner, 29 Dec 2026) */
  const fpStyle = () => FP.sansPorc && !FP.type ? 'sansporc' : FP.type;
  const fpSync = sauf => $$('[data-fp]').forEach(x => { if (x === sauf) return; if (x.type === 'checkbox') x.checked = FP[x.dataset.fp]; else x.value = x.dataset.fp === 'style' ? fpStyle() : FP[x.dataset.fp]; });
  const barreFP = cls => cls === 'fp-tr' ? `<div class="fp fp-tr" role="group" aria-label="Filtrer les plats"><label class="fp-type"><span class="hors-ecran">Votre Style</span><select data-fp="style">${[['', 'Votre Style'], ...FP_TYPES.slice(1), ['sansporc', 'Sans porc']].map(([v, t]) => `<option value="${v}"${fpStyle() === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="fp-tri"><span class="hors-ecran">Trier</span><select data-fp="tri"><option value="asc">Prix croissant</option><option value="desc"${FP.tri === 'desc' ? ' selected' : ''}>Prix décroissant</option></select></label></div>`
    : `<div class="fp ${cls || ''}" role="group" aria-label="Filtrer les plats"><label class="fp-type"><span class="hors-ecran">Type de plat</span><select data-fp="type">${FP_TYPES.map(([v, t]) => `<option value="${v}"${FP.type === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="fp-porc"><input type="checkbox" data-fp="sansPorc"${FP.sansPorc ? ' checked' : ''}> <span>Sans porc</span></label><label class="fp-tri"><span class="hors-ecran">Trier</span><select data-fp="tri"><option value="asc">Prix croissant</option><option value="desc"${FP.tri === 'desc' ? ' selected' : ''}>Prix décroissant</option></select></label></div>`;
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.fp; if (!k) return;
    if (k === 'style') { FP.sansPorc = e.target.value === 'sansporc'; FP.type = FP.sansPorc ? '' : e.target.value; } else FP[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    fpSync(e.target);
    fpAbonnes.forEach(f => { try { f(); } catch (err) { console.warn('filtre', err); } }); }); /* one tool missing from the page must not stop the others */

  /* ── « Toute la carte » (owner, 16 Dec 2026): V1 gets V2's menu layout (same families, search, diet, price order, coloured categories), and on V1, V2 and V3
     the other menus of the shop sit next to the title: Sophia = Ticket Resto, team; Antibes = Croisière, Ticket Resto, team ── */
  const FAMILLES = window.MB_RESTO ? CARTE.map(s => [s.id, s.nom]) : [['boons', 'Boons'], ['banhmi', 'Bánh mì'], ['coms', 'Cơm'], ['entrees', 'Nems'], ['aussi', 'Phở et plus'], ['desserts', 'Desserts'], ['boissons', 'Boissons']];
  const familles = () => (window.MB_ORDRE?.(s => s.id) || (l => l))([...FAMILLES.map(([id, nom]) => { const s = CARTE.find(x => x.id === id); return s && { ...s, nom: s.renomme || nom }; }), ...CARTE.filter(s => !FAMILLES.some(f => f[0] === s.id))].filter(s => s && s.plats.length));
  /* ici = the menu shown on this page; its pill is left out (owner, 16 Dec 2026: the same title row on « Toute la carte », Menu Ticket Resto and Menu d'équipe) */
  /* groups on V1, V2 and V4 (owner, 24 Dec 2026): the group and its paid basket are V3's, so the button opens V3 with the same shop, language and basket */
  const BARRE = { sophia: ['entreprise', 'groupe', 'livraison', 'devis', 'promo'], antibes: ['croisiere', 'tickets', 'groupe', 'devis', 'promo'] };
  { const ferme = (sauf, retour) => $$('.tc-ent>button[aria-expanded=true]').forEach(b => { if (b === sauf) return; b.setAttribute('aria-expanded', 'false'); b.nextElementSibling.hidden = true; if (retour) b.focus(); });
    document.addEventListener('click', e => { const b = e.target.closest?.('[data-ent]'); ferme(b); if (b) { const o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o); b.nextElementSibling.hidden = !o; } }); document.addEventListener('keydown', e => { if (e.key === 'Escape') ferme(null, true); }); }
  const lienGroupe = v => { const s = window.MB_SITE_V3 || '', q = new URLSearchParams({ ...(s ? {} : { ui: 'v3' }), ...(v === 'promo' ? { promo: 1 } : { groupe: v }), gb: boutique, ...(nbArticles() ? { gp: Object.entries(panier).map(([id, n]) => id + '.' + n).join('~') } : {}), ...(LANGUE === 'en' && !GT ? { lang: 'en' } : {}) }); return esc(`${s}/index.html?${q}#la-carte`); };
  document.addEventListener('click', e => { const a = e.target.closest?.('[data-vers-groupe]'); if (a) { const t = document.createElement('textarea'); t.innerHTML = lienGroupe(a.dataset.versGroupe); a.href = t.value; } }, true);
  const autresMenus = (ici = 'carte') => { const T = (f, e) => LANGUE === 'en' ? e : f, sv = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const L = [['carte', 'tc-ca', 'index.html#la-carte', '<path d="M3 11h18a9 9 0 0 1-18 0Z M8 7.500c0-2 2-2 2-4 M13 7.500c0-2 2-2 2-4"/>', T('À la carte', 'Full menu')], ...(boutique === 'antibes' ? [['croisiere', 'tc-cr', 'croisiere.html', '<circle cx="12" cy="5" r="2.500"/><path d="M12 7.500V21M8 11h8M4 14a8 8 0 0 0 16 0"/>', T('Menu Croisière', 'Cruise menu')]] : []),
      ['tickets', 'tc-tr', 'business.html#tickets', '<path d="M5 8h14l1 12H4Z M8.500 8V6.500a3.500 3.500 0 0 1 7 0V8"/>', T('Menu Ticket Resto', 'Ticket Resto menu')], ['equipe', 'tc-eq', 'business.html#calc-equipe', '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.500"/><path d="M15.500 14.200A5 5 0 0 1 21 19"/>', T('Menu d’équipe', 'Team menu')]];
    const kiosque = /(^|\.)kiosk\./i.test(location.hostname) || params.get('kiosque') === '1', /* the kiosk has the website's buttons (owner, 30 Dec 2026); inside the counter app, whose own bar has them, it does not */ sans = kiosque && (!window.MB_V3 || params.get('caisse') === '1'), G3 = (c, type, v, d, n) => sans ? '' : window.MB_V3 ? `<button type="button" class="${c}" data-groupe="${type}" aria-haspopup="dialog">${sv(d)}${n}</button>` : `<a class="${c}" data-vers-groupe="${v}" href="${lienGroupe(v)}">${sv(d)}${n}</a>`;
    const LG = G3('tc-lg', 'GROUP_DELIVERY', 'livraison', '<path d="M2 6h12v10H2Z M14 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>', T('Livraison groupée', 'Group delivery'));
    /* which buttons, in which order, for this shop (owner, 24 Dec 2026): the list saved in the admin, else BARRE */
    const F = { ...Object.fromEntries(L.map(([k, c, h, d, n]) => [k, k === ici ? '' : `<a class="${c}" href="${h}">${sv(d)}${n}</a>`])),
      /* « Menu Business » (owner, 24 Dec 2026): Ticket Resto and team menus under one button, then « Livraison groupée » (27 Dec 2026). On those pages the bar has neither (the choice is just below) and Last Minute Promotion comes right after « À la carte » */
      entreprise: ['tickets', 'equipe'].includes(ici) ? '' : `<div class="tc-ent"><button type="button" aria-expanded="false" data-ent>${sv('<path d="M4 21V5h10v16M14 10h6v11M2 21h20M7.500 9h3M7.500 13h3M7.500 17h3"/>')}<span>${T('Menu Business', 'Business menus')}</span><i aria-hidden="true">▾</i></button><div class="tc-ent-l" hidden>${L.filter(x => x[0] === 'tickets' || x[0] === 'equipe').map(([, c, h, d, n]) => `<a class="${c}" href="${h}">${sv(d)}${n}</a>`).join('')}${LG}</div></div>`,
      groupe: G3('tc-cg', 'GROUP_PICKUP', 'retrait', '<path d="M3 9h11l1 12H2Z M5.500 9V7a3 3 0 0 1 6 0v2 M15 6h5l1 15h-3"/>', T('Commande groupée', 'Group order')), livraison: LG,
      devis: `<button type="button" class="tc-gc" data-devis>${sv('<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7.500M10 7.500h4M4 20h16"/>')}${T('Grande Commande', 'Large order')}</button>`,
      /* always there, last, at every shop (owner, 24 Dec 2026); with nothing on sale its panel says so and shows examples */
      promo: sans ? '' : (h => window.MB_V3 ? `<button type="button" class="tc-lm" aria-haspopup="dialog">${h}</button>` : `<a class="tc-lm" data-vers-groupe="promo" href="${lienGroupe('promo')}">${h}</a>`)(sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>') + '<span>Last Minute Promotion</span>') };
    return `<nav class="tc-menus" aria-label="${T('Nos autres menus', 'Our other menus')}" data-brut>${ici === 'carte' ? '' : F.carte}${((CONFIG.barre || {})[boutique] || BARRE[boutique] || BARRE.sophia).filter(k => !(kiosque && !sans && ['groupe', 'livraison', 'devis'].includes(k)) /* the kiosk without the group buttons and « Grande Commande » (owner, 30 Dec 2026) */).filter(k => ici === 'carte' || !['entreprise', 'tickets', 'equipe'].includes(k)).sort((a, b) => ici === 'carte' ? 0 : (b === 'promo') - (a === 'promo')).map(k => F[k] || '').join('')}</nav>`; };
  /* ── everything opens under the bar (owner, 24 Dec 2026: « make all menus show under this bar »), on every version ──
     The dish menus are the site's own pages (business.html, croisiere.html) in a frame of the same address, without header (?dans=1): same basket, no second code.
     The panels (group, promotion, large order) are their usual dialogs, shown in the page instead of over it; without a bar on the page they stay pop-ups. */
  const DANS = params.get('dans') === '1' && window.self !== window.top;
  const laBarre = () => $$('.tc-tete').find(t => $('.tc-menus', t) && t.offsetParent !== null);
  const sousQuoi = t => { const b = t.nextElementSibling; return b?.classList.contains('g-bande') ? b : t; };
  const KIOSQUE_ICI = !!window.MB_MINI || /(^|\.)kiosk\./i.test(location.hostname) || params.get('kiosque') === '1';
  const marquer = c => $$('.tc-menus .tc-vu').forEach(x => x.classList.remove('tc-vu')) || (c && $$('.tc-menus ' + c).forEach(x => (x.closest('.tc-ent')?.querySelector('button') || x).classList.add('tc-vu')));
  const montrerBarre = t => { const y = t.getBoundingClientRect().top, h = Math.max(96, (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--v2-bande')) || 0) + 12); if (y < h - 26 || y > innerHeight * .6) scrollTo({ top: scrollY + y - h, behavior: 'instant' }); };
  /* the way back sits in the shop bar, after « Commander pour plus tard »; without that bar it stays above the menu. js/groupe.js redraws the bar, hence the event */
  let retour = null; const placerRetour = () => { const z = $('#la-carte.sous-ouvert'), m = z && $('.sous-menu', z); if (!retour || !m) return; const p = $('.g-bande:not([hidden]) .g-pills>div', z); retour.classList.toggle('g-pill', !!p); if (p) { if (retour.parentNode !== p) p.append(retour); } else if (retour.parentNode !== m) m.prepend(retour); };
  addEventListener('mb-bandes', placerRetour);
  const fermerMenu = () => { const z = $('#la-carte.sous-ouvert'); if (!z) return; retour?.remove(); retour = null; z.classList.remove('sous-ouvert'); $('.sous-menu', z)?.remove(); marquer(); };
  const fermerPanneaux = sauf => $$('dialog.sous[open]').forEach(d => { if (d !== sauf) d.close(); });
  /** Shows a dialog under the bar. False when the page has no bar (basket): the caller opens it as a pop-up. */
  window.MB_SOUS = (d, bouton) => { const t = laBarre(); if (!t || DANS || KIOSQUE_ICI) { d.classList.remove('sous'); if (d.parentElement !== document.body) document.body.append(d); return false; }
    fermerMenu(); fermerPanneaux(d); const a = sousQuoi(t); if (a.nextElementSibling !== d) a.after(d); d.classList.add('sous'); if (!d.dataset.sous) { d.dataset.sous = '1'; d.addEventListener('close', () => { if (d.classList.contains('sous') && !$('dialog.sous[open],.sous-menu')) marquer(); }); }
    d.show(); marquer(bouton); montrerBarre(t); return true; };
  function ouvrirMenu(a) {
    const T = (f, e) => LANGUE === 'en' ? e : f, z = $('#la-carte'), t = laBarre(), u = new URL(a.href, location.href); fermerPanneaux(); fermerMenu(); u.searchParams.set('dans', '1');
    const d = document.createElement('div'); d.className = 'sous-menu'; d.dataset.brut = ''; d.innerHTML = `<button type="button" class="sous-x">← ${T('Revenir à la carte', 'Back to the full menu')}</button><p class="sous-att" role="status">${T('Chargement du menu…', 'Loading the menu…')}</p><iframe title="${esc(a.textContent.trim())}" src="${esc(u.href)}"></iframe>`;
    const f = $('iframe', d); let suivi = false; const poser = () => { let w = null; try { w = f.contentWindow; const p = w.location.pathname; if (!/\/(business|croisiere)\.html$/.test(p)) { if (/^http/.test(w.location.href)) location.href = w.location.href; return; } } catch { return; }
      const c = w.document.getElementById('contenu'); if (!c || suivi === w.document || w.document.readyState === 'loading') return; suivi = w.document; $('.sous-att', d)?.remove(); ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(n => w.addEventListener(n, lacher, { passive: true }));
      const haut = () => { const h = Math.ceil(c.getBoundingClientRect().height) + 8; if (h > 100 && Math.abs(h - f.offsetHeight) > 3) f.style.height = h + 'px'; }; haut(); new w.ResizeObserver(haut).observe(c); };
    /* sized as soon as its text is there, without waiting for the photos; while it settles its own anchor must not push the bar off the screen */
    const garde = setInterval(() => { poser(); if (suivi) montrerBarre(t); }, 120), lacher = () => clearInterval(garde); f.onload = poser; setTimeout(lacher, 6000); ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(n => addEventListener(n, lacher, { passive: true, once: true }));
    sousQuoi(t).after(d); z.classList.add('sous-ouvert'); retour = $('.sous-x', d); placerRetour(); marquer('.' + a.classList[0]); montrerBarre(t); }
  document.addEventListener('click', e => { if (DANS || KIOSQUE_ICI) return; const c = e.target.closest?.bind(e.target); if (!c) return;
    if (c('.sous-x') || (c('#la-carte.sous-ouvert .tc-tete h2'))) { fermerMenu(); return; }
    const a = c('#la-carte .tc-menus :is(a.tc-cr,a.tc-tr,a.tc-eq)'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); ouvrirMenu(a); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { fermerPanneaux(); fermerMenu(); } });
  /* what the framed menu puts in the basket shows here at once */
  addEventListener('storage', e => { if (e.key !== 'mbg-panier' || !$('.sous-menu')) return; Object.keys(panier).forEach(k => delete panier[k]); Object.assign(panier, lire('panier', {}) || {}); majCompteur(); });
  if (DANS) { document.documentElement.dataset.dans = '1';
    /* the frame is see-through: at night its texts lie on the home page's dark sky (js/ciel.js runs in the home page only) */
    try { const P = parent.document.documentElement, nuit = () => document.documentElement.toggleAttribute('data-nuit', P.dataset.ciel === 'nuit'); nuit(); new MutationObserver(nuit).observe(P, { attributes: true, attributeFilter: ['data-ciel'] }); } catch { /* framed by another site */ }
    /* a dialog of the framed page is centred on what the visitor sees, not on the whole tall frame */
    new MutationObserver(l => l.forEach(m => { const d = m.target; if (d.tagName !== 'DIALOG' || !d.open) return; const f = window.frameElement, y = Math.max(0, 84 - f.getBoundingClientRect().top); d.style.cssText = `margin:0 auto;top:${y}px;bottom:auto;max-height:${Math.max(320, parent.innerHeight - 110)}px;overflow:auto`; })).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] }); }
  /* « Grande Commande » (owner, 19 Dec 2026): the quote form, the same in V1, V2, V3 and V4; saved with the other quote requests (Admin › Version du site) */
  function grandeCommande() {
    const T = (f, e) => LANGUE === 'en' ? e : f, m = lire('v2-moi', {}) || {}; let d = $('#gc-dlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'gc-dlg'; d.setAttribute('data-brut', ''); d.setAttribute('aria-labelledby', 'gc-t'); document.body.append(d); d.addEventListener('click', e => { if ((e.target === d && !d.classList.contains('sous')) || e.target.closest('[data-gc-x]')) d.close(); }); }
    const ch = (nom, lib, attrs) => `<label>${lib}<input name="${nom}" ${attrs}></label>`;
    d.innerHTML = `<button type="button" class="gc-x" data-gc-x aria-label="${T('Fermer', 'Close')}">×</button><form><h2 id="gc-t">${T('Grande commande ?', 'Large order?')}</h2><p>${T('Au-delà de 60 personnes, ou pour un événement, demandez un devis.', 'For more than 60 people, or an event, ask for a quote.')}</p>
      ${ch('nom', T('Nom', 'Name'), `required maxlength="80" autocomplete="name" value="${esc(m.nom || '')}"`)}${ch('societe', T('Entreprise (facultatif)', 'Company (optional)'), `maxlength="100" autocomplete="organization" value="${esc(m.societe || '')}"`)}${ch('email', 'E-mail', `type="email" required maxlength="120" autocomplete="email" value="${esc(m.email || '')}"`)}${ch('tel', T('Téléphone', 'Phone'), `type="tel" maxlength="25" autocomplete="tel" value="${esc(m.tel || '')}"`)}${ch('personnes', T('Nombre de personnes', 'Number of people'), 'type="number" min="1" max="2000" required inputmode="numeric"')}${ch('date', T('Date souhaitée', 'Date'), 'type="date"')}
      <label>${T('Votre demande', 'Your request')}<textarea name="message" rows="3" maxlength="1500"></textarea></label><input name="site" class="piege" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="gc-non" role="alert"></p><button class="gc-ok">${T('Demander un devis', 'Ask for a quote')}</button></form>`;
    if (!d.open && !window.MB_SOUS(d, '.tc-gc')) d.showModal();
    d.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = e.target, o = Object.fromEntries(new FormData(f)), b = f.querySelector('.gc-ok'); b.disabled = true;
      try { const r = await fetch('/api/v2/devis', { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: JSON.stringify({ ...o, personnes: parseInt(o.personnes, 10), boutique }) });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || T('Envoi impossible. Réessayez.', 'Could not send. Try again.'));
        d.innerHTML = `<h2 id="gc-t">${T('Demande reçue', 'Request received')}</h2><p>${T('La boutique vous répond par e-mail ou par téléphone.', 'The shop will reply by email or phone.')}</p><button type="button" class="gc-ok" data-gc-x>${T('Fermer', 'Close')}</button>`;
      } catch (x) { f.querySelector('.gc-non').textContent = x.message; b.disabled = false; } };
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-devis]')) { e.preventDefault(); grandeCommande(); } });
  /* Menu Ticket Resto / Menu d'équipe: title row in the « Toute la carte » style, with the owner's photo as the page header (16 Dec 2026); V1, V2 and V3 */
  /* photo: 'dejeuner' or 'plateau' = the owner's pictures (29 Dec 2026), else the Ticket Restaurant one */
  const teteBusiness = (ici = 'tickets', titre = '', photo = '') => { const T = (f, e) => LANGUE === 'en' ? e : f, [src, l, h, alt] = { dejeuner: ['business-equipe', 800, 1000, T('Déjeuner d’équipe : trois collègues partagent des Boons et des thés glacés', 'Team lunch: three colleagues sharing Boons and iced teas')], plateau: ['business-plateau', 800, 1000, T('Plateau réunion : une box avec entrée, plat et dessert', 'Meeting tray: a box with starter, main and dessert')] }[photo] || ['business-reunions', 663, 847, T('Deux collègues déjeunent chez MamaBoon entre deux réunions', 'Two colleagues having lunch at MamaBoon between two meetings')];
    return `<section class="tc-page" data-brut><div class="tc-texte"><div class="tc-tete"><h2>${titre || (ici === 'equipe' ? T('Menu d’équipe', 'Team menu') : T('Menu Ticket Resto', 'Ticket Resto menu'))}</h2>${autresMenus(ici)}</div>${DANS ? '' /* opened inside the home page: no sentence; the three tabs share one layout, photo on the right (owner, 29 Dec 2026) */ : `<p>${T('Votre déjeuner dans votre budget Ticket Restaurant, ou le menu de toute l’équipe, entre deux réunions.', 'Lunch within your Ticket Restaurant budget, or a menu for the whole team, between two meetings.')}</p>`}</div>${`<img class="tc-photo" src="assets/banniere/${src}.webp" width="${l}" height="${h}" alt="${alt}">`}</section>`; };
  const filtresCarte = () => { const T = (f, e) => LANGUE === 'en' ? e : f;
    return `<div class="tc-filtres" data-brut><label>${T('Type de régime', 'Diet')} <select data-tc="regime"><option value="">${T('Tous', 'All')}</option><option value="vege">${T('Végétarien', 'Vegetarian')}</option><option value="sansPorc">${T('Sans porc', 'No pork')}</option></select></label><label>${T('Trier par prix', 'Sort by price')} <select data-tc="tri"><option value="">${T('Ordre de la carte', 'Menu order')}</option><option value="asc">${T('Min → max', 'Low → high')}</option><option value="desc">${T('Max → min', 'High → low')}</option></select></label></div>`; };
  /* dishes without a price stay last in both directions */
  const trierPrix = (l, tri, prix = p => p.prix) => tri ? [...l].sort((a, b) => !prix(a) - !prix(b) || (tri === 'desc' ? prix(b) - prix(a) : prix(a) - prix(b))) : l;
  function touteLaCarte() {
    const z = $('#carte'), T = (f, e) => LANGUE === 'en' ? e : f, F = familles(); if (!z) return; $('.trat-hero')?.remove(); $('#sauts')?.remove();
    z.innerHTML = `<section id="la-carte"><div class="tc-tete"><h2 data-brut>${T('À la carte', 'Full menu')}</h2>${autresMenus()}</div>
      <div class="tc-outils" data-brut><label class="tc-cherche"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.500 16.500 21 21"/></svg><span class="hors-ecran">${T('Chercher', 'Search')}</span><input type="search" id="tc-q" maxlength="60" autocomplete="off" placeholder="${T('Plat, ingrédient…', 'Dish, ingredient…')}"></label>${filtresCarte()}</div>
      <nav class="cats-v1" id="cats-v1" aria-label="${T('Catégories', 'Categories')}">${F.map(s => `<a href="#${s.id}">${s.nom}</a>`).join('')}</nav>
      ${F.map(s => `<section class="carte-section" id="${s.id}"><h3 class="tc-nom">${s.nom}</h3><ul class="plats">${s.plats.map(platLigne).join('')}</ul></section>`).join('')}<p class="tc-vide" role="status" data-brut hidden>${T('Aucun plat ne correspond. Essayez un autre mot ou un autre régime.', 'Nothing matches. Try another word or another diet.')}</p></section>`;
    const et = { q: '', regime: '', tri: '' }, cote = s => ['desserts', 'boissons'].includes(s.id);
    const aff = () => { const q = sansAccent(et.q.trim()).split(/\s+/).filter(Boolean); let n = 0;
      for (const s of F) { const b = document.getElementById(s.id), ul = b.querySelector('ul'); let k = 0;
        for (const p of trierPrix(s.plats, et.tri)) { const li = document.getElementById('plat-' + p.id), ok = (!et.regime || cote(s) || (!fpPorc(p) && (et.regime !== 'vege' || fpVege(p)))) && q.every(m => sansAccent(s.nom + ' ' + fpTexte(p)).includes(m)); li.classList.toggle('fp-cache', !ok); if (ok) k++; ul.append(li); }
        b.classList.toggle('fp-cache', !k); z.querySelector(`.cats-v1 a[href="#${s.id}"]`).hidden = !k; n += k; }
      z.querySelector('.tc-vide').hidden = !!n; };
    $('#tc-q').oninput = e => { et.q = e.target.value; aff(); }; z.querySelectorAll('[data-tc]').forEach(x => { x.onchange = () => { et[x.dataset.tc] = x.value; aff(); }; });
  }

  /* ── Traiteur Gourmet: dish carousel + Ticket Resto Menu ── */
  const carteTraiteur = d => `<li class="t-carte"><img src="${d.photo}" alt="${esc(d.nom)}"><div><h3>${d.nom}</h3><p>${d.desc}</p><p class="prix">${d.prix ? euro(d.prix) : '<span>Prix en boutique</span>'}</p>${d.id ? btnAjout(d.id) : lienZelty('Commander en ligne', 'btn vert')}</div></li>`;
  const formules = () => { const l = FORMULES.filter(m => m.choix.length); return boutique === 'sophia' ? [...l].sort((x, y) => (y.cle === 'banhmi') - (x.cle === 'banhmi')) : l; };
  const platCarte = id => CARTE.flatMap(s => s.plats).find(p => p.id === id) || horsCarte(id);
  const photosDe = c => c.ids[0] === MENU_BANH_BAO.id ? (MENU_BANH_BAO.photo ? `<span><img src="${esc(MENU_BANH_BAO.photo)}" alt=""></span>${MENU_BANH_BAO.boisson ? `<span><img src="${esc(MENU_BANH_BAO.boisson)}" alt=""></span>` : ''}` : `<span>${dessin('bao', '#fffaf0')}</span>`) : c.ids.map(id => `<span><img src="${photoPlat(platCarte(id))}" alt=""></span>`).join('');
  const ajoutDispo = () => !AJOUT.masque && !!platCarte(AJOUT.base) && enVente(AJOUT.base);
  const prixBarres = m => [...new Set(m.choix.map(c => euro(c.prix)))].join(' / ');
  /* m.seul: a single dish found by the calculator (no add-on) */
  const carteFormule = (m, budget) => {
    /* with a budget, the first choice that fits is the ticked one (owner, 7 Dec 2026) */
    const k0 = budget ? Math.max(0, m.choix.findIndex(x => x.prix <= budget)) : 0, c = m.choix[k0], vedette = !m.seul && boutique === 'sophia' && m.cle === 'banhmi';
    return `<article class="formule${vedette ? ' vedette' : ''}" data-f="${m.cle || ''}"${budget ? ` data-budget="${budget}"` : ''}><div class="f-photos n${c.ids.length}">${photosDe(c)}</div><div class="f-corps">${m.seul ? '' : `<p class="f-tags">${vedette ? '<span class="une">Le midi rapide</span>' : ''}<span class="livr">Livraison rapide</span></p>`}<h4>${m.nom}</h4>${m.choix.length === 1 && c.court ? `<p class="f-un"><b>${c.court}</b></p>` : ''}${m.desc ? `<p>${m.desc}</p>` : ''}
      ${m.choix.length > 1 ? `<fieldset class="f-choix"><legend class="hors-ecran">Choisir</legend>${m.choix.map((x, i) => `<label><input type="radio" name="f-${m.cle}" value="${x.i ?? i}"${i === k0 ? ' checked' : ''}${budget && x.prix > budget ? ' disabled' : ''}><span>${x.court}</span><b>${euro(x.prix)}</b></label>`).join('')}</fieldset>` : ''}
      ${!m.seul && ajoutDispo() ? `<label class="f-ajout"><input type="checkbox" data-mango><span>Mama Mango Coco</span><b>+${euro(AJOUT.prix)}</b>${platCarte(AJOUT.base).prix > AJOUT.prix ? `<s>${euro(platCarte(AJOUT.base).prix)}</s>` : ''}</label>` : ''}
      <p class="prix">${euro(c.prix)}</p>${budget ? `<p class="reste-b"></p>` : ''}${btnAjout(c.ids.join(','))}</div></article>`;
  };
  /* choice or add-on changed: price, photo, remaining budget and basket button follow */
  const majFormule = (a, k) => {
    if (a.dataset.combi) return majCombi(a, k);
    if (a.dataset.midi) return majMidi(a, k);
    const m = FORMULES.find(x => x.cle === a.dataset.f), bt = a.querySelector('[data-ajout]'), b = +a.dataset.budget || 0, r = a.querySelector('.reste-b');
    let prix = 0;
    if (m) {
      const i = a.querySelector('.f-choix input:checked'), c = m.choix[i ? +i.value : 0], mango = a.querySelector('[data-mango]'), avec = mango && mango.checked;
      prix = Math.round((c.prix + (avec ? AJOUT.prix : 0)) * 100) / 100;
      a.querySelector('.prix').textContent = euro(prix); a.querySelector('.f-photos').innerHTML = photosDe(c); bt.dataset.ajout = [...c.ids, ...(avec ? [AJOUT.id] : [])].join(',');
    } else prix = (platCarte(bt.dataset.ajout) || {}).prix || 0;
    if (r) { const reste = Math.round((b - prix) * 100) / 100; r.innerHTML = reste >= 0 ? `<span class="ticket">${euro(reste)}</span> <span>restent sur votre budget</span>` : `<span class="ticket">${euro(-reste)}</span> <span>au-dessus de votre budget</span>`; }
  };
  const blocIdees = () => { const l = IDEES.filter(m => m.choix.length); return `<details class="idees"><summary>Autres menus tout prêts</summary><ul>${l.map((m, i) => `<li data-idee="${i}"><span><b>${m.nom}</b>${m.choix.length > 1 ? `<select aria-label="Choisir un cơm">${m.choix.map((c, k) => `<option value="${k}">${c.court}</option>`).join('')}</select>` : ''}</span><strong>${euro(m.choix[0].prix)}</strong>${btnAjout(m.choix[0].ids.join(','), 'plus')}</li>`).join('')}</ul></details>`; };
  /* ── meal-voucher calculator ── */
  /* what the visitor wants in the menu: tick boxes in a dropdown (owner, 29 Dec 2026). They follow the menu of the chosen budget until the visitor ticks something */
  const TE = (f, e) => LANGUE === 'en' ? e : f, OPTS = [['p', 'Plat', 'Main'], ['e', 'Entrée', 'Starter'], ['d', 'Dessert', 'Dessert'], ['b', 'Boisson', 'Drink']];
  let COMBIS = [], COMBIS_EQ = [], optTouche = false;
  const optCoches = (o = '#calc-opt') => $$(o + ' input:checked').map(x => x.value);
  const direOpt = (o = '#calc-opt') => { const c = optCoches(o), z = $(o + ' summary span'); if (z) z.textContent = OPTS.filter(o => c.includes(o[0])).map((o, i) => { const n = TE(o[1], o[2]); return i ? n.toLowerCase() : n; }).join(' + ') || TE('Choisir', 'Choose'); };
  const suivreBudget = () => { if (optTouche) return; const B = ct(lireBudget()), s = B && proposerPret(B, preDe(B, $('#calc .bud-pre')?.value, 'ticket'))?.s; if (s) $$('#calc-opt input').forEach(x => { x.checked = !!s[x.value] || x.value === 'b' && s.p === MENU_BANH_BAO.id; }); direOpt(); };
  /* every combination of the ticked courses within the budget (cents), one card per first course; prices = coutPret, what the shop accepts */
  const combis = (B, C) => { const midi = midisPret(), t = C[0], L = Object.fromEntries(C.map(k => [k, listePret(k)])), V = k => C.includes(k) ? L[k].map(p => p.id) : [''];
    return L[t].map(x => { const m = t === 'p' ? midi.filter(f => f.ids.includes(x.id)) : [], l = [], v = k => k === t ? [x.id] : k === 'b' && x.id === MENU_BANH_BAO.id ? [''] : V(k);
      for (const p of v('p')) for (const e of v('e')) for (const d of v('d')) for (const b of v('b')) { const s = { p, e, d, b }, c = coutPret(s, m); if (c.t <= B) l.push({ s, c }); } return { t, id: x.id, l }; }).filter(m => m.l.length); };
  const nbCombis = (b, C) => combis(ct(b), C).reduce((t, m) => t + m.l.length, 0);
  const photosCombi = s => ['p', 'e', 'd', 'b'].map(k => s[k]).filter(Boolean).map(id => id === MENU_BANH_BAO.id ? MENU_BANH_BAO.photo : photoPlat(platCarte(id))).filter(Boolean).slice(0, 2).map(u => `<span><img src="${esc(u)}" alt=""></span>`).join('');
  const resteCombi = (B, t) => `<span class="ticket">${euro((B - t) / 100)}</span> <span>restent sur votre budget</span>`;
  const prixCombi = (t, N) => euro(t / 100) + (N ? ` <small>${TE('par personne', 'per person')}</small>` : ''), totalCombi = (t, N) => `<span>${N} ${TE('personnes', 'people')}</span> <b>${euro(t * N / 100)}</b>`, foisN = (ids, N) => ids.flatMap(id => Array(N || 1).fill(id)).join(',');
  /* N: the team's cards, per person and for everyone (0 = one voucher menu) */
  const carteCombi = (m, i, B, C, N = 0) => { const eau = Math.min(...m.l.map(x => x.s.b ? platPret(x.s.b).prix : 0)) + .5, simples = m.l.filter(x => !x.s.b || platPret(x.s.b).prix <= eau), x = simples.reduce((a, b) => b.c.plein > a.c.plein || b.c.plein === a.c.plein && b.c.t < a.c.t ? b : a), bao = m.id === MENU_BANH_BAO.id;
    const choix = C.slice(1).map(k => { const l = [...new Set(m.l.map(y => y.s[k]))].filter(Boolean).map(platPret).sort((a, b) => a.prix - b.prix); return l.length ? `<label class="f-sel"><span>${TE(...OPTS.find(o => o[0] === k).slice(1))}</span><select data-part="${k}">${l.map(p => `<option value="${p.id}"${p.id === x.s[k] ? ' selected' : ''}>${esc(p.nom)}</option>`).join('')}</select></label>` : ''; }).join('');
    return `<article class="formule midi combi" data-combi="${i}"${N ? ` data-nb="${N}"` : ''} data-budget="${B / 100}"><div class="f-photos n2">${photosCombi(x.s)}</div><div class="f-corps"><h4>${esc(platPret(m.id).nom)}</h4>${choix}${bao && C.includes('b') ? '<p>Thé glacé compris</p>' : ''}<p class="prix">${prixCombi(x.c.t, N)}</p><p class="reste-b">${resteCombi(B, x.c.t)}</p>${N ? `<p class="mp-total">${totalCombi(x.c.t, N)}</p>` : ''}${btnAjout(foisN(x.c.ids, N))}</div></article>`; };
  /* a dish changed: keep it, and change the others as little as possible so that the menu stays within the budget */
  const majCombi = (a, k) => { const N = +a.dataset.nb || 0, m = (N ? COMBIS_EQ : COMBIS)[a.dataset.combi], S = [...a.querySelectorAll('[data-part]')], B = ct(+a.dataset.budget); if (!m) return; const note = y => S.reduce((t, x) => t + (y.s[x.dataset.part] === x.value ? (x.dataset.part === k ? 10 : 1) : 0), 0);
    const x = m.l.reduce((p, q) => note(q) > note(p) || note(q) === note(p) && q.c.plein > p.c.plein ? q : p); S.forEach(e => { e.value = x.s[e.dataset.part]; }); a.querySelector('.prix').innerHTML = prixCombi(x.c.t, N); if (N) a.querySelector('.mp-total').innerHTML = totalCombi(x.c.t, N); a.querySelector('.reste-b').innerHTML = resteCombi(B, x.c.t); a.querySelector('.f-photos').innerHTML = photosCombi(x.s); a.querySelector('[data-ajout]').dataset.ajout = foisN(x.c.ids, N); tradPret(a); };
  const choisis = {};
  const platsChoix = () => CARTE.filter(s => window.MB_RESTO || ['entrees', 'boons', 'banhmi', 'coms', 'desserts', 'boissons'].includes(s.id)).map(s => ({ ...s, plats: s.plats.filter(p => p.prix && !p.indispo) })).filter(s => s.plats.length);
  const lireBudget = () => { const v = parseFloat(String($('#budget').value).replace(',', '.')); return v > 0 && v < 1000 ? Math.round(v * 100) / 100 : 0; };
  /* formulas with only the choices that pass the dish filter (each choice keeps its index), sorted by price */
  const formulesF = () => fpTri(formules().map(m => { const choix = m.choix.map((c, i) => ({ ...c, i })).filter(c => fpOkIds(c.ids)); return choix.length ? { ...m, choix, prix: Math.min(...choix.map(c => c.prix)) } : null; }).filter(Boolean), m => m.prix);
  /* lunch formulas of the chosen shop (Jeff, 25 Dec 2026), under 25 €: one list per choice; the server works out the price again */
  const midis = budget => ((CONFIG.formulesMidi || {})[boutique] || []).map(f => { const l = MENUS_EQUIPE.filter(m => m.midi === f.cle && !m.masque && (!CONFIG.vente || enVente(m.id)) && fpOkIds(m.ids) && (!budget || m.prix <= budget)); return l.length ? { ...f, l, prix: Math.min(...l.map(m => m.prix)) } : null; }).filter(Boolean);
  const photosMidi = ids => ids.map(platCarte).map(p => p && photoPlat(p)).filter(Boolean).slice(0, 2).map(u => `<span><img src="${esc(u)}" alt=""></span>`).join('');
  const carteMidi = (f, budget) => { const m = f.l.find(x => x.prix === f.prix);
    return `<article class="formule midi" data-midi="${f.cle}"${budget ? ` data-budget="${budget}"` : ''}><div class="f-photos n2">${photosMidi(m.ids)}</div><div class="f-corps"><h4>${esc(f.nom)}</h4>${f.parts.map((p, i) => { const o = p.ids.filter(id => f.l.some(x => x.ids[i] === id)); return `<label class="f-sel"><span>${p.nom}</span><select data-part="${i}">${o.map(id => `<option value="${id}"${id === m.ids[i] ? ' selected' : ''}>${platCarte(id).nom}</option>`).join('')}</select></label>`; }).join('')}<p class="prix">${euro(m.prix)}</p>${budget ? '<p class="reste-b"></p>' : ''}${btnAjout(m.id)}</div></article>`; };
  const blocMidi = (l, budget) => l.length ? `<h3 class="midi-t">Formules du midi, moins de 25 €</h3><div class="formules">${l.map(f => carteMidi(f, budget)).join('')}</div>` : '';
  const majMidi = (a, k) => { const b = +a.dataset.budget || 0, f = midis(b).find(x => x.cle === a.dataset.midi); if (!f) return; const s = [...a.querySelectorAll('[data-part]')], v = s.map(x => x.value), pareil = m => m.ids.reduce((t, id, i) => t + (id === v[i] ? (String(i) === String(k) ? 10 : 1) : 0), 0);
    /* the exact choice, else (above 25 €) the closest one that keeps what was just picked */
    const m = f.l.reduce((x, y) => pareil(y) > pareil(x) ? y : x); s.forEach((x, i) => { x.value = m.ids[i]; }); a.querySelector('.prix').textContent = euro(m.prix); a.querySelector('.f-photos').innerHTML = photosMidi(m.ids); a.querySelector('[data-ajout]').dataset.ajout = m.id;
    if (b) a.querySelector('.reste-b').innerHTML = `<span class="ticket">${euro(Math.round((b - m.prix) * 100) / 100)}</span> <span>restent sur votre budget</span>`; };
  const tousMenus = () => { const l = formulesF(), M = midis(); return blocMidi(M) + (M.length && l.length ? '<h3 class="midi-t">Menus plat et boisson</h3>' : '') + (l.length ? `<div class="formules quatre">${l.map(m => carteFormule(m)).join('')}</div>` : M.length ? '' : `<p class="fp-vide">${fpVide()}</p>`); };
  const motCombis = (n, B, quoi, C) => { const b = B / 100; return !C.length ? TE('Cochez au moins un choix : plat, entrée, dessert ou boisson.', 'Tick at least one choice: main, starter, dessert or drink.') : n ? TE(`${n} possibilité${n > 1 ? 's' : ''} pour ${euro(b)} : ${quoi}`, `${n} option${n > 1 ? 's' : ''} for ${euro(b)}: ${quoi}`) : fpActif() && !combis(1e7, C).length ? fpVide() : TE(`Rien à ${euro(b)} avec : ${quoi}. Décochez un choix ou augmentez le budget.`, `Nothing for ${euro(b)} with: ${quoi}. Untick a choice or raise the budget.`); };
  function trouver() {
    const b = lireBudget(), z = $('#resultats'), msg = $('#calc-msg');
    if (!b) { msg.textContent = 'Indiquez votre budget en euros, par exemple 15.'; $('#budget').focus(); return; }
    const C = optCoches(), B = ct(b); COMBIS = C.length ? fpTri(combis(B, C), m => Math.min(...m.l.map(x => x.c.t))) : []; const n = COMBIS.reduce((t, m) => t + m.l.length, 0), quoi = $('#calc-opt summary span').textContent.toLowerCase();
    msg.textContent = motCombis(n, B, quoi, C);
    z.innerHTML = n ? `<div class="formules">${COMBIS.map((m, i) => carteCombi(m, i, B, C)).join('')}</div><p class="tout"><button class="lien" id="voir-tout">Voir tous les menus</button></p>` : tousMenus(); tradPret(z);
    if ($('#voir-tout')) $('#voir-tout').onclick = () => { z.innerHTML = tousMenus(); msg.textContent = ''; };
    majChoix();
  }
  function majChoix() {
    const plats = platsChoix().flatMap(s => s.plats), b = lireBudget(), pris = plats.filter(p => choisis[p.id]);
    const tot = Math.round(pris.reduce((t, p) => t + p.prix * choisis[p.id], 0) * 100) / 100, reste = Math.round((b - tot) * 100) / 100, r = $('#recap');
    if (!r) return; /* V2 and V3 have the menus without the dish-by-dish grid */
    r.hidden = !pris.length; r.classList.toggle('depasse', b > 0 && reste < 0);
    r.innerHTML = pris.length ? `<ul>${pris.map(p => `<li><span>${choisis[p.id]} × <span>${p.nom}</span></span><b>${euro(p.prix * choisis[p.id])}</b></li>`).join('')}</ul><p class="total"><span>Total</span><b>${euro(tot)}</b></p>${b ? `<p class="etat">${reste >= 0 ? `Il vous reste ${euro(reste)}` : `Budget dépassé de ${euro(-reste)}`}</p>` : ''}${tot > 25 ? '<p class="petit">25 € maximum par jour en titres-restaurant, le reste se règle autrement.</p>' : ''}<div class="actions">${btnAjout(pris.flatMap(p => Array(choisis[p.id]).fill(p.id)).join(','), 'btn lime')}<button class="btn contour" id="vider">Tout enlever</button></div>` : '';
    if ($('#vider')) $('#vider').onclick = () => { Object.keys(choisis).forEach(k => delete choisis[k]); majChoix(); };
    $$('.choix-plat').forEach(c => { const p = plats.find(x => x.id === c.dataset.plat), q = choisis[p.id] || 0; c.classList.toggle('pris', q > 0); c.classList.toggle('trop', b > 0 && !q && p.prix > reste); c.querySelector('.n').textContent = q; c.querySelector('[data-moins]').disabled = !q; });
  }
  const blocChoix = () => `<details class="composer-b" open><summary>Ou choisissez vos plats, le total se calcule tout seul</summary><div class="choix-zone"><div>${barreFP('fp-choix') /* owner 7 Dec 2026 */}${platsChoix().map(s => `<h3>${s.nom}</h3><div class="choix-grille">${s.plats.map(p => `<div class="choix-plat" data-plat="${p.id}"><button class="c-prendre" data-plus="${p.id}" aria-label="Ajouter ${esc(p.nom)}"><img src="${esc(photoPlat(p))}" alt="" loading="lazy"><span>${p.nom}</span><b>${euro(p.prix)}</b></button><div class="c-qte"><button data-moins="${p.id}" aria-label="Retirer ${esc(p.nom)}">−</button><span class="n">0</span><button data-plus="${p.id}" aria-label="Encore ${esc(p.nom)}">+</button></div></div>`).join('')}</div>`).join('')}</div><aside class="enseigne" id="recap" aria-live="polite" hidden></aside></div></details>`;
  /* the menus found are under the ready menu: go there, under the page's header; opened inside the home page, it is that page that scrolls (owner, 29 Dec 2026) */
  const voirMenus = (cible = '#resultats') => { const w = DANS ? parent : window; let libre = true; const stop = () => { libre = false; }; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => { addEventListener(k, stop, { once: true, passive: true }); if (DANS) w.addEventListener(k, stop, { once: true, passive: true }); }); viserMenus(cible); [700, 1400, 2200, 3200].forEach(d => setTimeout(() => { if (libre) viserMenus(cible); }, d)); };
  const viserMenus = cible => { const w = DANS ? parent : window, h = Math.max(96, parseFloat(w.getComputedStyle(w.document.documentElement).getPropertyValue('--v2-bande')) || 0) + 16, y = $(cible).getBoundingClientRect().top + (DANS ? window.frameElement.getBoundingClientRect().top : 0); if (Math.abs(y - h) > 4) w.scrollTo({ top: w.scrollY + y - h, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  function lancerCalcul() {
    $('#calc').onsubmit = e => { e.preventDefault(); $('#calc-opt').open = false; trouver(); if ($('#voir-tout')) voirMenus(); };
    /* ticks or budget changed while a list is shown: the list follows */
    const relancer = () => { if ($('#voir-tout') && lireBudget()) trouver(); };
    $('#calc-opt').addEventListener('change', () => { optTouche = true; direOpt(); relancer(); }); $('#budget').addEventListener('input', () => { suivreBudget(); relancer(); });
    document.addEventListener('click', e => { const o = $('#calc-opt'); if (o?.open && !o.contains(e.target)) o.open = false; }); $('#calc-opt').addEventListener('keydown', e => { if (e.key === 'Escape') { $('#calc-opt').open = false; $('#calc-opt summary').focus(); } });
    suivreBudget();
    $('#budget').oninput = majChoix;
    $('#tickets').addEventListener('change', e => {
      const a = e.target.closest('.formule'), i = e.target.closest('[data-idee]');
      if (a) return majFormule(a, e.target.dataset.part);
      if (i) { const c = IDEES.filter(m => m.choix.length)[i.dataset.idee].choix[e.target.value]; i.querySelector('strong').textContent = euro(c.prix); i.querySelector('[data-ajout]').dataset.ajout = c.ids.join(','); }
    });
    $('#tickets').addEventListener('click', e => {
      const p = e.target.closest('[data-plus]'), m = e.target.closest('[data-moins]');
      if (p) choisis[p.dataset.plus] = Math.min(9, (choisis[p.dataset.plus] || 0) + 1); else if (m) { const id = m.dataset.moins; choisis[id] > 1 ? choisis[id]-- : delete choisis[id]; } else return;
      majChoix();
    });
    /* dish filter: the menu cards and the "choose your dishes" grid follow it */
    const fpGrille = () => $$('.composer-b .choix-grille').forEach(g => { const l = [...g.querySelectorAll('.choix-plat')];
      l.forEach(c => c.classList.toggle('fp-cache', !fpOkPlat(c.dataset.plat))); fpTri(l, c => (platCarte(c.dataset.plat) || {}).prix || 0).forEach(c => g.append(c));
      const vide = l.every(c => c.classList.contains('fp-cache')), h = g.previousElementSibling; g.classList.toggle('fp-cache', vide); if (h && h.tagName === 'H3') h.classList.toggle('fp-cache', vide); });
    fpAbonnes.push(() => { const z = $('#resultats'); if ($('#voir-tout')) trouver(); else if (z) z.innerHTML = tousMenus(); fpGrille(); });
    fpGrille();
    majChoix();
    lancerPret($('#pret-ticket'), $('#budget'), $('#calc .saisie'), () => 1, 'Menu prêt à commander');
  }
  const prixDe = id => platCarte(id).prix;
  const logoTR = '<img class="tr" src="assets/ticket-restaurant.png" width="188" height="79" alt="Ticket Restaurant">';
  const carteMenus = () => { const [photo, titre, ligne] = BANNIERE.find(b => !b[3]); return `<li class="t-ticket"><img src="assets/banniere/${photo}.webp" alt="${esc(titre)}"><div><div class="tr-titre"><h2>${titre}</h2>${logoTR}</div><p>${ligne}</p><ul>${midis().map(f => `<li><span>${esc(f.nom)}</span><b>${euro(f.prix)}</b></li>`).join('')}${formules().map(m => `<li><span>${m.nom}</span><b>${prixBarres(m)}</b></li>`).join('')}</ul><a class="btn lime" href="${document.body.dataset.page === 'trattoria' ? '' : 'index.html'}#tickets">Voir les menus</a></div></li>`; };
  /* ── team menus: 4, 6, 8 or 10 people ── */
  const equipeMenus = () => MENUS_EQUIPE.filter(m => !m.boisson && !m.masque && (!CONFIG.vente || enVente(m.id)));
  const EXTRAS_EQ = [['b', 'Boissons en plus', 'boisson'], ['e', 'Entrées en plus', 'entrée'], ['d', 'Desserts en plus', 'dessert']];
  const equipeExtras = k => MENUS_EQUIPE.filter(m => m.cat === k && !m.masque && (!CONFIG.vente || enVente(m.id)));
  const equipeBoissons = () => equipeExtras('b');
  const ligneEquipe = m => `<li data-m="${m.id}"><span class="eqm-img">${m.ids[0] === MENU_BANH_BAO.id ? (MENU_BANH_BAO.photo ? `<img src="${esc(MENU_BANH_BAO.photo)}" alt="" loading="lazy">` : dessin('bao', '#fffaf0')) : `<img src="${photoPlat(platCarte(m.ids[0]))}" alt="" loading="lazy">`}</span><span class="eqm-nom"><b>${m.boisson || m.formule}</b>${m.court ? `<span>${m.court}</span>` : ''}${m.boisson ? '' : `<small>${m.ids[0] === MENU_BANH_BAO.id ? 'Thé glacé compris' : 'Eau comprise'}</small>`}<span class="eqm-prix"><strong>${euro(m.prix)}</strong>${m.prix < m.plein ? `<s>${euro(m.plein)}</s>` : ''}</span></span><span class="c-qte"><button type="button" data-d="-1" aria-label="Retirer ${esc(m.nom)}">−</button><span class="n">0</span><button type="button" data-d="1" aria-label="Ajouter ${esc(m.nom)}">+</button></span></li>`;
  const remiseTxt = () => CONFIG.remiseEquipe > 0 ? `−${CONFIG.remiseEquipe} %` : '';
  const carteEquipe = () => { const l = equipeMenus(); if (!l.length) return ''; const m0 = l.reduce((a, b) => b.prix < a.prix ? b : a), min = m0.prix, eco = n => Math.round((m0.plein - m0.prix) * n * 100) / 100, max = Math.round(Math.max(...l.map(m => m.plein - m.prix)) * 10 * 100) / 100;
    return `<li class="t-ticket t-equipe"><img src="assets/banniere/banhmi-saigon.webp" alt="Menus Équipe"><div><div class="tr-titre"><h2>Menus Équipe</h2>${remiseTxt() ? `<span class="remise">${remiseTxt()}</span>` : ''}</div>${max > 0 ? `<p class="eco eco-g">${`Économie jusqu’à ${euro(max)}`}</p>` : ''}<p>Pour 4, 6, 8 ou 10 personnes, chacun choisit sa formule</p><ul>${TAILLES_EQUIPE.map(n => `<li><span>${n} personnes</span><span class="eco-l">${eco(n) > 0 ? `<span class="eco">${`Économie ${euro(eco(n))}`}</span>` : ''}<b>${`dès ${euro(Math.round(min * n * 100) / 100)}`}</b></span></li>`).join('')}</ul><a class="btn lime" href="${document.body.dataset.page === 'trattoria' ? '' : 'index.html'}#menus-equipe">Composer l’équipe</a></div></li>`; };
  /* extras fold, all open by default; entrées above the formulas, desserts then drinks under them (owner, 7 Dec 2026) */
  const extraEq = k => { const [, titre] = EXTRAS_EQ.find(x => x[0] === k); return equipeExtras(k).length ? `<details class="eqm-b" data-cat="${k}" open><summary><span>${titre}</span> <small>Une par personne au maximum</small></summary><ul class="eqm-l">${equipeExtras(k).map(ligneEquipe).join('')}</ul></details>` : ''; };
  const blocEquipe = () => { const l = equipeMenus(); return l.length ? `<section class="bande eqm" id="menus-equipe"><h2>Menus Équipe${remiseTxt() ? ` <span class="remise">${remiseTxt()}</span>` : ''}</h2><div class="fp-ligne"><p>Les quatre formules pour 4, 6, 8 ou 10 personnes. Chacun choisit la sienne.</p>${barreFP('fp-eqm')}</div>
    <form id="eqm"><fieldset class="eqm-n"><legend>Nous sommes</legend>${TAILLES_EQUIPE.map((n, i) => `<label><input type="radio" name="n" value="${n}"${i ? '' : ' checked'}><b>${n}</b></label>`).join('')}</fieldset>
    ${extraEq('e')}<ul class="eqm-l">${l.map(ligneEquipe).join('')}</ul>${extraEq('d')}${extraEq('b')}
    <div class="eqm-fin"><p role="status"><b id="eqm-n"></b><span id="eqm-e"></span> <span id="eqm-b"></span></p><p class="eqm-total"><strong id="eqm-t"></strong><s id="eqm-p"></s><span id="eqm-eco" class="eco" hidden></span></p><button class="btn lime" id="eqm-ajout">Ajouter au panier</button></div></form></section>` : ''; };
  function lancerMenusEquipe() {
    const f = $('#eqm'); if (!f) return;
    const q = {}, l = [...equipeMenus(), ...EXTRAS_EQ.flatMap(([k]) => equipeExtras(k))], taille = () => Number(f.n.value), compte = k => l.reduce((t, m) => t + ((m.cat || '') === k ? q[m.id] || 0 : 0), 0), nb = () => compte(''), trop = () => EXTRAS_EQ.some(([k]) => compte(k) > taille()), somme = k => Math.round(l.reduce((t, m) => t + m[k] * (q[m.id] || 0), 0) * 100) / 100;
    const maj = () => { const n = nb(), t = taille(), d = t - n;
      $$('.eqm-l li', f).forEach(li => { const m = l.find(x => x.id === li.dataset.m), x = q[m.id] || 0; li.classList.toggle('pris', x > 0); li.querySelector('.n').textContent = x; li.querySelector('[data-d="-1"]').disabled = !x; li.querySelector('[data-d="1"]').disabled = m.cat ? compte(m.cat) >= t : d <= 0; });
      $('#eqm-n').textContent = `${n} / ${t}`; $('#eqm-e').textContent = d > 0 ? `encore ${d} repas à choisir` : d < 0 ? `${-d} repas de trop` : trop() ? 'Une boisson, une entrée et un dessert par personne au maximum' : 'Équipe complète';
      $('#eqm-b').innerHTML = EXTRAS_EQ.map(([k, , un]) => compte(k) ? `<span>${`${compte(k)} ${un}${compte(k) > 1 ? 's' : ''}`}</span>` : '').join(' ');
      $('#eqm-t').textContent = euro(somme('prix')); $('#eqm-p').textContent = somme('plein') > somme('prix') ? euro(somme('plein')) : ''; { const e = Math.round((somme('plein') - somme('prix')) * 100) / 100; $('#eqm-eco').hidden = !(e > 0); $('#eqm-eco').textContent = `Économie ${euro(e)}`; } $('#eqm-ajout').disabled = d !== 0 || trop(); };
    f.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const id = b.closest('li').dataset.m; q[id] = Math.max(0, (q[id] || 0) + Number(b.dataset.d)); maj(); });
    f.addEventListener('change', maj);
    /* dish filter: hide what does not match (a menu already counted stays visible), cheapest first or last */
    const fpEqm = () => { $$('.eqm-l', f).forEach(ul => { const li = [...ul.children], m = x => l.find(y => y.id === x.dataset.m);
        li.forEach(x => x.classList.toggle('fp-cache', !!m(x) && !fpOkIds(m(x).ids) && !(q[m(x).id] > 0))); fpTri(li, x => (m(x) || {}).prix || 0).forEach(x => ul.append(x));
        const vide = li.every(x => x.classList.contains('fp-cache')), d = ul.closest('details'); if (d) d.classList.toggle('fp-cache', vide);
        else { let p = ul.nextElementSibling; if (!p || !p.classList.contains('fp-vide')) { p = document.createElement('p'); p.className = 'fp-vide'; ul.after(p); } p.textContent = fpVide(); p.hidden = !vide; } }); };
    fpAbonnes.push(fpEqm); fpEqm();
    f.onsubmit = e => { e.preventDefault(); if (nb() !== taille() || trop()) return;
      if (NB_EQUIPE(panier) + nb() > 90) return toast('Pour une très grande commande, appelez la boutique.');
      Object.entries(q).forEach(([id, n]) => { if (n) panier[id] = (panier[id] || 0) + n; delete q[id]; }); ecrire('panier', panier); majCompteur(); maj(); toast('Ajouté au panier. <a href="panier.html">Voir le panier</a>'); };
    maj();
  }
  /* team calculator, same layout as "Composer mon repas": everyone gets the same menu (the list below mixes). Extra drink on by default. */
  const CH_EQ = [['e', 'Entrée', 'Sans entrée'], ['f', 'Formule', 'Choisir une formule'], ['d', 'Dessert', 'Sans dessert'], ['b', 'Boisson en plus', 'Sans boisson en plus']];
  const listeEq = k => k === 'f' ? equipeMenus() : equipeExtras(k), nomQ = m => m.boisson || m.formule + (m.court ? ' ' + m.court : '');
  const calcEquipe = () => equipeMenus().length ? `<section class="enseigne compose eqc" id="calc-equipe"><div class="compose-tete"><h2>Calculer mon menu équipe</h2><span class="compose-tr"><img src="assets/ticket-restaurant.png" width="188" height="79" alt="Ticket Restaurant"></span><p>Indiquez le nombre de personnes et le budget par personne : nous listons les menus équipe possibles, le total ne dépasse jamais votre budget.</p><p>Chacun reçoit le même menu ; pour panacher, utilisez la liste ci-dessous.</p></div><div class="mpret" id="pret-equipe"></div>
    <div class="champs"><div class="champ q-pers"><span class="c-tete"><label for="q-n">Personnes</label></span><select id="q-n">${TAILLES_EQUIPE.map(n => `<option>${n}</option>`).join('')}</select></div>${CH_EQ.map(([k, nom, vide]) => `<div class="champ"><span class="c-tete"><label for="q-${k}">${nom}</label>${k === 'f' ? '' : `<label class="avec"><input type="checkbox" id="qa-${k}"${k === 'b' ? ' checked' : ''}> <span>Avec</span></label>`}</span><select id="q-${k}"><option value="">${vide}</option>${listeEq(k).map(m => `<option value="${m.id}">${nomQ(m)}, ${euro(m.prix)}</option>`).join('')}</select><div class="c-photo" id="qph-${k}" hidden></div></div>`).join('')}</div>
    ${remiseTxt() ? `<p>Remise équipe : <b>${remiseTxt()}</b>, boisson de la formule comprise.</p>` : '<p>Boisson de la formule comprise.</p>'}<p id="q-msg" role="status"></p>
    <div class="fin"><b id="q-total"></b><span id="q-eco" class="eco" hidden></span><label class="c-bud">Budget par personne : <input id="q-budget" type="text" inputmode="decimal" autocomplete="off" value="20" maxlength="7"> €</label>${remiseTxt() ? `<span class="remise remise-q">${remiseTxt()}</span>` : ''}<span id="q-etat" role="status"></span><button type="button" class="btn lime" id="q-ajout" data-ajout="">Ajouter au panier</button></div><div id="q-possibles"></div></section>` : '';
  /* the Ticket Restaurant budget, -10 % and the dish filter on one row at the top of the team calculator (owner, 5-7 Dec 2026); V1, and V2/V3's « Déjeuner d'équipe » tab (16 Dec 2026) */
  const budHaut = z => { const b = z && z.querySelector('.fin .c-bud'), c = z && z.querySelector('.champs'); if (b && c && !b.classList.contains('bud-haut')) { b.classList.add('bud-haut'); c.before(b); const i = b.querySelector('input'), e = i && i.nextSibling; if (i) { const g = document.createElement('span'); g.className = 'bud-champ'; i.before(g); g.append(i); if (e && e.nodeType === 3) g.append(e); const rq = z.querySelector('.fin .remise-q'); if (rq) g.append(rq); }
        /* the dish filter on the same row, right of the -10 % badge (owner, 7 Dec 2026); outside the label */
        const w = document.createElement('div'); w.className = 'bud-ligne'; b.before(w); w.append(b); w.insertAdjacentHTML('beforeend', barreFP('fp-tr') + boiteOpt('eq-opt') + '<button type="button" class="btn lime" id="eq-trouver">Trouver mon menu</button><p id="eq-msg" role="status"></p>'); /* the filter of the Ticket Restaurant tab (owner, 29 Dec 2026) */
        /* « Personnes » above the budget (owner, 16 Dec 2026): own one-field row, the 4 menu fields keep theirs */
        const pe = c.querySelector('.q-pers'); if (pe) { const r = document.createElement('div'); r.className = 'champs pers-haut'; w.before(r); r.append(pe); c.classList.add('sans-pers'); } } };
  function lancerCalcEquipe() {
    if (!$('#calc-equipe')) return;
    const L = Object.fromEntries(CH_EQ.map(([k]) => [k, listeEq(k)])), NOM = Object.fromEntries(CH_EQ.map(([k, x]) => [k, x]));
    const c = m => Math.round(m.prix * 100), eu = x => euro(x / 100), get = (k, id) => L[k].find(m => m.id === id), n = () => Number($('#q-n').value);
    const bud = () => { const v = parseFloat(String($('#q-budget').value).replace(',', '.')); return v > 0 && v < 1000 ? Math.round(v * 100) : Infinity; };
    CH_EQ.forEach(([k]) => { if (k !== 'f' && !L[k].length) { $('#qa-' + k).checked = false; $('#qa-' + k).disabled = true; $('#q-' + k).disabled = true; } });
    const actifs = () => CH_EQ.map(([k]) => k).filter(k => L[k].length && (k === 'f' || $('#qa-' + k).checked));
    const LF = k => fpTri(L[k].filter(m => fpOkIds(m.ids)), m => m.prix); /* the dish filter */
    const pris = k => get(k, $('#q-' + k).value), mini = k => Math.min(...LF(k).map(c)), cout = k => pris(k) ? c(pris(k)) : mini(k);
    const ouverts = new Set(); let mot = '';
    const col = (k, reste) => { const tri = LF(k), oui = tri.filter(m => c(m) <= reste), non = tri.filter(m => c(m) > reste), choisi = $('#q-' + k).value;
      return `<div class="pos-col"><h3><span>${NOM[k]}</span> : <span>${oui.length ? `${oui.length} possible${oui.length > 1 ? 's' : ''}` : non.length ? `il manque ${eu(Math.min(...non.map(c)) - reste)}` : fpVide()}</span></h3><div class="pos-l">${oui.map(m => `<button type="button" class="pos" data-q="${k}" data-id="${m.id}" aria-pressed="${choisi === m.id}"><span>${nomQ(m)}</span> <b>${euro(m.prix)}</b></button>`).join('')}</div>${non.length ? `<details data-q="${k}"${ouverts.has(k) || !oui.length ? ' open' : ''}><summary>${`Au-dessus du budget (${non.length})`}</summary><ul>${non.map(m => `<li><span>${nomQ(m)}</span> <b>${euro(m.prix)}</b> <small>${`dépasse de ${eu(c(m) - reste)}`}</small></li>`).join('')}</ul></details>` : ''}</div>`; };
    const maj = () => {
      const B = bud(), act = actifs(), N = n(), choix = act.map(pris).filter(Boolean), per = choix.reduce((t, m) => t + c(m), 0), besoin = act.reduce((t, k) => t + cout(k), 0), reste = k => B - act.filter(j => j !== k).reduce((t, j) => t + cout(j), 0);
      CH_EQ.forEach(([k]) => { const m = act.includes(k) ? pris(k) : null, z = $('#qph-' + k), id = m ? m.id : ''; if (z.dataset.id === id) return; z.dataset.id = id; z.hidden = !m;
        z.innerHTML = !m ? '' : m.ids[0] === MENU_BANH_BAO.id ? (MENU_BANH_BAO.photo ? `<img src="${esc(MENU_BANH_BAO.photo)}" alt="${esc(nomQ(m))}" width="150" height="130">` : dessin('bao', '#fffaf0')) : `<img src="${photoPlat(platCarte(m.ids[0]))}" alt="${esc(nomQ(m))}" width="150" height="130">`; });
      $('#q-total').textContent = eu(per * N);
      { const e = (choix.reduce((t, m) => t + Math.round(m.plein * 100), 0) - per) * N; $('#q-eco').hidden = !(e > 0); $('#q-eco').textContent = `Économie ${eu(e)}`; }
      $('#q-etat').textContent = pris('f') && B < Infinity ? (per <= B ? `Il vous reste ${eu((B - per) * N)}` : `Budget dépassé de ${eu((per - B) * N)}`) : '';
      $('#q-ajout').disabled = !pris('f'); $('#q-ajout').dataset.ajout = pris('f') ? choix.flatMap(m => Array(N).fill(m.id)).join(',') : '';
      CH_EQ.forEach(([k]) => { const r = reste(k); $$(`#q-${k} option`).forEach(o => { const m = get(k, o.value), ok = !m || fpOkIds(m.ids); o.hidden = !ok; o.disabled = !!m && (c(m) > r || !ok); }); });
      $('#q-msg').innerHTML = act.some(k => !LF(k).length) ? `<span>${fpVide()}</span>` : B < Infinity && besoin > B ? `<span>${`Pas possible avec ${eu(B)} par personne.`}</span> <span>${`à partir de ${eu(besoin)}`}</span>` : mot ? `<span>${mot}</span>` : '';
      $('#q-msg').classList.toggle('non', act.some(k => !LF(k).length) || B < Infinity && besoin > B);
      $('#q-possibles').innerHTML = B < Infinity ? act.map(k => col(k, reste(k))).join('') : '';
    };
    $('#q-possibles').addEventListener('click', e => {
      const s = e.target.closest('summary'); if (s) { const k = s.parentNode.dataset.q; s.parentNode.open ? ouverts.delete(k) : ouverts.add(k); return; }
      const b = e.target.closest('.pos'); if (!b) return; const sel = $('#q-' + b.dataset.q); sel.value = sel.value === b.dataset.id ? '' : b.dataset.id; mot = ''; maj();
      const x = $(`#q-possibles [data-id="${b.dataset.id}"]`); if (x) x.focus({ preventScroll: true });
    });
    CH_EQ.forEach(([k]) => {
      $('#q-' + k).oninput = () => { if (k !== 'f' && $('#q-' + k).value) $('#qa-' + k).checked = true; mot = ''; maj(); };
      if (k !== 'f') $('#qa-' + k).oninput = () => { if (!$('#qa-' + k).checked) $('#q-' + k).value = ''; mot = ''; maj(); };
    });
    $('#q-n').oninput = () => { mot = ''; maj(); }; $('#q-budget').oninput = () => { mot = ''; maj(); };
    /* a first menu, the closest to the budget: when the page opens and when the dish filter changes. No « Auto » button any more (owner, 30 Dec 2026) */
    const composer = () => {
      const B = bud(), act = actifs(); let l = [[]]; for (const k of act) l = l.flatMap(x => LF(k).map(m => [...x, m]));
      l = l.map(x => ({ x, t: x.reduce((t, m) => t + c(m), 0) })).filter(m => m.t <= B);
      if (!l.length) { mot = act.some(k => !LF(k).length) ? fpVide() : 'Aucun menu équipe dans ce budget.'; return maj(); }
      const haut = Math.max(...l.map(m => m.t)), bons = B < Infinity ? l.filter(m => m.t >= haut - 150) : l, cle = x => x.map(m => m.id).join(), actuel = act.map(k => $('#q-' + k).value).join(), autres = bons.filter(m => cle(m.x) !== actuel), ch = autres.length ? autres : bons;
      ch[Math.floor(Math.random() * ch.length)].x.forEach((m, i) => { $('#q-' + act[i]).value = m.id; });
      mot = autres.length ? 'Menu composé.' : 'Menu composé : c’est la seule possibilité.'; maj();
    };
    /* dish filter changed: a choice that no longer matches goes, and another menu is made among what matches */
    fpAbonnes.push(() => { let x = false; CH_EQ.forEach(([k]) => { const m = pris(k); if (m && !fpOkIds(m.ids)) { $('#q-' + k).value = ''; x = true; } }); mot = ''; if (x || !pris('f')) composer(); else maj(); });
    if (CH_EQ.some(([k]) => $('#q-' + k).value)) maj(); else composer();
  }
  const carteYacht = () => `<li class="t-ticket t-yacht"><img src="assets/banniere/boon-hoian.webp" alt="Menu Croisière"><div><div class="tr-titre"><h2><svg class="ancre" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.500"/><path d="M12 7.500V21M8 11h8M4 14a8 8 0 0 0 16 0M4 14l-1.500 1.500M20 14l1.500 1.500"/></svg>Menu Croisière</h2>${YACHT_BIENTOT ? '<span class="remise">2027</span>' : ''}</div><p>Les plats MamaBoon dressés avec l’arrivage du port, livrés à bord à Antibes</p><ul>${CROISIERE.plats.filter(p => p[0] !== 'apero-sa').map(p => `<li><span>${p[1]}</span><b>${euro(p[4])}</b></li>`).join('')}</ul><a class="btn lime" href="${document.body.dataset.page === 'trattoria' ? '' : 'index.html'}#yacht">Découvrir le Menu Croisière</a></div></li>`;
  const carrousel = () => `<section class="bande traiteur" id="traiteur"><div class="bande-tete"><h2>Nos best sellers</h2><div class="fleches"><button id="pause" aria-label="Mettre en pause"></button><button id="prec" aria-label="Plats précédents">‹</button><button id="suiv" aria-label="Plats suivants">›</button></div></div>
    <ul class="piste" id="piste" tabindex="0" aria-label="Plats du traiteur, défilement horizontal">${TRAITEUR.map(carteTraiteur).join('')}</ul>
    <p class="note">Prix de la carte en ligne d’Antibes ou des affiches MamaBoon, disponibilité selon la boutique et la saison. L’abus d’alcool est dangereux pour la santé, à consommer avec modération.</p></section>`;
  /* ── ready menus per budget (owner, 29 Dec 2026): a dropdown of seven budgets, each with a menu ready to order; every dish can be changed, and what is left
     of the budget proposes a starter, a dessert or a drink. One card for Ticket Resto, team lunch and meeting tray (× the number of people).
     Prices are never invented: the sum of the dishes, or the shop's own lunch formula and the dessert at the formula price when they are cheaper.
     A named offer dearer than its budget says how much is missing and proposes the best menu that fits. [budget, name, [[courses, family of the main]]] */
  const BUDGETS = [[9, 'Petit midi', [['p', 'menu-banhbao']]], [10, 'Bánh mì', [['p', 'banhmi']]], [12, 'Bánh mì + boisson', [['pb', 'banhmi']]], [15, 'Cơm + boisson', [['pb', 'coms']]], [18, 'Boon + boisson', [['pb', 'boons']]],
    /* no drink, companies have their own; two vouchers of 9 € or 12 € (owner, 29 Dec 2026) */ [18, 'Entrée + plat (2 × 9 €)', [['ep', '']], null, 'entree-plat'], [18, 'Plat + dessert (2 × 9 €)', [['pd', '']], null, 'plat-dessert'], [20, 'Plat + boisson + dessert', [['pbd', '']]], [24, 'Entrée + plat + dessert (2 × 12 €)', [['epd', '']], null, 'trois-plats'], [25, 'Menu Gourmet complet', [['epbd', ''], ['pbd', 'boons']]]];
  /* the shop's own list (Admin › Catalogue par boutique); none saved = the seven above. [budget, name, automatic choice, dishes chosen by the shop] */
  const REGLES_B = Object.fromEntries([...['banhbao', 'banhmi', 'banhmi-b', 'com-b', 'boon-b', 'plat-d-b', 'complet'].map((k, i) => [k, BUDGETS.filter(x => !x[4])[i][2]]), ...BUDGETS.filter(x => x[4]).map(x => [x[4], x[2]])]);
  /* several menus may share a budget: the first is « 18 », the next « 18-1 », « 18-2 ». An amount typed by hand takes the first */
  const clePre = (x, l) => { const i = l.filter(y => y[0] === x[0]).indexOf(x); return x[0] + (i > 0 ? '-' + i : ''); }, preDe = (B, v, ou) => { const l = budgets(ou), m = l.filter(x => x[0] * 100 === B), x = m.find(y => clePre(y, l) === v) || m[0]; return x && Object.assign([...x], { cle: clePre(x, l) }); };
  const sansBoisson = p => !!(p && p[2] && p[2].every(([c]) => c.length > 1 && !c.includes('b')));
  /* ou = the tab: ticket, equipe or plateau; a menu may be for some of them only (owner, 30 Dec 2026) */
  const OU_PRET = { 'pret-ticket': 'ticket', 'pret-equipe': 'equipe', 'pret-plateau': 'plateau' };
  const budgets = ou => { const l = (CONFIG.menusBudget || {})[boutique]; return l && l.length ? l.filter(m => !m.onglets || !ou || m.onglets.includes(ou)).map(m => [m.budget, m.nom, REGLES_B[m.regle] || null, m.regle ? null : m.plats]) : BUDGETS; };
  const PRETS = [], COURS = [['e', 'Entrée', 'Sans entrée', 'entrees'], ['p', 'Plat', ''], ['d', 'Dessert', 'Sans dessert', 'desserts'], ['b', 'Boisson', 'Sans boisson', 'boissons']];
  const ct = n => Math.round(n * 100), platPret = id => id === MENU_BANH_BAO.id ? MENU_BANH_BAO : platCarte(id);
  const listePret = k => { const sec = COURS.find(x => x[0] === k)[3], S = [...CARTE, ...HORS_CARTE], l = k === 'p' ? [...S.flatMap(s => s.plats).filter(p => /^(banhmi|coms|boons|jour)-/.test(p.id)), MENU_BANH_BAO] : S.filter(s => s.id === sec).flatMap(s => s.plats);
    return l.filter(p => p.prix && !p.masque && !p.indispo && enVente(p.id) && !(CONFIG.fiches || {})[p.id]?.al && !/bacho/i.test(p.nom) && fpOkPlat(p.id, k !== 'p')); };
  const midisPret = () => MENUS_EQUIPE.filter(m => m.cat === 'f' && !m.masque && enVente(m.id));
  /* the cheapest way to buy these dishes: { ids for the basket, t = cents, plein = sum of the dishes }. Main and drink first: the basket counts them before the dessert at the formula price */
  const coutPret = (s, midi) => { const base = [s.p, s.b, s.e, s.d].filter(Boolean), som = l => l.reduce((t, id) => t + ct(platPret(id).prix), 0), plein = som(base), l = [{ ids: base, t: plein }];
    if (s.d === AJOUT.base && ajoutDispo() && (s.p === MENU_BANH_BAO.id || s.b === 'boissons-0' && FORMULES.some(f => f.choix.some(c => c.ids[0] === s.p && c.ids[1] === s.b)))) l.push({ ids: base.map(x => x === s.d ? AJOUT.id : x), t: plein - ct(platPret(s.d).prix) + ct(AJOUT.prix) });
    midi.forEach(m => { if (m.ids.every(x => base.includes(x))) { const r = base.filter(x => !m.ids.includes(x)); l.push({ ids: [m.id, ...r], t: ct(m.prix) + som(r) }); } });
    return { ...l.reduce((a, b) => b.t < a.t ? b : a), plein }; };
  /* the menu proposed for a budget (cents): the most food that fits; else the cheapest of the named offer */
  const proposerPret = (B, pre, complet) => { /* complet (meeting tray): the full menu keeps its starter even when it is a little over the budget */ const midi = midisPret(), L = Object.fromEntries(COURS.map(([k]) => [k, listePret(k)])), eau = Math.min(...L.b.map(p => p.prix)); let bas = null;
    /* the shop's own dishes, while all of them are on sale and pass the visitor's filter; else the best menu of the budget */
    { const f = pre && pre[3]; if (f && COURS.every(([k]) => !f[k] || L[k].some(p => p.id === f[k]))) { const s = { e: f.e || '', p: f.p || '', d: f.d || '', b: f.b || '' }; return { s, c: coutPret(s, midi) }; } }
    L.b = L.b.filter(p => p.prix <= eau + .5); /* a simple drink by default, the others are in the list */
    for (const [cours, fam] of pre && pre[2] || [['epbd', ''], ['pbd', ''], ['pb', '']]) { let P = fam ? L.p.filter(p => p.id === fam || p.id.startsWith(fam + '-')) : L.p; if (!P.length) P = L.p; if (pre && P.length > 1) P = P.filter(p => p.id !== MENU_BANH_BAO.id); let haut = null, cher = null;
      const V = k => cours.includes(k) && L[k].length ? L[k].map(p => p.id) : [''];
      for (const p of P) for (const b of p.id === MENU_BANH_BAO.id ? [''] : V('b')) for (const e of V('e')) for (const d of V('d')) { const s = { e, p: p.id, d, b }, c = coutPret(s, midi);
        if (c.t <= B && (!haut || c.plein > haut.c.plein || c.plein === haut.c.plein && c.t < haut.c.t)) haut = { s, c }; if (!cher || c.t < cher.c.t) cher = { s, c }; }
      if (haut) return haut; if (complet && pre && cours === 'epbd' && cher) return cher; if (cher) bas = cher; }
    return bas; };
  const nomPret = s => [s.p, s.e, s.d, s.b].filter(Boolean).map(id => platPret(id).nom).join(' + ');
  const majPrets = () => PRETS.forEach(p => p.maj());
  /* English: the budget form and its card sit in a block the page translator leaves alone (V2, V3), so they are translated here */
  const tradPret = z => { if (LANGUE !== 'en') return; const w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT); for (let x = w.nextNode(); x; x = w.nextNode()) { const v = x.nodeValue.replace(/\s+/g, ' ').trim(), e = v && EN.tr(v); if (e && e !== v) x.nodeValue = x.nodeValue.replace(/^(\s*)[^]*?(\s*)$/, (m, a, b) => a + e + b); } z.querySelectorAll('[label],[aria-label]').forEach(x => ['label', 'aria-label'].forEach(a => { if (x.hasAttribute(a)) x.setAttribute(a, EN.tr(x.getAttribute(a))); })); };
  /** z: the card, champ: the budget field next to which the dropdown goes, avant: where, nb: number of people */
  function lancerPret(z, champ, avant, nb, titre, complet) {
    if (!z || !champ || z.dataset.pret) return; z.dataset.pret = '1';
    const sel = document.createElement('select'); sel.className = 'bud-pre'; sel.setAttribute('aria-label', 'Budgets proposés'); sel.innerHTML = budgets(OU_PRET[z.id]).map((x, i, l) => `<option value="${clePre(x, l)}">${x[0]} € · ${esc(x[1])}</option>`).join('') + '<option value="">Autre budget</option>'; avant.before(sel); tradPret(champ.form || avant.parentNode);
    const lu = () => { const v = parseFloat(String(champ.value).replace(',', '.')); return v > 0 && v < 1000 ? ct(v) : 0; }, preset = () => preDe(lu(), sel.value, OU_PRET[z.id]); let s = null;
    const refaire = () => { const p = preset(); sel.value = p ? p.cle : ''; s = lu() ? proposerPret(lu(), p, complet)?.s : null; maj(); };
    const maj = () => { const B = lu(), N = Math.max(1, nb()); if (!s) { z.innerHTML = B && fpActif() ? `<p class="fp-vide">${fpVide()}</p>` : ''; return; }
      const midi = midisPret(), c = coutPret(s, midi), L = Object.fromEntries(COURS.map(([k]) => [k, listePret(k)])), avec = (k, id) => coutPret({ ...s, [k]: id, ...(k === 'p' && id === MENU_BANH_BAO.id ? { b: '' } : {}) }, midi).t, reste = B - c.t, bao = s.p === MENU_BANH_BAO.id, foc = z.contains(document.activeElement) ? document.activeElement.dataset.k : '';
      const opt = (k, p) => `<option value="${p.id}"${p.id === s[k] ? ' selected' : ''}>${esc(p.nom)}, ${euro(p.prix)}</option>`;
      const champs = COURS.map(([k, nom, sans]) => { if (k !== 'p' && !L[k].length || k === 'b' && bao) return ''; const l = [...L[k]].sort((x, y) => x.prix - y.prix), oui = l.filter(p => avec(k, p.id) <= B), non = l.filter(p => !oui.includes(p));
        return `<label class="f-sel"><span>${nom}</span><select data-k="${k}">${sans || !s[k] ? `<option value="">${sans || 'Sans plat'}</option>` : ''}${oui.length ? `<optgroup label="Dans votre budget">${oui.map(p => opt(k, p)).join('')}</optgroup>` : ''}${non.length ? `<optgroup label="Au-dessus du budget">${non.map(p => opt(k, p)).join('')}</optgroup>` : ''}</select></label>`; }).join('');
      /* money left: what can still be added, two ideas per missing course */
      const plus = reste > 0 ? COURS.filter(([k]) => k !== 'p' && !s[k] && !(k === 'b' && (bao || sansBoisson(preset())))).flatMap(([k, nom]) => L[k].map(p => ({ k, nom, p, d: avec(k, p.id) - c.t })).filter(x => x.d <= reste).sort((x, y) => x.d - y.d).slice(0, 2)) : [];
      const autre = reste < 0 ? proposerPret(B, sansBoisson(preset()) ? [0, '', [['pd', '']]] : null) : null, photos = [s.p, s.e, s.d, s.b].filter(Boolean).map(id => id === MENU_BANH_BAO.id ? MENU_BANH_BAO.photo : photoPlat(platCarte(id))).filter(Boolean);
      z.innerHTML = `<div class="mp-photos">${photos.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div><div class="mp-corps"><h3>${titre}</h3><div class="mp-choix">${champs}</div>${bao ? '<p class="mp-note">Thé glacé compris</p>' : ''}
        ${plus.length ? `<div class="mp-plus"><p>Il reste de quoi ajouter :</p>${plus.map(x => `<button type="button" data-k="${x.k}" data-v="${x.p.id}"><span>${x.nom}</span> <b>${esc(x.p.nom)}</b> <em>+${euro(x.d / 100)}</em></button>`).join('')}</div>` : ''}
        <p class="prix">${euro(c.t / 100)}${N > 1 ? ' <small>par personne</small>' : ''}</p><p class="mp-etat${reste < 0 ? ' non' : ''}" role="status">${reste < 0 ? `<b>${euro(-reste / 100)}</b> <span>à compléter par carte ou en espèces</span>` : reste ? `<span>Il vous reste ${euro(reste / 100)}</span>` : '<span>Pile dans votre budget</span>'}</p>
        ${autre && autre.c.t <= B ? `<button type="button" class="mp-dans"><span>Rester dans votre budget :</span> <b>${esc(nomPret(autre.s))}</b> <em>${euro(autre.c.t / 100)}</em></button>` : ''}${c.t > 2500 ? '<p class="mp-note">25 € maximum par jour en titres-restaurant, le reste se règle autrement.</p>' : ''}
        <button type="button" class="btn lime" data-ajout="${c.ids.flatMap(id => Array(N).fill(id)).join(',')}">Ajouter au panier</button>${N > 1 ? `<p class="mp-total"><span>${N} personnes</span> <b>${euro(c.t * N / 100)}</b></p>` : ''}</div>`;
      tradPret(z); const dans = z.querySelector('.mp-dans'); if (dans) dans.onclick = () => { s = autre.s; maj(); }; if (foc) z.querySelector(`select[data-k="${foc}"]`)?.focus({ preventScroll: true }); };
    z.addEventListener('change', e => { const k = e.target.dataset.k; if (!k || e.target.tagName !== 'SELECT') return; s = { ...s, [k]: e.target.value }; if (s.p === MENU_BANH_BAO.id) s.b = ''; maj(); });
    z.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { s = { ...s, [b.dataset.k]: b.dataset.v }; maj(); } });
    sel.onchange = () => { if (!sel.value) { champ.focus(); champ.select(); return; } champ.value = parseInt(sel.value, 10); champ.dispatchEvent(new Event('input', { bubbles: true })); };
    champ.addEventListener('input', refaire); fpAbonnes.push(refaire); PRETS.push({ maj }); refaire();
  }
  /* the meeting tray's « Préférence » is the same dish filter as the other tabs */
  const regimePret = v => { FP.type = v === 'vege' ? 'vege' : FP.type === 'vege' ? '' : FP.type; FP.sansPorc = v === 'porc'; fpSync(); fpAbonnes.forEach(f => { try { f(); } catch (err) { console.warn('filtre', err); } }); };
  const lancerPretEquipe = () => { const q = $('#q-budget'), z = $('#pret-equipe'), l = z && z.parentNode.querySelector('.bud-ligne'); if (!q || !z) return; if (l) l.after(z); lancerPret(z, q, q.closest('.bud-champ') || q, () => Number($('#q-n').value), 'Menu prêt à commander'); $('#q-n').addEventListener('input', majPrets); lancerFiltreEquipe(); };
  /* the team's tick boxes and « Trouver mon menu »: every menu within the budget per person, to order for everyone */
  function lancerFiltreEquipe() {
    const o = '#eq-opt', box = $(o), q = $('#q-budget'), msg = $('#eq-msg'), dj = $('#v2-dj'); if (!box || box.dataset.pret) return; box.dataset.pret = '1';
    const z = Object.assign(document.createElement('div'), { id: 'eq-resultats' }); if (dj) dj.before(z); else $('#pret-equipe').after(z); let touche = false;
    const lu = () => { const v = parseFloat(String(q.value).replace(',', '.')); return v > 0 && v < 1000 ? ct(v) : 0; };
    const suivre = () => { if (touche) return; const B = lu(), s = B && proposerPret(B, preDe(B, (box.closest('.bud-ligne') || document).querySelector('.bud-pre')?.value, 'equipe'))?.s; if (s) $$(o + ' input').forEach(x => { x.checked = !!s[x.value] || x.value === 'b' && s.p === MENU_BANH_BAO.id; }); direOpt(o); };
    const chercher = () => { const B = lu(), C = optCoches(o), N = Number($('#q-n').value); if (!B) { msg.textContent = 'Indiquez votre budget en euros, par exemple 15.'; tradPret(msg); q.focus(); return; }
      COMBIS_EQ = C.length ? fpTri(combis(B, C), m => Math.min(...m.l.map(x => x.c.t))) : []; const n = COMBIS_EQ.reduce((t, m) => t + m.l.length, 0); msg.textContent = motCombis(n, B, $(o + ' summary span').textContent.toLowerCase(), C); tradPret(msg);
      z.innerHTML = n ? `<div class="formules">${COMBIS_EQ.map((m, i) => carteCombi(m, i, B, C, N)).join('')}</div>` : ''; tradPret(z); }, suite = () => { if (msg.textContent) chercher(); };
    $('#eq-trouver').onclick = () => { box.open = false; chercher(); if (z.firstChild) voirMenus('#eq-resultats'); };
    box.addEventListener('change', () => { touche = true; direOpt(o); suite(); }); q.addEventListener('input', () => { suivre(); suite(); }); $('#q-n').addEventListener('input', suite); fpAbonnes.push(suite);
    document.addEventListener('click', e => { if (box.open && !box.contains(e.target)) box.open = false; }); box.addEventListener('keydown', e => { if (e.key === 'Escape') { box.open = false; box.querySelector('summary').focus(); } });
    suivre(); tradPret(dj || $('#calc-equipe')); /* the box then sits in a block the page translator leaves alone */
  }
  /* the Ticket Resto menu: V1's Business page, and since 16 Dec 2026 (owner) V2 and V3 too */
  /* inside the home page: no title, the logo is in the box, left of the budgets (owner, 29 Dec 2026) */
  const boiteOpt = id => `<details class="calc-opt" id="${id}"><summary aria-label="${TE('Que voulez-vous dans votre menu ?', 'What would you like in your menu?')}"><span></span></summary><div>${OPTS.map(([k, f, e]) => `<label><input type="checkbox" value="${k}"><span>${TE(f, e)}</span></label>`).join('')}</div></details>`;
  const blocTickets = () => `${DANS ? '' : `<div class="tr-titre centre">${logoTR}<h2>Ticket Resto Menu</h2></div>`}
    <form class="calc enseigne${DANS ? ' calc-logo' : ''}" id="calc"><label for="budget">Mon budget Ticket Restaurant est de :</label>${DANS ? logoTR : ''}<span class="saisie"><input id="budget" type="text" inputmode="decimal" autocomplete="off" placeholder="15" value="20" maxlength="7"> €</span>${barreFP('fp-tr')}${boiteOpt('calc-opt')}<button class="btn lime">Trouver mon menu</button><p id="calc-msg" role="status"></p></form>
    <div class="mpret" id="pret-ticket"></div><div id="resultats">${tousMenus()}</div>`;
  const traiteur = () => `${carrousel()}<section class="bande tickets" id="tickets">${blocTickets()}<p class="note note-sophia" hidden>À Sophia Antipolis, la carte et les prix peuvent différer : ils sont confirmés par la boutique.</p>${blocChoix()}
    <p class="note">Prix : somme des articles de la carte en ligne d’Antibes, à ajouter un par un au panier de commande. Titres-restaurant plafonnés par la loi à 25 € par personne et par jour ; Ticket Restaurant accepté dans les deux boutiques. Allergènes : voir chaque plat dans la carte.</p></section>`;
  /* ── team lunch (Sophia Antipolis): builds an e-mail to the shop, nothing is stored here ── */
  const equipe = () => { const b = BOUTIQUES[EQUIPE.boutique]; return `<section class="enseigne dej" id="equipe"><div class="eq-tete"><div><p class="eq-lieu"><span>Sophia Antipolis</span></p><h2>Déjeuner d’équipe</h2><p>Trois choix, un seul contact pour la commande et la facture.</p></div><p class="eq-prix"><b>${euro(EQUIPE.prixHT)}</b> <span>HT par personne</span><small>À partir de ${EQUIPE.min} repas</small></p></div>
    <form id="eq" novalidate><div class="eq-choix">${EQUIPE.choix.map(([k, n, c]) => `<div class="eq-plat"><b style="--c:${c}">${n}</b><div class="c-qte"><button type="button" data-eq="${k}" data-d="-1" aria-label="Retirer ${n}">−</button><input name="q-${k}" inputmode="numeric" maxlength="3" value="0" aria-label="${n}"><button type="button" data-eq="${k}" data-d="1" aria-label="Ajouter ${n}">+</button></div></div>`).join('')}</div>
    <p class="eq-total" role="status"><b id="eq-n"></b> <strong id="eq-t"></strong> <span id="eq-manque"></span></p>
    <div class="eq-champs"><label>Jour<input name="date" type="date" min="${jour(1)}" max="${jour(60)}" required></label><label>Heure souhaitée<select name="heure" required><option value="">Choisir</option>${heures(EQUIPE.boutique).map(h => `<option>${h}</option>`).join('')}</select></label>
    <label>Réception<select name="mode"><option value="retrait">Retrait à la boutique</option><option value="livraison">Livraison</option></select></label><label class="eq-adr" hidden>Adresse de livraison<input name="adresse" maxlength="160" autocomplete="street-address"></label>
    <label>Entreprise<input name="societe" required maxlength="80" autocomplete="organization"></label><label>Contact (commande et facture)<input name="nom" required maxlength="80" autocomplete="name"></label><label>E-mail<input name="email" type="email" required maxlength="120" autocomplete="email"></label><label>Téléphone<input name="tel" type="tel" required maxlength="25" autocomplete="tel"></label>
    <label class="eq-large">Adresse de facturation (facultatif)<input name="facture" maxlength="160"></label><label class="eq-large">Message (facultatif)<textarea name="note" maxlength="300" rows="2"></textarea></label></div>
    <p class="petit eq-liv" hidden>${EQUIPE.livraison === null ? 'Le prix de la livraison est indiqué par la boutique avant de valider la commande.' : `Livraison : <b>${euro(EQUIPE.livraison)}</b> HT`}</p>
    <p class="erreur" id="eq-err" role="alert"></p><div class="actions"><button class="btn lime">Préparer ma demande</button><button type="button" class="btn contour" id="eq-copie">Copier ma demande</button><a class="btn contour" href="tel:${b.tel.replace(/\s/g, '')}">Appeler Sophia Antipolis</a></div>
    <p class="petit">Commande à passer au plus tard la veille, du lundi au vendredi. La boutique confirme le créneau, la composition et les allergènes ; la commande est ferme après sa réponse. Votre demande part de votre messagerie : ce site n’en garde rien.</p></form></section>`; };
  function lancerEquipe() {
    const f = $('#eq'), q = k => Math.max(0, parseInt(f['q-' + k].value, 10) || 0), nb = () => EQUIPE.choix.reduce((t, [k]) => t + q(k), 0);
    const maj = () => { const n = nb(), m = EQUIPE.min - n, liv = f.mode.value === 'livraison';
      $('#eq-n').textContent = `${n} repas`; $('#eq-t').textContent = `${euro(n * EQUIPE.prixHT + (liv && EQUIPE.livraison ? EQUIPE.livraison : 0))} HT`;
      $('#eq-manque').textContent = n && m > 0 ? `Il manque ${m} repas (minimum ${EQUIPE.min})` : ''; $('.eq-adr').hidden = $('.eq-liv').hidden = !liv; };
    f.addEventListener('click', e => { const b = e.target.closest('[data-eq]'); if (!b) return; f['q-' + b.dataset.eq].value = Math.min(EQUIPE.max, Math.max(0, q(b.dataset.eq) + Number(b.dataset.d))); maj(); });
    f.addEventListener('input', maj); f.addEventListener('change', maj); maj();
    /* '' = the request is complete */
    const manque = () => {
      const n = nb(), v = x => f[x].value.trim(), d = new Date(v('date') + 'T12:00:00Z').getUTCDay();
      if (n < EQUIPE.min) return `Choisissez au moins ${EQUIPE.min} repas.`;
      if (n > EQUIPE.max) return 'Pour une très grande commande, appelez la boutique.';
      if (!v('date') || v('date') < jour(1) || v('date') > jour(60)) return 'Choisissez un jour à partir de demain.';
      if (!(d > 0 && d < 6)) return 'La boutique de Sophia Antipolis est ouverte du lundi au vendredi.';
      if (!v('heure')) return 'Choisissez une heure.';
      if (v('mode') === 'livraison' && !v('adresse')) return 'Indiquez l’adresse de livraison.';
      if (!v('societe') || !v('nom')) return 'Indiquez votre entreprise et un contact.';
      if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(v('email'))) return 'E-mail invalide.';
      return /^[+\d][\d\s.()-]{7,}$/.test(v('tel')) ? '' : 'Téléphone invalide.';
    };
    /* always in French: the kitchen reads it */
    const texte = () => { const v = x => f[x].value.trim(), n = nb(), eu = x => x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
      return ['Déjeuner d’équipe, MamaBoon Sophia Antipolis', '', ...EQUIPE.choix.filter(([k]) => q(k)).map(([k], i, l) => `${q(k)} x ${NOMS_EQ[k]}`), `Total : ${n} repas x ${eu(EQUIPE.prixHT)} HT = ${eu(n * EQUIPE.prixHT)} HT${v('mode') === 'livraison' ? (EQUIPE.livraison === null ? ' + livraison à confirmer' : ` + livraison ${eu(EQUIPE.livraison)} HT`) : ''}`, '',
        `Jour : ${v('date').split('-').reverse().join('/')} à ${v('heure')}`, v('mode') === 'livraison' ? `Livraison : ${v('adresse')}` : 'Retrait à la boutique', '', `Entreprise : ${v('societe')}`, `Contact (commande et facture) : ${v('nom')}`, `E-mail : ${v('email')}`, `Téléphone : ${v('tel')}`, ...(v('facture') ? [`Facturation : ${v('facture')}`] : []), ...(v('note') ? ['', `Message : ${v('note')}`] : [])].join('\n'); };
    const pret = () => { const m = manque(); $('#eq-err').textContent = m; return !m; };
    f.onsubmit = e => { e.preventDefault(); if (!pret()) return; location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Déjeuner d’équipe, ' + f.societe.value.trim())}&body=${encodeURIComponent(texte().replace(/\n/g, '\r\n'))}`; toast('Votre messagerie s’ouvre : envoyez l’e-mail.'); };
    $('#eq-copie').onclick = async () => { if (!pret()) return; try { await navigator.clipboard.writeText(texte()); toast('Demande copiée'); } catch { toast('La copie est bloquée par le navigateur.'); } };
  }
  /* ── Menu Croisière (Antibes, Juan-les-Pins): menu prices; delivery, minimum and time confirmed by the shop; e-mail request, nothing stored ── */
  const yachtArticles = () => [['Grand Apéro, pour 10 personnes', CROISIERE.grand || []], ['Menus pour quatre, avec champagne', CROISIERE.sets || []], ['Yacht Party, pour 6 personnes', CROISIERE.fete || []], ['Événements en mer', CROISIERE.evenements || []], ['Planches et formules', CROISIERE.plats], ['Cocktails', CROISIERE.boissons]].map(([t, l]) => [t, l.filter(x => !(((CONFIG.croisiere || {}).plats || {})[x[0]] || {}).masque)]).filter(x => x[1].length).map(([t, l]) => [t, l.map(([id, nom, en, desc, prix]) => { const o = ((CONFIG.croisiere || {}).plats || {})[id] || {}; /* names, prices, descriptions edited in the admin "Menus" tab (owner, 3 Dec 2026) */
    return { id: 'cr-' + id, nom: o.nom ? esc(o.nom) : nom, en: o.nom ? '' : en, desc: o.desc ? esc(o.desc) : desc, prix: 'prix' in o ? o.prix : prix, photo: ((CONFIG.croisiere || {}).photos || {})[id] || (CROISIERE.photos || {})[id] || '' }; })]);
  const yacht = () => { const b = BOUTIQUES.antibes, cr = CONFIG.croisiere || {}, th = ['azur', 'marine', 'lagon', 'coucher'].includes(cr.theme) ? cr.theme : 'azur', fond = /^\/api\/photos\/[0-9a-f]{24}\.(webp|jpg|png)$/.test(cr.fond || '') ? cr.fond : ''; return `<section class="enseigne dej yacht th-${th}${fond ? ' a-fond' : ''}" id="yacht"${fond ? ` style="--yt-fond:url('${fond}')"` : ''}><div class="eq-tete"><div><p class="eq-lieu"><a class="btn yt-bateau" href="#yt-livraison" title="Livraison à bord : préparer votre demande"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l2 3h14l2-3H3Z"/><path d="M12 3v14M12 4l6 9h-6M11 7l-5 6h5"/></svg><span>Nous livrons à votre bateau</span></a> <a class="btn lime yt-route" href="${'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('MamaBoon, ' + b.adresse)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 22s7-7.3 7-12.5A7 7 0 0 0 5 9.500C5 14.700 12 22 12 22Z"/><circle cx="12" cy="9.500" r="2.500"/></svg><span>Retrait à notre restaurant</span></a></p><h2 class="yt-enseigne"><img src="assets/croisiere/enseigne-menu-croisiere.webp" width="920" height="246" alt="" aria-hidden="true"><span class="yt-vh">Menu Croisière${YACHT_BIENTOT ? ' <span class="yt-bientot-a">· Bientôt à Antibes</span>' : ' · MamaBoon Antibes'}</span></h2><p class="yt-lead"><b>Le Menu Croisière pour le port d’Antibes.</b> Pensée pour les plaisanciers, les équipages et les groupes en escale à Antibes, cette offre de planches apéritives vietnamiennes et de box à partager sur précommande ouvre la possibilité de capter des commandes de groupe pour les apéritifs et les repas à bord.</p>${YACHT_BIENTOT ? /* owner's text, 3 Dec 2026; lead above it, 7 Dec 2026 */ `<div class="yt-recit"><p>Le bateau se balance doucement, le soleil descend sur Antibes et la mer prend des reflets d’or. On trinque sur le pont, on se passe le plat de nems encore chauds, et personne n’a envie de regarder l’heure.</p><p>C’est pour ces soirs-là qu’on a imaginé le Menu Croisière MamaBoon. Des rouleaux frais aux crevettes et au crabe, une salade de papaye verte préparée au gré de l’arrivage, et de quoi prolonger l’apéro jusqu’à la dernière lueur.</p><p class="yt-bientot-p">Bientôt à emporter à la boutique ou livré à bord de votre bateau.</p><a class="btn lime yt-prevenir" href="inscription.html?src=croisiere">Me prévenir à l’ouverture des réservations</a></div><p hidden>` : '<p>'}${YACHT_BIENTOT ? '' : 'Les plats MamaBoon, dressés avec l’arrivage du port, livrés à bord dans les ports d’Antibes ou prêts à emporter. Choisissez, la boutique d’Antibes confirme.'}</p></div></div>
    ${(() => { const l = yachtArticles().flatMap(x => x[1]).filter(a => a.photo); return l.length ? `<div class="yt-slider" role="region" aria-roledescription="carrousel" aria-label="Tous les plats du Menu Croisière"><div class="yt-rail" aria-hidden="true"></div><div class="yt-sl-piste">${l.map((a, i) => `<figure class="yt-slide" aria-label="${i + 1} / ${l.length}"><img src="${a.photo}" alt="${esc(a.nom)}" loading="${i < 3 ? 'eager' : 'lazy'}"><figcaption><b>${a.nom}</b><span>${a.prix ? euro(a.prix) : 'Disponible Haute saison'}</span><button type="button" class="btn lime" data-voir="${a.id}">Voir le plat</button></figcaption></figure>`).join('')}</div>
      <div class="yt-rail" aria-hidden="true"></div><div class="yt-sl-nav"><button type="button" data-sl="-1" aria-label="Plat précédent">‹</button><button type="button" data-sl-pause aria-label="Mettre en pause" aria-pressed="false">❚❚</button><button type="button" data-sl="1" aria-label="Plat suivant">›</button></div></div>` : ''; })()}
    <form id="yt" novalidate><div class="yt-art">${yachtArticles().map(([t, l], i) => `<details class="yt-groupe" open><summary>${t}</summary><ul class="eqm-l">${l.map(a => `<li data-y="${a.id}">${a.photo ? `<span class="eqm-img"><img src="${a.photo}" alt="${esc(a.nom)}, agrandir" loading="lazy" role="button" tabindex="0"></span>` : ''}<span class="eqm-nom"><b>${a.nom}</b>${a.en && LANGUE !== 'en' ? `<small class="yt-en" lang="en" data-brut>${a.en}</small>` : ''}<span class="yt-desc">${a.desc}</span><span class="eqm-prix"><strong>${a.prix ? euro(a.prix) : 'Disponible Haute saison'}</strong></span></span><span class="c-qte"><button type="button" data-d="-1" aria-label="Retirer ${esc(a.nom)}">−</button><span class="n">0</span><button type="button" data-d="1" aria-label="Ajouter ${esc(a.nom)}">+</button></span></li>`).join('')}</ul></details>`).join('')}</div>
    <p class="petit yt-illu">Photos d’illustration. Les menus Événements en mer sont des idées à composer avec la boutique.</p><fieldset class="yt-sup"><legend>En supplément, selon l’arrivage</legend>${CROISIERE.supplements.map(([k, t]) => `<label><input type="checkbox" name="sup" value="${k}"> <span>${t}</span></label>`).join('')}<p class="petit">Prix et provenance à l’ardoise, donnés par la boutique.</p></fieldset>
    <p class="eq-total" id="yt-livraison" role="status"><b id="yt-n"></b> <strong id="yt-t"></strong></p><p class="petit">L’abus d’alcool est dangereux pour la santé, à consommer avec modération.</p>
    <div class="eq-champs"><label>Personnes à bord<input name="pers" inputmode="numeric" maxlength="3" required></label><label>Jour<input name="date" type="date" min="${jour(1)}" max="${jour(120)}" required></label><label>Heure souhaitée<input name="heure" type="time" step="900" required></label>
      <label>Réception<select name="mode"><option value="bord">Livraison à bord</option><option value="retrait">Retrait à la boutique d’Antibes</option></select></label>
      <label class="yt-port">Port<select name="port"><option>Port Vauban, Antibes</option><option>Port Gallice, Juan-les-Pins (Antibes)</option><option value="autre">Autre port d’Antibes</option></select></label><label class="yt-autre" hidden>Nom du port<input name="autre" maxlength="80"></label>
      <label>Nom du bateau<input name="bateau" maxlength="80" required></label><label class="yt-port">Quai, ponton ou place (facultatif)<input name="place" maxlength="80"></label>
      <label>Votre nom<input name="nom" required maxlength="80" autocomplete="name"></label><label>E-mail<input name="email" type="email" maxlength="120" autocomplete="email"></label><label>Téléphone ou WhatsApp<input name="tel" type="tel" maxlength="25" autocomplete="tel"></label>
      <label class="eq-large">Message : allergies, préférences (facultatif)<textarea name="note" maxlength="400" rows="2"></textarea></label></div>
    <p class="erreur" id="yt-err" role="alert"></p><div class="actions"><button class="btn lime">${YACHT_BIENTOT ? 'Préparer ma pré-demande' : 'Préparer ma demande'}</button><button type="button" class="btn contour" id="yt-copie">Copier ma demande</button><a class="btn contour" ${waBoutique()}>Appeler la boutique d’Antibes</a><a class="btn contour yt-carte" id="yt-carte" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent('Port Vauban, Antibes')}"><span aria-hidden="true">📍</span> <span id="yt-carte-t">Voir le port sur Google Maps</span></a></div>
    <p class="petit">Prix TTC. La livraison au port, le minimum de commande, l’heure et les allergènes sont confirmés par la boutique ; la commande est ferme après sa réponse. Votre demande part de votre messagerie : ce site n’en garde rien.</p></form></section>`; };
  function lancerYacht() {
    /* dish slider: autoplay (paused on touch, hover, focus, reduced motion), arrows, "Voir le plat" opens the dish card */
    { const sl = $('.yt-slider'); if (sl) { const piste = sl.querySelector('.yt-sl-piste'), pas = () => (piste.querySelector('.yt-slide')?.getBoundingClientRect().width || 300) + 14;
      /* slow continuous film-strip movement (owner, 3 Dec 2026): a second copy of the slides makes the loop seamless */
      const orig = [...piste.children]; orig.forEach(x => { const c = x.cloneNode(true); c.classList.add('yt-copie'); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('button').forEach(b => { b.tabIndex = -1; }); piste.append(c); }); piste.classList.add('film');
      const boucle = () => piste.querySelector('.yt-copie').offsetLeft - orig[0].offsetLeft; let pos = 0, attente = 0, t0 = 0;
      const aller = d => { attente = performance.now() + 1600; const b = boucle(); if (d < 0 && piste.scrollLeft < pas()) piste.scrollLeft += b; else if (d > 0 && piste.scrollLeft >= b) piste.scrollLeft -= b; piste.scrollBy({ left: d * pas(), behavior: 'smooth' }); };
      let arret = matchMedia('(prefers-reduced-motion: reduce)').matches, survol = false; const bp = sl.querySelector('[data-sl-pause]'); bp.setAttribute('aria-pressed', String(arret)); bp.textContent = arret ? '▶' : '❚❚';
      const VITESSE = 32; /* pixels per second */
      const film = t => { const dt = t0 ? Math.min(t - t0, 100) : 0; t0 = t; const r = piste.getBoundingClientRect();
        if (arret || survol || document.hidden || t < attente || r.bottom < 0 || r.top > innerHeight) pos = piste.scrollLeft;
        else { pos += VITESSE * dt / 1000; const b = boucle(); if (b > 0 && pos >= b) pos -= b; piste.scrollLeft = pos; ecrit = piste.scrollLeft; }
        requestAnimationFrame(film); };
      requestAnimationFrame(film);
      /* manual scrolling wins (owner: "manually scrollable is glitchy", 3 Dec 2026): any scroll the film did not make pauses it for 3 s,
         hover pauses only for a real mouse (a finger drag fires pointerleave at once), a finger on the strip pauses until 3 s after it lifts */
      let ecrit = -1, doigt = false;
      piste.addEventListener('scroll', () => { if (doigt || Math.abs(piste.scrollLeft - ecrit) > 2) attente = Math.max(attente, performance.now() + 3000); }, { passive: true });
      sl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') survol = true; }); sl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') survol = false; });
      sl.addEventListener('focusin', () => { survol = true; }); sl.addEventListener('focusout', () => { survol = false; });
      piste.addEventListener('touchstart', () => { doigt = true; attente = performance.now() + 864e5; }, { passive: true });
      const lacher = () => { doigt = false; attente = performance.now() + 3000; }; piste.addEventListener('touchend', lacher, { passive: true }); piste.addEventListener('touchcancel', lacher, { passive: true });
      sl.querySelectorAll('[data-sl]').forEach(b => { b.onclick = () => aller(+b.dataset.sl); });
      bp.onclick = () => { arret = !arret; bp.setAttribute('aria-pressed', String(arret)); bp.textContent = arret ? '▶' : '❚❚'; bp.setAttribute('aria-label', arret ? 'Reprendre le défilement' : 'Mettre en pause'); };
      sl.querySelectorAll('[data-voir]').forEach(b => { b.onclick = () => { const li = $(`#yt li[data-y="${b.dataset.voir}"]`); if (!li) return; const d = li.closest('details'); if (d) d.open = true; li.scrollIntoView({ behavior: 'smooth', block: 'center' }); li.classList.remove('yt-vu'); void li.offsetWidth; li.classList.add('yt-vu'); }; }); } }
    const f = $('#yt'); if (!f) return;
    const q = {}, arts = yachtArticles().flatMap(x => x[1]), nb = () => Object.values(q).reduce((a, b) => a + b, 0), total = () => arts.reduce((t, a) => t + (q[a.id] || 0) * Math.round((a.prix || 0) * 100), 0);
    const maj = () => {
      f.querySelectorAll('li[data-y]').forEach(li => { const x = q[li.dataset.y] || 0; li.classList.toggle('pris', x > 0); li.querySelector('.n').textContent = x; li.querySelector('[data-d="-1"]').disabled = !x; });
      $('#yt-n').textContent = `${nb()} article${nb() > 1 ? 's' : ''}`; $('#yt-t').textContent = euro(total() / 100);
      const bord = f.mode.value === 'bord'; f.querySelectorAll('.yt-port').forEach(l => { l.hidden = !bord; }); $('.yt-autre').hidden = !bord || f.port.value !== 'autre';
      /* Google Maps link next to the buttons (owner 10 Dec 2026): the chosen port, or the Antibes shop for a pick-up */
      { const c = $('#yt-carte'); if (c) { const lieu = !bord ? 'MamaBoon, ' + BOUTIQUES.antibes.adresse : f.port.value === 'autre' ? (f.autre.value.trim() || 'Port') + ', Antibes' : f.port.value;
        c.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lieu); $('#yt-carte-t').textContent = bord ? 'Voir le port sur Google Maps' : 'Voir la boutique sur Google Maps'; } }
    };
    f.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const id = b.closest('li').dataset.y; q[id] = Math.max(0, Math.min(99, (q[id] || 0) + Number(b.dataset.d))); maj(); });
    f.addEventListener('change', maj); maj();
    const manque = () => {
      const v = x => f[x].value.trim(), em = v('email'), tel = v('tel');
      if (!nb()) return 'Choisissez au moins un plat.';
      if (!(parseInt(v('pers'), 10) > 0)) return 'Indiquez le nombre de personnes.';
      if (!v('date') || v('date') < jour(1)) return 'Choisissez un jour à partir de demain.';
      if (!v('heure')) return 'Choisissez une heure.';
      if (v('mode') === 'bord' && v('port') === 'autre' && !v('autre')) return 'Indiquez le nom du port.';
      if (!v('bateau')) return 'Indiquez le nom du bateau.';
      if (!v('nom')) return 'Indiquez votre nom.';
      if (!em && !tel) return 'Indiquez un e-mail ou un téléphone.';
      if (em && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(em)) return 'E-mail invalide.';
      return tel && !/^[+\d][\d\s.()-]{7,}$/.test(tel) ? 'Téléphone invalide.' : '';
    };
    const texte = () => { const v = x => f[x].value.trim(), eu = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
      return [`Menu Croisière${YACHT_BIENTOT ? ' (pré-demande)' : ''}, MamaBoon Antibes`, '', ...arts.filter(a => q[a.id]).map(a => `${q[a.id]} x ${a.nom} (${a.prix ? eu(Math.round(a.prix * 100)) : 'prix sur demande'})`), `Total indicatif : ${eu(total())} TTC`, ...([...f.querySelectorAll('[name=sup]:checked')].length ? [`Suppléments (prix et provenance à l’ardoise) : ${[...f.querySelectorAll('[name=sup]:checked')].map(x => CROISIERE.supplements.find(s2 => s2[0] === x.value)[1]).join(' ; ')}`] : []), '',
        `Personnes à bord : ${v('pers')}`, `Jour : ${v('date').split('-').reverse().join('/')} à ${v('heure')}`, v('mode') === 'bord' ? `Livraison à bord : ${v('port') === 'autre' ? v('autre') : v('port')}${v('place') ? ', ' + v('place') : ''}` : 'Retrait à la boutique d’Antibes', `Bateau : ${v('bateau')}`, '',
        `Nom : ${v('nom')}`, ...(v('email') ? [`E-mail : ${v('email')}`] : []), ...(v('tel') ? [`Téléphone : ${v('tel')}`] : []), ...(v('note') ? ['', `Message : ${v('note')}`] : [])].join('\n'); };
    const pret = () => { const m = manque(); $('#yt-err').textContent = m; return !m; };
    f.onsubmit = e => { e.preventDefault(); if (!pret()) return; location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Menu Croisière${YACHT_BIENTOT ? ' (pré-demande)' : ''}, ` + f.bateau.value.trim())}&body=${encodeURIComponent(texte().replace(/\n/g, '\r\n'))}`; toast('Votre messagerie s’ouvre : envoyez l’e-mail.'); };
    $('#yt-copie').onclick = async () => { if (!pret()) return; try { await navigator.clipboard.writeText(texte()); toast('Demande copiée'); } catch { toast('La copie est bloquée par le navigateur.'); } };
    /* "Retrait sur place" (owner, 11 Dec 2026): jumps to the form and picks « Retrait à la boutique d’Antibes » */
    { const r = document.querySelector('.yt-retrait'); if (r && f.mode) r.addEventListener('click', () => { f.mode.value = 'retrait'; f.mode.dispatchEvent(new Event('change', { bubbles: true })); }); }
  }
  const NOMS_EQ = Object.fromEntries(EQUIPE.choix.map(([k, n]) => [k, n]));
  const doux = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  /* auto slide every 5 s, in a loop; waits while the visitor looks, touches or reads elsewhere; pause button */
  function defiler(piste, pas, boutons, pause) {
    const b = $(pause || '#pause'); let marche = doux === 'smooth', survol = false, visible = false, repos = 0;
    const dessiner = () => { b.innerHTML = marche ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l13-7.500z" fill="currentColor"/></svg>'; b.setAttribute('aria-label', marche ? 'Mettre en pause' : 'Relancer le défilement'); };
    const attendre = () => { repos = Date.now() + 9000; };
    b.onclick = () => { marche = !marche; repos = 0; dessiner(); }; dessiner();
    const zone = piste.closest('section');
    piste.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') survol = true; }); piste.addEventListener('pointerleave', () => { survol = false; });
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(n => piste.addEventListener(n, attendre, { passive: true })); boutons.forEach(x => x.addEventListener('click', attendre));
    new IntersectionObserver(l => { visible = l[0].isIntersecting; }, { threshold: .35 }).observe(piste);
    setInterval(() => { if (marche && visible && !survol && !document.hidden && Date.now() > repos && !(zone.contains(document.activeElement) && document.activeElement.matches(':focus-visible') && document.activeElement !== b)) pas(1); }, 5000);
  }
  function lancerPiste(sel, prec, suiv, boucle, pause) {
    const piste = $(sel), tk = piste.querySelector('.t-ticket'), pas = d => {
      const fin = piste.scrollWidth - piste.clientWidth;
      if (boucle && d > 0 && piste.scrollLeft > fin - 8) return piste.scrollTo({ left: 0, behavior: doux });
      if (boucle && d < 0 && piste.scrollLeft < 8) return piste.scrollTo({ left: fin, behavior: doux });
      let x = piste.scrollLeft + d * Math.max(240, piste.clientWidth * .8); const deb = tk ? piste.children[1].offsetLeft - tk.offsetLeft : 0;
      if (tk && d > 0 && piste.scrollLeft < deb - 10) x = deb;
      if (tk && d < 0 && x < deb) x = piste.scrollLeft > deb + 10 ? deb : 0;
      piste.scrollTo({ left: x, behavior: doux });
    };
    piste.scrollLeft = 0;
    const etat = () => { if (boucle) return; $(prec).disabled = piste.scrollLeft < 4; $(suiv).disabled = piste.scrollLeft > piste.scrollWidth - piste.clientWidth - 4; };
    $(prec).onclick = () => pas(-1); $(suiv).onclick = () => pas(1);
    piste.addEventListener('scroll', etat, { passive: true }); addEventListener('resize', etat); etat();
    if (boucle) defiler(piste, pas, [$(prec), $(suiv)], pause);
  }
  /* phones get a shorter page; computers keep the full one */
  const petit = matchMedia('(max-width:620px)').matches;
  const urlLangue = l => { const u = new URL(location.href); u.searchParams.set('lang', l); return esc(u.pathname + u.search + u.hash); };

  /* ── search: groceries + dishes, both languages, accents and typos ignored, best match first ── */
  const SYN = { nem: ['cha gio', 'nems'], soupe: ['pho', 'ramen'], soup: ['pho', 'ramen'], nouille: ['ramen', 'pho', 'bun', 'mi'], noodle: ['ramen', 'pho', 'bun'], sandwich: ['banh mi'], bobun: ['boon', 'bun', 'bo bun'], bun: ['boon'], brioche: ['bao'], eau: ['montcalm', 'vals'], water: ['montcalm', 'vals'], soda: ['cola', 'limonade', 'ginger'], vegan: ['vegetalien', 'vegetarien', 'tofu'], vegetarien: ['tofu', 'vegetalien'], poisson: ['nuoc mam'], porc: ['pork'], dessert: ['mama', 'glace'], biere: ['bacho'], beer: ['bacho'], bio: ['bio', 'organic'], piment: ['sate', 'tuong ot'] };
  const racine = w => w.length > 3 ? w.replace(/[sx]$/, '') : w;
  const decoupe = s => sansAccent(s || '').split(/[^a-z0-9]+/).filter(Boolean).map(racine);
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    let p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const l = [i]; for (let k = 1; k <= b.length; k++) l[k] = Math.min(p[k] + 1, l[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); p = l; }
    return p[b.length];
  }
  let index;
  function construire() {
    const en = EN.noms(), dits = new Set(PLATS_VENTE().map(p => p.nom));
    const sansPrix = [...CARTE.flatMap(s => s.plats.filter(p => !p.prix).map(p => ({ id: p.id, nom: p.nom, vn: '', desc: p.desc, prix: null, rayon: 'trattoria', sous: s.id, plat: true, photo: photoPlat(p), dessin: 'bol', couleur: '#88c013' }))),
      ...TRAITEUR.filter(t => !t.id && !dits.has(t.nom)).map(t => ({ id: 't-sp', nom: t.nom, vn: '', desc: t.desc, prix: null, rayon: 'trattoria', sous: 'traiteur', plat: true, photo: t.photo }))];
    index = [...PLATS_VENTE().filter(p => p.id !== AJOUT.id && !/^e[qbed]-/.test(p.id) && !horsCarte(p.id)), ...sansPrix, ...PRODUITS].map(p => {
      const o = en[p.id] || [], r = rayon(p.rayon), frs = p.fr || '';
      return { p, nom: decoupe([p.nom, p.vn, o[0], frs.split(' ').slice(0, 5).join(' ')].join(' ')), brut: sansAccent([p.nom, p.vn, o[0]].join(' ')), cat: decoupe(r ? r.nom + ' ' + r.sous[p.sous] : p.sous), desc: decoupe([p.desc, o[1], frs].join(' ')) };
    });
  }
  function chercher(q) {
    if (!index) construire();
    const mots = decoupe(q).filter(m => !['de', 'la', 'le', 'les', 'a', 'et', 'the', 'of', 'au', 'du', 'des'].includes(m)).slice(0, 8), phrase = sansAccent(q).trim();
    if (!mots.length) return { forts: [], faibles: [] };
    const noter = (x, m) => {
      let n = 0;
      for (const w of x.nom) { if (w === m) n = Math.max(n, 10); else if (m.length > 1 && w.startsWith(m)) n = Math.max(n, 7); else if (m.length > 2 && w.includes(m)) n = Math.max(n, 5); }
      if (n < 6) for (const s of SYN[m] || []) if ((' ' + x.brut).includes(' ' + s)) n = Math.max(n, 6);
      if (!n) for (const w of x.cat) if (w === m || (m.length > 2 && w.startsWith(m))) n = Math.max(n, 4);
      if (!n && m.length > 3) for (const w of x.nom) { const max = m.length > 6 ? 2 : 1; if (w.length > 2 && distance(m, w, max) <= max) n = Math.max(n, 3); }
      if (!n) for (const w of x.desc) if (w === m || (m.length > 3 && w.startsWith(m))) n = 1;
      return n;
    };
    const l = index.map(x => { const ns = mots.map(m => noter(x, m)); return { p: x.p, min: Math.min(...ns), s: ns.reduce((a, b) => a + b, 0) / mots.length + (x.brut.startsWith(phrase) ? 4 : x.brut.includes(phrase) ? 2 : 0) + (x.p.plat ? 4.5 : 0) - (x.p.prix ? 0 : 5) - (x.p.sous === "traiteur" ? .3 : 0) }; }).filter(x => x.min > 0).sort((a, b) => b.s - a.s);
    const exact = l.some(x => x.min > 3), forts = l.filter(x => exact ? x.min > 3 : x.min > 1);
    return forts.length ? { forts: forts.map(x => x.p), faibles: l.filter(x => x.min === 1 || (x.min > 0 && !forts.includes(x))).filter(x => x.min < 2).map(x => x.p) } : { forts: l.map(x => x.p), faibles: [] };
  }
  function suggestions() {
    const f = $('.recherche'), i = f.q, z = document.createElement('div'); z.id = 'sugg'; z.hidden = true; z.setAttribute('role', 'listbox'); z.setAttribute('aria-label', 'Suggestions'); f.after(z);
    i.autocomplete = 'off'; i.setAttribute('role', 'combobox'); i.setAttribute('aria-controls', 'sugg'); i.setAttribute('aria-expanded', 'false');
    let pos = -1;
    const fermer = () => { z.hidden = true; pos = -1; i.setAttribute('aria-expanded', 'false'); };
    const voir = () => {
      const q = i.value.trim(); if (q.length < 2) return fermer();
      const l = chercher(q).forts; pos = -1;
      z.innerHTML = l.length ? l.slice(0, 7).map(p => `<a role="option" href="${lienProduit(p)}"><span class="s-img">${visuel(p)}</span><span class="s-nom">${p.nom}<small>${p.plat ? 'MamaBoon Traiteur' : rayon(p.rayon).nom}</small></span><b>${p.prix ? euro(p.prix) : ''}</b></a>`).join('') + `<a role="option" class="s-tout" href="epicerie.html?q=${encodeURIComponent(q)}">Voir tous les résultats</a>` : '<p>Aucun produit ne correspond.</p>';
      const a = f.getBoundingClientRect(), o = f.offsetParent.getBoundingClientRect(); z.style.left = a.left - o.left + 'px'; z.style.top = a.bottom - o.top + 6 + 'px'; z.style.width = a.width + 'px';
      z.hidden = false; i.setAttribute('aria-expanded', 'true');
    };
    i.addEventListener('input', voir); i.addEventListener('focus', voir);
    i.addEventListener('keydown', e => {
      const a = [...z.querySelectorAll('a')];
      if (e.key === 'Escape') return fermer();
      if (z.hidden || !a.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pos = (pos + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach((x, k) => x.classList.toggle('vise', k === pos)); }
      if (e.key === 'Enter' && pos >= 0) { e.preventDefault(); a[pos].click(); }
    });
    z.addEventListener('click', fermer);
    document.addEventListener('click', e => { if (!f.contains(e.target) && !z.contains(e.target)) fermer(); });
    f.addEventListener('submit', e => { if (!i.value.trim()) { e.preventDefault(); i.focus(); } });
  }

  /* ── installable app (owner, 27 Dec 2026): « Installer l'app » is gone everywhere once the app is installed, inside the app and in the browser. First visit
     on a phone: a small window at the bottom of the screen with one button (no browser installs without a tap); « Plus tard » = never shown again, the
     button under the top bar stays. It is not a <dialog>: the clip and the song go on (js/chanson.js waits for closed dialogs).
     Installed = we run inside the app, or the browser says so (appinstalled; getInstalledRelatedApps, Chrome on Android, from related_applications in the
     manifests), or the visitor does (« C'est fait »: Safari never tells). A new beforeinstallprompt means it was removed: the button is back.
     Android (owner, 27 Dec 2026: « auto install for mobile »): a touch anywhere opens the phone's own install window as soon as Chrome allows it. Chrome wants a
     first touch AND about 30 seconds on the site, so « Installer » can be tapped too early: the steps then show, and « Installer maintenant » appears in them
     when Chrome is ready. « Plus tard » or a refusal = asked again the next day, no longer never. Inside Zalo, Facebook, Instagram…: no app can be
     installed there, a button opens the site in Chrome. Computers: no app at all,
     no button (css/site.css) and no window. ── */
  let invite = null, appLance = false; const DEDANS = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone, KIOSK = /(^|\.)kiosk\./i.test(location.hostname) || new URLSearchParams(location.search).get('kiosque') === '1';
  const memo = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  function installee(on) { document.body?.classList.toggle('app-ok', on); if (!KIOSK) memo('mbg-app', on ? '1' : null); if (on) document.getElementById('app-offre')?.remove(); }
  addEventListener('beforeinstallprompt', e => { invite = e; if (!DEDANS) installee(false); document.querySelector('#dapp [data-direct]')?.removeAttribute('hidden'); });
  addEventListener('appinstalled', () => { installee(true); toast(LANGUE === 'en' ? 'App installed. Thank you!' : 'App installée. Merci !'); });
  function lancerApp() {
    if (appLance) return; appLance = true;
    const T = (f, x) => LANGUE === 'en' ? x : f, mobile = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
    if (DEDANS) installee(true); else if (memo('mbg-app') === '1' && !invite) document.body.classList.add('app-ok');
    const su = DEDANS || !navigator.getInstalledRelatedApps ? Promise.resolve() : navigator.getInstalledRelatedApps().then(l => { if (l.length) installee(true); }, () => {});
    /* the browser's own install window: true = it was shown */
    async function demander() { const i = invite; invite = null; try { const r = await i.prompt(), c = r?.outcome || (await i.userChoice)?.outcome; if (c === 'accepted') { document.body.classList.add('app-ok'); toast(T('Installation en cours…', 'Installing…')); } return true; } catch { return false; } }
    /* first visit on a phone; not on the kiosk, in the basket, on an order, nor for a link straight to a dish or a group */
    const VU = 'mbg-app-vu', vu = () => Date.now() - (+memo(VU) || 0) < 864e5, noter = () => memo(VU, String(Date.now())), direct = [...new URLSearchParams(location.search).keys()].some(k => /^(groupe|gb|gp|annule|id|k|apercu|dans|kiosque|caisse)$/.test(k));
    const accueillir = mobile && !DEDANS && !KIOSK && !direct && self === top && !['panier', 'commande'].includes(document.body.dataset.page) && !vu();
    /* not on a field, nor on a link that leaves the page (it would close the window at once): the next touch then */
    if (accueillir) document.addEventListener('click', async e => { const c = e.target, a = c.closest('a[href]'); if (!invite || vu() || document.documentElement.dataset.p3 || document.body.classList.contains('app-ok') || c.closest('[data-app],.app-non,#dapp,input,select,textarea,label') || (a && !(a.hash && a.href.split('#')[0] === location.href.split('#')[0]))) return;
      const i = invite; if (await demander()) { noter(); document.getElementById('app-offre')?.remove(); } else invite ||= i; }, true);
    if (accueillir) su.then(() => setTimeout(() => {
      if (vu() || document.body.classList.contains('app-ok') || document.documentElement.dataset.p3 || document.getElementById('app-offre')) return;
      const o = document.createElement('section'); o.id = 'app-offre'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-labelledby', 'app-offre-t');
      o.innerHTML = `<img src="assets/app-mascotte.png" width="64" height="64" alt=""><div><h2 id="app-offre-t">${T('L’app MamaBoon', 'The MamaBoon app')}</h2><p>${T('Commandez en un geste depuis votre écran d’accueil.', 'Order in one tap from your home screen.')}</p></div><button type="button" class="app-oui" data-app>${T('Installer', 'Install')}</button><button type="button" class="app-non">${T('Plus tard', 'Later')}</button>`;
      o.querySelector('.app-non').onclick = () => { noter(); o.remove(); }; document.body.append(o); }, 2500));
    /* the « App » button (top bar on computers, under it on phones) and « Installer »: the browser's install window when it allows one, else the steps for this phone */
    document.addEventListener('click', async e => { if (!e.target.closest('[data-app]')) return; e.preventDefault(); document.getElementById('app-offre')?.remove();
      if (invite) { document.getElementById('dapp')?.close(); if (await demander()) { noter(); return; } } /* else the steps */
      const n = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(n) || (/Macintosh/.test(n) && navigator.maxTouchPoints > 1), samsung = /SamsungBrowser/.test(n), droid = /Android/.test(n), dansAppli = /; wv\)|FBAN|FBAV|FB_IAB|Instagram|Zalo|Messenger|TikTok|musical_ly|Line\//i.test(n);
      const etapes = ios ? [T('Ouvrez ce site dans Safari.', 'Open this site in Safari.'), T('Touchez Partager (le carré avec une flèche).', 'Tap Share (the square with an arrow).'), T('Touchez « Sur l’écran d’accueil », puis Ajouter.', 'Tap “Add to Home Screen”, then Add.')]
        : dansAppli ? [T('Cette page est ouverte dans une autre appli : l’installation n’y est pas possible.', 'This page is open inside another app: nothing can be installed from here.'), T('Touchez le bouton jaune pour l’ouvrir dans Chrome, puis « Installer ».', 'Tap the yellow button to open it in Chrome, then “Install”.')]
        : samsung ? [T('Touchez ☰ en bas à droite.', 'Tap ☰ at the bottom right.'), T('Touchez « Ajouter la page à », puis « Écran d’accueil ».', 'Tap “Add page to”, then “Home screen”.')]
        : [T('Touchez ⋮ en haut à droite de Chrome.', 'Tap ⋮ at the top right of Chrome.'), T('Touchez « Installer l’application » (ou « Ajouter à l’écran d’accueil »).', 'Tap “Install app” (or “Add to Home screen”).'), T('Confirmez : l’icône MamaBoon apparaît sur votre écran d’accueil.', 'Confirm: the MamaBoon icon appears on your home screen.')];
      let d = document.getElementById('dapp'); if (!d) { d = document.createElement('dialog'); d.id = 'dapp'; document.body.append(d); }
      d.innerHTML = `<img src="assets/app-192.png" width="84" height="84" alt=""><h2>${T('L’app MamaBoon', 'The MamaBoon app')}</h2><button type="button" class="btn dapp-or" data-app data-direct hidden>${T('Installer maintenant', 'Install now')}</button>${droid && dansAppli ? `<a class="btn dapp-or" href="intent://${location.host}/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.origin + '/')};end">${T('Ouvrir dans Chrome', 'Open in Chrome')}</a>` : ''}<ol>${etapes.map(x => `<li>${x}</li>`).join('')}</ol><button type="button" class="btn lime" data-fait>${T('C’est fait', 'Done')}</button><button type="button" class="btn contour" data-fermer>${T('Plus tard', 'Later')}</button>`;
      d.querySelector('[data-fait]').onclick = () => { installee(true); d.close(); }; d.querySelector('[data-fermer]').onclick = () => { noter(); d.close(); }; if (!d.open) d.showModal(); if (invite) d.querySelector('[data-direct]').hidden = false; });
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/sw.js').catch(() => {});

  /* ── header and footer ── */
  /* Boon Market menu entry (owner, 4 Dec 2026: "make boon market hidable and hide it for now"): shown only when the admin's
     Boon Market tab switch is on; ?apercu=market previews it */
  /* each shop's franchise offer can be hidden from the admin Franchise tab (owner, 8 Dec 2026); shown by default */
  const OFFRE_VISIBLE = k => (((CONFIG.franchise || {})[k]) || {}).visible !== false;
  /* owner, 11 Dec 2026 ("the franchise should show only on the selected location"): STRICTLY per shop.
     A visitor at Antibes sees the Antibes offer only, and nothing at all when it is switched off; same for Sophia.
     (This replaces the earlier fallback that showed the other shop's offer.) */
  /* owner, 11 Dec 2026 ("back end not connected to front end"): the menu and footer entry carries the
     « Titre de la bannière » typed in the admin (Franchise tab), per shop — the other shop's title when
     this shop's own offer is switched off. */
  /* « Texte dans la barre de menu » of the Franchise tab: short on purpose, so the long banner title stays on the page.
     Empty in the admin = "Opportunité Franchise". */
  const ENTREE_FR = k => String((((CONFIG.franchise || {})[k]) || {}).menu || 'Opportunité Franchise').trim();
  const MARKET_VISIBLE = () => (CONFIG.market || {}).visible !== false || /(^|,)market(,|$)/.test(params.get('apercu') || '');
  function cadre() {
    const page = document.body.dataset.page, courant = params.get('rayon');
    const menu = r => `<li data-pour="sophia" class="mob sous has-sub market${page === 'epicerie' && courant === r.id ? ' actif' : ''}"><a href="epicerie.html?rayon=${r.id}">${r.nom}</a>
      <ul>${Object.entries(r.sous).map(([k, v]) => `<li><a href="epicerie.html?rayon=${r.id}&sous=${k}">${v}</a></li>`).join('')}</ul></li>`;
    $('#entete').innerHTML = `
      <a class="saut" href="#contenu">Aller au contenu</a>
      <div class="barre"><label class="je-suis"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M12 22s7-7.3 7-12.5A7 7 0 0 0 5 9.5C5 14.7 12 22 12 22Z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>Je suis à</span> <select id="boutique">${VISIBLES().map(([k, b]) => `<option value="${k}"${k === boutique ? ' selected' : ''}>${b.nom}</option>`).join('')}</select></label>
        <a id="adresse-b" data-brut href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop().adresse)}" target="_blank" rel="noopener">${esc(shop().adresse)}</a>
        <span class="langues notranslate" translate="no" data-brut>${LANGUES.map(([l, n]) => `<a href="${l === 'fr' || l === 'en' ? urlLangue(l) : '#'}" data-langue="${l}" lang="${l}" title="${n}" aria-label="${n}"${(GT || LANGUE) === l ? ' aria-current="true"' : ''}>${drapeau(l)}</a>`).join('')}<label class="l-autres${AUTRES.some(x => x[0] === GT) ? ' actif' : ''}" title="Autres langues">${drapeau('')}<select aria-label="Autres langues, Google Traduction"><option value="">…</option>${AUTRES.map(([l, n]) => `<option value="${l}" lang="${l}"${l === GT ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="l-mobile">${drapeau(GT || LANGUE)}<b>${(GT || LANGUE).slice(0, 2).toUpperCase()}</b><select aria-label="Langue / Language">${[...LANGUES, ...AUTRES].map(([l, n]) => `<option value="${l}" lang="${l}"${l === (GT || LANGUE) ? ' selected' : ''}>${n}</option>`).join('')}</select></label></span>
        <button type="button" class="app-btn" data-app aria-label="Installer l’app MamaBoon"><img src="assets/app-mascotte.png" width="64" height="64" alt=""><span>App</span></button>${/* owner, 16 Dec 2026: « logo + App », the MamaBoon mascot instead of the download arrow */ ''}
        <a class="trouver ou-top" href="boutiques.html"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 22s7-7.3 7-12.5A7 7 0 0 0 5 9.500C5 14.700 12 22 12 22Z"/><circle cx="12" cy="9.500" r="2.500"/></svg><span>Où nous trouver</span></a>
        <span id="horaires">${shop().horaires}</span>
        
        <a id="tel" href="tel:${shop().tel.replace(/\s/g, '')}">${shop().tel}</a></div>
      <div class="tete"><button class="burger" id="burger" aria-expanded="false" aria-controls="menu">Menu</button>
        <a class="logo" href="index.html">${LOGO}</a>
        <div class="confiance"><a data-gm-sans-lien=""><img class="gm" src="assets/gault-millau.png" width="290" height="290" alt="Gault&Millau, guide régional PACA Corse 2024 2025"></a><a href="https://www.google.com/maps/search/?api=1&query=MamaBoon+Antibes" target="_blank" rel="noopener"><img class="ga" src="assets/google-avis.png" width="293" height="66" alt="Google, 993 avis"></a>
          ${POINT('antibes').actif !== false && BOUTIQUES.antibes?.uber ? `<a class="uber-top uber-ent notranslate" translate="no" href="${BOUTIQUES.antibes?.uber}" target="_blank" rel="noopener" aria-label="Commander sur Uber Eats (Antibes)" title="Commander sur Uber Eats"><b>Uber</b><b>Eats</b></a>` : ''}${POINT('antibes').actif === false ? '' : `<a class="deliv-ent notranslate" translate="no" href="${BOUTIQUES.antibes?.deliveroo}" target="_blank" rel="noopener" aria-label="Commander sur Deliveroo (Antibes)" title="Commander sur Deliveroo"><b>deliveroo</b></a>`}<a class="liv-ent cyclo-ent notranslate" translate="no" href="${appelOuWa('06 27 82 72 60')}" target="${TACTILE() ? '_self' : '_blank'}" rel="noopener" title="CycloSophia : déjeuners d’équipe livrés à vélo-cargo sur la technopole, sur précommande" aria-label="CycloSophia, livraison à vélo-cargo : 06 27 82 72 60"><b>🚲 Cyclo</b><b>Sophia</b></a>${UBER_DIRECT ? `<a class="liv-ent udirect-ent notranslate" translate="no" data-tel href="${tel()}" title="Coursier sur demande (Uber Direct) : appelez la boutique" aria-label="Uber Direct, coursier sur demande : appeler la boutique"><span><b>Uber</b> <b>Direct</b></span><small>Sur demande</small></a>` : ''}<a class="tr-entete" href="index.html#tickets"><img class="tr" src="assets/ticket-restaurant.png" width="188" height="79" alt="Ticket Restaurant"></a><span class="cartes-ent" title="Cartes acceptées : CB, Visa, Mastercard, American Express">${cartes(['cb', 'visa', 'mc', 'amex'])}</span></div>
        <form class="recherche" action="epicerie.html" role="search"><input type="search" name="q" aria-label="Rechercher" placeholder="Plats, produits, cà phê…" value="${page === 'epicerie' ? esc(params.get('q') || '') : ''}"><button aria-label="Rechercher"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg></button></form>
        <a class="hotline" data-tel href="tel:${shop().tel.replace(/\s/g, '')}"><i><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg></i><span>Téléphone<b data-teltxt>${shop().tel}</b></span></a>
        <a class="panier" id="lien-panier" href="panier.html"><i><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l1 12H4Z M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/></svg></i><span>Panier<span class="sous"><b id="compteur">0</b> <em id="montant"></em></span></span></a></div>
      <p class="ouverture"><span class="ouvert${ETAT().ouvert === false ? ' ferme' : ''}" id="ouvert-m" data-brut>${ETAT_TXT()}</span>${MARCHE_OUVERT ? '' : '<a data-pour="sophia" class="avis-market" href="market.html">MamaBoon Market : ouverture en février 2027</a><a class="sophia-btn" href="boutiques.html?b=sophia"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 22s7-7.3 7-12.5A7 7 0 0 0 5 9.500C5 14.700 12 22 12 22Z"/><circle cx="12" cy="9.500" r="2.500"/></svg><b>À Sophia Antipolis</b></a>'}<span class="rec-liste"><a class="rec-btn" href="recettes.html">Idées de Recettes</a><span class="rec-sous"><a href="recettes.html#entrees">Entrées</a><a href="recettes.html#plats">Plats</a><a href="recettes.html#desserts">Desserts</a></span></span><a class="inscription petite" href="inscription.html">Inscrivez-vous à nos dégustations gratuites et promotions</a></p>
      <nav id="menu" aria-label="Rayons"><a class="inscription grande" href="inscription.html">Inscrivez-vous à nos dégustations gratuites et promotions</a><ul><li class="mon-compte"><a class="mc-2l" href="#mon-compte" role="button" data-compte><b>Se connecter ou créer votre compte</b><small>pour bénéficier de réductions pour nos membres !</small></a></li>
        <li class="m-acc${page === 'trattoria' && !document.body.dataset.vue ? ' actif' : ''}"><a href="index.html">Accueil</a></li><li class="has-sub trat m-carte"><a href="index.html#la-carte">À la carte</a><ul>${TRAITEUR_ACTIF ? '<li><a href="index.html#traiteur">Nos plats</a></li>' : ''}${familles().map(s => `<li><a href="index.html#${s.id}">${s.nom}</a></li>`).join('')}</ul></li>${TRAITEUR_ACTIF ? `<li class="has-sub trat biz${document.body.dataset.vue === 'business' ? ' actif' : ''}"><a href="business.html">Menu Ticket Resto</a><ul><li class="biz"><a href="index.html#tickets">Ticket Resto Menu</a></li><li class="biz"><a href="index.html#menus-equipe">Menus Équipe</a></li><li class="biz"><a href="index.html#calc-equipe">Calculer mon menu équipe</a></li>${DEJEUNER_EQUIPE ? '<li class="biz"><a href="index.html#equipe">Déjeuner d’équipe</a></li>' : ''}</ul></li><li data-pour="sophia" class="eq-menu"><a href="business.html#calc-equipe">Commander pour mon équipe</a></li><li data-pour="antibes" class="croisiere${document.body.dataset.vue === 'croisiere' ? ' actif' : ''}"><a href="croisiere.html"><svg class="ancre" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.500"/><path d="M12 7.500V21M8 11h8M4 14a8 8 0 0 0 16 0M4 14l-1.500 1.500M20 14l1.500 1.500"/></svg>Menu Croisière${YACHT_BIENTOT ? ' <span class="bientot">Saison 2027</span>' : ''}</a></li>` : ''}${MENUS_PERSO().filter(mn => mn.publie).slice(0, 3).map(mn => `<li${mn.boutique !== 'deux' ? ` data-pour="${mn.boutique}"` : ''} class="menu-perso${document.body.dataset.page === 'menu' && params.get('m') === mn.id ? ' actif' : ''}"><a href="menu.html?m=${esc(mn.id)}">${esc(mn.titre)}</a></li>`).join('')}
        ${TRAITEUR_ACTIF ? `<li class="mob biz-m sous"><a href="index.html#tickets">Ticket Resto Menu</a></li><li data-pour="sophia" class="mob biz-m sous"><a href="index.html#menus-equipe">Menus Équipe</a></li><li data-pour="antibes" class="mob biz-m"><a href="index.html#yacht"><svg class="ancre" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.500"/><path d="M12 7.500V21M8 11h8M4 14a8 8 0 0 0 16 0M4 14l-1.500 1.500M20 14l1.500 1.500"/></svg>Menu Croisière${YACHT_BIENTOT ? ' <span class="bientot">Saison 2027</span>' : ''}</a></li>` : ''}${MENUS_PERSO().filter(mn => mn.publie).slice(0, 3).map(mn => `<li${mn.boutique !== 'deux' ? ` data-pour="${mn.boutique}"` : ''} class="menu-perso${document.body.dataset.page === 'menu' && params.get('m') === mn.id ? ' actif' : ''}"><a href="menu.html?m=${esc(mn.id)}">${esc(mn.titre)}</a></li>`).join('')}${MARKET_VISIBLE() ? `<li data-pour="sophia" class="mob"><a href="market.html">Boon Market <small class="m-ouv">(ouverture 02/2027)</small></a></li><li data-pour="sophia" class="mob sous${page === 'recettes' ? ' actif' : ''}"><a href="recettes.html">Idées de Recettes</a></li>${RAYONS.map(menu).join('')}` : ''}<li class="mob"><a href="boutiques.html">Où nous trouver</a></li><li class="mob"><a ${waBoutique()}>Appeler la boutique</a></li><li class="mob"><a href="inscription.html">Dégustations et promotions</a></li><li class="rejoindre${page === 'rejoindre' ? ' actif' : ''}"><a href="rejoindre.html">MamaBoon recrute</a></li>${(CONFIG.franchise || {}).actif !== false ? `${OFFRE_VISIBLE('ant') ? `<li data-pour="antibes" class="ouvrez${page === 'franchise' ? ' actif' : ''}"><a href="franchise.html">${esc(ENTREE_FR('ant'))}</a></li>` : ''}${OFFRE_VISIBLE('soph') ? `<li data-pour="sophia" class="ouvrez${page === 'franchise' ? ' actif' : ''}"><a href="franchise.html">${esc(ENTREE_FR('soph'))}</a></li>` : ''}` : ''}<li class="histoire${page === 'culture' ? ' actif' : ''}"><a href="culture.html">Notre Histoire</a></li>${MARKET_VISIBLE() ? `<li data-pour="sophia" class="has-sub market-menu bureau-seul${['epicerie', 'market', 'recettes', 'produit'].includes(page) ? ' actif' : ''}"><a href="market.html">Boon Market <span class="bientot">Février 2027</span></a><ul class="mega"><li class="mm-info"><span>Ouverture en février 2027</span><a href="boutiques.html?b=sophia">À Sophia Antipolis</a></li><li class="mm-col"><a class="mm-titre" href="recettes.html">Idées de Recettes</a><a href="recettes.html#entrees">Entrées</a><a href="recettes.html#plats">Plats</a><a href="recettes.html#desserts">Desserts</a></li>${RAYONS.map(r => `<li class="mm-col"><a class="mm-titre" href="epicerie.html?rayon=${r.id}">${r.nom}</a>${Object.entries(r.sous).map(([k, v]) => `<a href="epicerie.html?rayon=${r.id}&sous=${k}">${v}</a>`).join('')}</li>`).join('')}</ul></li>` : ''}</ul></nav>`;
    /* owner, 17 Dec 2026 (screenshot, arrow, « for v1 v2 v3 »): on computers « Téléphone » leaves the green header for the light-blue bar,
       right after the opening hours (after App on the home page, which has no hours there) and before the radio; narrower screens keep it in the header */
    { const ht = $('.tete .hotline'), tete = $('.tete'), placerTel = () => { const ba = $('.barre'); if (!ht || !ba || V2()) return;
        if (innerWidth > 1270) { const vu = x => x && x.getBoundingClientRect().width > 0, apres = [$('#horaires'), ba.querySelector('.ou-top'), ba.querySelector('.app-btn')].find(vu); if (apres && ht.previousElementSibling !== apres) apres.after(ht); ht.classList.add('dans-barre'); }
        else if (ht.parentNode !== tete) { $('#lien-panier').before(ht); ht.classList.remove('dans-barre'); } };
      placerTel(); addEventListener('resize', placerTel); }
    /* "Accès membre" first in the menu, before "Inscrivez-vous" (owner, 14 Dec 2026): the account panel, on every V1 page; compte.js is fetched on the first click where the page has not loaded it */
    document.addEventListener('click', async e => { const z = e.target.closest('[data-compte]'); if (!z) return; e.preventDefault(); if (!window.MBCompte) await new Promise(ok => { const c = document.createElement('script'); c.src = 'js/compte.js'; c.onload = c.onerror = ok; document.head.append(c); }); if (window.MBCompte) window.MBCompte.menu(LANGUE === 'en', z.dataset.compte); else toast('Connexion impossible. Réessayez.'); });
    /* owner, 16 Dec 2026 (later): « Menu Ticket Resto » in the Antibes menu too, after « À la carte »; « Commander pour mon équipe » stays Sophia only */
    /* owner, 16 Dec 2026: « Accueil » (home page) first, then « À la carte » = the « Toute la carte » part of the home page; « Boon Business » = « Menu Ticket Resto » + the « Commander pour mon équipe » button */
    /* owner 14 Dec 2026: Boon Market last in the desktop menu, after Notre Histoire; "Boon Gourmet" / "Boon Business" names; Boon Business is in the Sophia menu only (owner, 14 Dec 2026) */
    /* menu row: keep the owner's big font when it fits, tighten only when the visible items would overflow (3 Dec 2026) */
    { const ul = $('#menu>ul'); if (ul) { const serrer = () => { ul.classList.remove('serre', 'tres-serre', 'mini'); if (innerWidth < 1271) return; const trop = () => [...ul.children].some(li => li.offsetParent && li.getBoundingClientRect().right > ul.getBoundingClientRect().right + 1) || ul.scrollWidth > ul.clientWidth + 1;
        if (trop()) { ul.classList.add('serre'); if (trop()) ul.classList.add('tres-serre'); if (trop()) { ul.classList.add('mini'); /* the team button made the row longer (16 Dec 2026) */ for (const t of [15, 14.5, 14, 13.5, 13, 12.5, 12]) { ul.style.setProperty('--mf', t + 'px'); if (!trop()) break; } } } };
      serrer(); addEventListener('resize', serrer); $('#boutique')?.addEventListener('change', () => setTimeout(serrer, 60)); document.fonts?.ready.then(serrer); if ('ResizeObserver' in window) { const ro = new ResizeObserver(serrer); [...ul.children].forEach(x => ro.observe(x)); } /* a late font widens the items: fit the row again at once */ } }
    /* floating basket (owner, 3 Dec 2026): once the header's basket has scrolled away, the same button floats bottom right
       (above the bottom bar on phones), so its count and total stay the live ones */
    { const lp = $('#lien-panier'); if (lp && page !== 'panier' && 'IntersectionObserver' in window) { const ancre = document.createElement('span'); ancre.className = 'panier-ancre'; ancre.setAttribute('aria-hidden', 'true'); lp.before(ancre);
      new IntersectionObserver(([e]) => lp.classList.toggle('flottant', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(ancre); } }
    $('#pied').innerHTML = `<div class="conf-pied">${$('.confiance').innerHTML}</div><div class="enseigne"><div class="pied-grille">
      <div>${LOGO}<p class="pied-promesse">Le Meilleur du Vietnam et de la France dans votre assiette.</p><button type="button" class="btn lime pied-avis" id="pied-avis"><span aria-hidden="true">★</span> Donnez votre avis</button></div>
      <div><h2>Le marché</h2><a href="recettes.html">Idées de Recettes</a>${RAYONS.map(r => `<a href="epicerie.html?rayon=${r.id}">${r.nom}</a>`).join('')}</div>
      <div><h2>La maison</h2><a href="index.html">MamaBoon Traiteur</a><a href="market.html">MamaBoon Market</a><a href="culture.html">Notre histoire</a><a href="boutiques.html">Où nous trouver</a><a href="rejoindre.html">MamaBoon recrute</a>${(CONFIG.franchise || {}).actif !== false ? (OFFRE_VISIBLE('ant') ? `<a data-pour="antibes" href="franchise.html">${esc(ENTREE_FR('ant'))}</a>` : '') + (OFFRE_VISIBLE('soph') ? `<a data-pour="sophia" href="franchise.html">${esc(ENTREE_FR('soph'))}</a>` : '') : ''}<a href="inscription.html">Dégustations et promotions</a><a href="panier.html">Panier</a></div>
      <div><h2>Informations</h2><a href="mentions-legales.html">Mentions légales</a><a href="cgv.html">Conditions de vente</a><a href="confidentialite.html">Confidentialité</a><a href="credits-photos.html">Crédits photos</a></div>
      <div><h2>Nous suivre</h2><a href="https://www.instagram.com/mamaboon/" target="_blank" rel="noopener">Instagram</a><a href="https://www.facebook.com/MamaBoonWorld" target="_blank" rel="noopener">Facebook</a><a href="https://mamaboon.fr/" target="_blank" rel="noopener">mamaboon.fr</a></div>
      </div>${/* owner, 23 Dec 2026 (V3 screenshot, arrow to « © 2026 SAS MamaBoon », « all version »): the members' button in the footer of every version */ ''}<a class="pied-membre" href="#mon-compte" role="button" data-compte><b>Se connecter ou créer votre compte</b><small>pour bénéficier de réductions pour nos membres !</small></a><p class="copy">${MARCHE_OUVERT ? '© 2026 SAS MamaBoon.' : '© 2026 SAS MamaBoon. MamaBoon Traiteur est ouvert, MamaBoon Market ouvre en février 2027.'}</p></div>`;
    window.MBCompte?.etiquette?.($('#pied .pied-membre'), LANGUE === 'en'); /* « Bonjour … ! » once signed in, where the page loads compte.js */
    /* customer feedback (owner, 10 Dec 2026): stars, shop, message; private, read in Admin › Avis clients. The Google
       links show after EVERY rating (asking only happy customers to post on Google breaks Google's rules). */
    let enquete = /^[\w-]{20,60}$/.test(params.get('avis') || '') ? params.get('avis') : ''; /* the link of « votre repas était comment ? » */
    $('#pied-avis').onclick = () => {
      let d = $('#davis'); if (!d) { d = document.createElement('dialog'); d.id = 'davis'; d.setAttribute('aria-labelledby', 'davis-titre'); document.body.append(d); }
      const bq = Object.hasOwn(BOUTIQUES, boutique) ? boutique : 'site';
      d.innerHTML = `<form id="favis" novalidate><h2 id="davis-titre">Votre avis compte</h2><p>Dites-nous ce qui vous a plu, ce que nous pouvons améliorer, et les plats ou idées que vous aimeriez.</p>
        <fieldset class="avis-etoiles"><legend>Votre note (facultatif)</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="note" value="${n}"><span aria-hidden="true">★</span><b class="vh">${n} sur 5</b></label>`).join('')}</fieldset>
        <label>Boutique<select name="boutique">${VISIBLES().map(([k, b]) => `<option value="${k}"${bq === k ? ' selected' : ''}>MamaBoon ${esc(b.nom)}</option>`).join('')}<option value="site"${bq === 'site' ? ' selected' : ''}>Le site internet</option></select></label>
        <label>Votre message<textarea name="message" rows="3" maxlength="1500"></textarea></label>
        <label>Un plat que vous aimeriez voir chez nous<input name="plats" maxlength="600"></label>
        <label>Une idée pour le site ou la boutique<input name="idees" maxlength="600"></label>
        <label>Prénom (facultatif)<input name="prenom" maxlength="60" autocomplete="given-name"></label>
        <label>E-mail (facultatif, pour vous répondre)<input type="email" name="email" maxlength="120" autocomplete="email"></label>
        <label class="avis-rappel"><input type="checkbox" name="rappel"><span>Vous pouvez me répondre à cette adresse</span></label>
        <input name="site" class="piege" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="aide">Votre avis reste privé : seule l’équipe MamaBoon le lit.</p><p class="avis-err" role="alert"></p>
        <button class="btn lime">Envoyer mon avis</button><button type="button" class="btn contour" data-fermer>Fermer</button></form>`;
      const f = $('#favis'), etoiles = [...f.querySelectorAll('.avis-etoiles label')];
      const peindre = n => etoiles.forEach((l, i) => l.classList.toggle('on', i < n));
      f.querySelectorAll('[name=note]').forEach(r => { r.onchange = () => { peindre(+r.value); f.querySelector('.avis-err').textContent = ''; }; });
      etoiles.forEach((l, i) => { l.onmouseenter = () => peindre(i + 1); }); f.querySelector('.avis-etoiles').onmouseleave = () => peindre(+(f.note.value || 0));
      const fermer = () => d.close(); d.onclick = x => { if (x.target === d || x.target.closest('[data-fermer]')) fermer(); };
      f.onsubmit = async e => { e.preventDefault(); const err = f.querySelector('.avis-err'); err.textContent = '';
        if (!f.note.value && !f.message.value.trim() && !f.plats.value.trim() && !f.idees.value.trim()) { err.textContent = 'Donnez une note, ou écrivez-nous un message, un plat ou une idée.'; return; }
        if (f.rappel.checked && !f.email.value.trim()) { err.textContent = 'Indiquez votre e-mail pour que nous puissions vous répondre.'; f.email.focus(); return; }
        const btn = f.querySelector('button.lime'); btn.disabled = true;
        try { const r = await fetch('/api/avis', { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: JSON.stringify({ note: f.note.value ? +f.note.value : null, boutique: f.boutique.value, message: f.message.value, plats: f.plats.value, idees: f.idees.value, prenom: f.prenom.value, email: f.email.value, rappel: f.rappel.checked, site: f.site.value, ...(enquete ? { enquete } : {}), page: location.pathname + location.search, langue: LANGUE }) });
          if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || 'Envoi impossible. Réessayez.');
          enquete = ''; d.innerHTML = `<h2 id="davis-titre">Merci pour votre avis !</h2><p>Toute l’équipe MamaBoon le lira.</p><p>Vous pouvez aussi le partager sur Google :</p><a class="btn contour" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=MamaBoon+Antibes">MamaBoon Antibes sur Google</a><a class="btn contour" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=MamaBoon+Sophia+Antipolis">MamaBoon Sophia Antipolis sur Google</a><button type="button" class="btn lime" data-fermer>Fermer</button>`; }
        catch (x) { err.textContent = x.message; btn.disabled = false; } };
      d.showModal();
    };
    if (enquete) { $('#pied-avis').onclick(); const n = params.get('etoiles'), r = /^[1-5]$/.test(n || '') && document.querySelector(`#favis [name=note][value="${n}"]`); if (r) { r.checked = true; r.onchange(); } const u = new URL(location.href); ['avis', 'etoiles', 'boutique'].forEach(k => u.searchParams.delete(k)); history.replaceState(history.state, '', u); }
    document.body.insertAdjacentHTML('beforeend', `<nav class="onglets" aria-label="Raccourcis"><a href="index.html"${page === 'trattoria' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0Z M8 7c0-2 2-2 2-4 M13 7c0-2 2-2 2-4"/></svg><span>Traiteur</span></a><a href="index.html#tickets"><i class="tr-ico"><img src="assets/ticket-restaurant.png" width="188" height="79" alt=""></i><span>Tickets</span></a><a href="index.html#calc-equipe"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.500"/><path d="M15.500 14.200A5 5 0 0 1 21 19"/></svg><span class="l2">Menu Team</span></a><a href="boutiques.html"${page === 'boutiques' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-7.300 7-12.500a7 7 0 0 0-14 0C5 14.700 12 22 12 22Z"/><circle cx="12" cy="9.500" r="2.500"/></svg><span>Trouver</span></a><a href="panier.html"${page === 'panier' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l1 12H4Z M8.500 8V6.500a3.500 3.500 0 0 1 7 0V8"/></svg><b class="nb" data-brut></b><span>Panier</span></a></nav>`);
    $('.langues').addEventListener('click', e => { const a = e.target.closest('[data-langue]'); if (!a) return; e.preventDefault(); choisirLangue(a.dataset.langue); });
    $('.langues').addEventListener('change', e => { if (e.target.value) choisirLangue(e.target.value); });
    if (GT) $('#entete').insertAdjacentHTML('afterbegin', `<p class="gt-note notranslate" translate="no" data-brut>${SANS_GOOGLE ? 'This page is shown in English' : 'Google Translate'} · <a href="${urlLangue('fr')}">Français</a> · <a href="${urlLangue('en')}">English</a></p>`);
    lancerApp();
    document.body.insertAdjacentHTML('beforeend', '<div id="toast" role="status" aria-live="polite"></div>');
    suggestions();
    $('#burger').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('#menu').classList.toggle('ouvert'));
    $('#boutique').onchange = e => {
      boutique = e.target.value; ecrire('boutique', boutique); document.body.dataset.boutique = boutique;
      /* owner 7 Dec 2026: choosing Sophia Antipolis opens Boon Business (not from the basket, where the shop is part of the order) */
      /* franchise page: stay and show that shop's takeover proposal (owner, 8 Dec 2026) */
      if (page === 'franchise' || document.body.dataset.page === 'boutiques' || V2() || document.body.classList.contains('v1-accueil')) { location.reload(); return; } /* V1 home: the bar choice reloads the home page for that shop, like the « Je suis à » of the banner (owner, 20 Dec 2026: shop choice in the top bar of every version) */
      if (boutique === 'sophia' && !['panier'].includes(page) && document.body.dataset.vue !== 'business') { location.href = 'business.html' + (params.get('lang') ? '?lang=' + encodeURIComponent(params.get('lang')) : ''); return; }
      cadrer();
      $('#adresse-b').textContent = shop().adresse; $('#adresse-b').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop().adresse);
      $('#horaires').textContent = shop().horaires; if ($('#ouvert-m')) { $('#ouvert-m').innerHTML = ETAT_TXT(); $('#ouvert-m').classList.toggle('ferme', ETAT().ouvert === false); }
      $('#tel').textContent = shop().tel; $('#tel').href = 'tel:' + shop().tel.replace(/\s/g, '');
      $$('[data-zelty]').forEach(a => { a.href = lienCmd(shop()); });
      $$('[data-teltxt]').forEach(a => { a.textContent = shop().tel; });
      $$('[data-tel]').forEach(a => { a.href = tel(); });
    $$('[data-plan]').forEach(a => { a.href = plan(); });
      $$('[data-nom-boutique]').forEach(a => { a.textContent = shop().nom; });
      if (page === 'panier') pages.panier();
      toast(`Boutique choisie : ${shop().nom}`);
    };
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-ajout]');
      if (b) {
        const champ = b.dataset.qte && $(b.dataset.qte), n = champ ? Math.max(1, parseInt(champ.value, 10) || 1) : 1;
        const ids = b.dataset.ajout.split(',').filter(vendable); ids.forEach(id => fixer(id, (panier[id] || 0) + n));
        /* which business menu the dish comes from, for the order's code (server/codes.mjs): BR = Plateau réunion, BT = Ticket Restaurant; team menus are known by their id */
        const mn = b.closest('#pret-plateau,#plateau-reunion,#v2-p-eq') ? 'BR' : b.closest('#tickets,#pret-ticket,#resultats,#v2-p-tk,[data-f]') ? 'BT' : ''; if (mn) ecrire('menus', { ...(lire('menus', {}) || {}), ...Object.fromEntries([...new Set(ids)].map(id => [id, mn])) });
        toast(`Ajouté au panier. <a href="panier.html">Voir le panier</a>`);
      }
      const q = e.target.closest('[data-fixer]');
      if (q) fixer(q.dataset.fixer, Number(q.dataset.q));
    });
    majCompteur();
  }

  /* ── checkout ── */
  const LIBELLES = { stancer: 'Carte bancaire (Stancer)', mypos: 'Carte bancaire (myPOS)', square: 'Carte bancaire (Square)', stripe: 'Carte bancaire, Apple Pay, Google Pay', paypal: 'PayPal', mollie: 'Carte bancaire (Mollie)', get paygreen() { return CONFIG.titresEnLigne?.length ? 'Carte bancaire ou carte titres-restaurant' : 'Carte bancaire'; }, boutique: 'Paiement en boutique, au retrait (carte ou espèces)', ticket: 'Ticket Restaurant papier, au retrait en boutique', mixte: 'Ticket Restaurant + espèces ou carte, au retrait' };
  /* Ticket Restaurant is offered wherever paying at pickup is open (owner, 14 Dec 2026) */
  /* cash at pickup removed; Ticket Restaurant secured by a 50 % card deposit while a card provider is live (owner, 18-19 Dec 2026) */
  const moyens = () => CONFIG.methodes.flatMap(m => m === 'boutique' ? [...(CONFIG.surPlace ? ['boutique', 'mixte'] : []), ...(CONFIG.acompte || CONFIG.surPlace ? ['ticket'] : [])] : [m]) /* paying in the shop: back for the test period (owner, 19 Dec 2026) */ /* paper Ticket Restaurant: 50 % card deposit once a card provider is live; until then without, with paying in the shop (owner, 24 Dec 2026) */, ACOMPTE_V1 = c => Math.min(c, Math.max(50, Math.ceil(c * 0.5))),
    ACOMPTE_TXT = 'Acompte de 50 % par carte maintenant, remboursé dès que vous réglez en Ticket Restaurant au retrait. Pourquoi ? Il réserve votre commande : nous la préparons pour vous à l’heure choisie. Sans retrait, l’acompte est conservé.', LOGO_TR = '<img class="tr-logo" src="assets/ticket-restaurant.png" width="64" height="27" alt="Ticket Restaurant">';
  /* Ticket Restaurant + cash or card at pickup (owner, 24 Dec 2026): same choice and same words as the V3 basket */
  const mxCents = v => { const t = String(v || '').trim().replace(/\s|€/g, '').replace(',', '.'); return /^\d{1,5}(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : NaN; }, mxT = (f, e) => LANGUE === 'en' ? e : f;
  const mxForm = () => `<div class="mx notranslate" id="mx" translate="no" data-brut hidden><label>${mxT('Montant en Ticket Restaurant', 'Amount in Ticket Restaurant')} <span><input name="mxTicket" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(saisie.mxTicket || '')}"> €</span></label><label>${mxT('Le reste', 'The rest')} <select name="mxReste"><option value="especes">${mxT('en espèces', 'in cash')}</option><option value="carte"${saisie.mxReste === 'carte' ? ' selected' : ''}>${mxT('par carte', 'by card')}</option></select></label><p role="status"></p></div>`;
  const mxMaj = f => { const z = $('#mx'); if (!z) return; const tot = net().cents, c = mxCents(f.elements.mxTicket.value), r = tot - c, k = f.elements.mxReste.value === 'carte', e = n => euro(n / 100); z.hidden = f.elements.methode?.value !== 'mixte'; $('p', z).textContent = !(c > 0) ? mxT('Vous donnez les titres et le reste au retrait. Pas de monnaie rendue sur les titres.', 'You hand over the vouchers and the rest at pickup. No change is given on vouchers.') : r <= 0 ? mxT(`Mettez moins que le total de ${e(tot)}.`, `Enter less than the total of ${e(tot)}.`) : mxT(`Au retrait : ${e(c)} en Ticket Restaurant + ${e(r)} ${k ? 'par carte' : 'en espèces'}.`, `At pickup: ${e(c)} with Ticket Restaurant + ${e(r)} ${k ? 'by card' : 'in cash'}.`); };
  let saisie = lire('v2-mode', '') === 'livraison' && lire('v2-coursier', '') ? { recep: lire('v2-coursier', '') } : {};
  const jour = n => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); };
  /* everything in the basket is ordered on Zelty; say plainly what Zelty does not offer */
  const surZelty = id => id === 't-bieres' || CARTE.some(s => s.id !== 'aussi' && s.plats.some(p => p.id === id && p.prix && !p.horsZelty));
  const routeZelty = () => {
    const ids = Object.keys(panier), absents = ids.filter(id => !surZelty(id)), noms = absents.map(id => produit(id).nom).join(', ');
    return `${lienZelty('Commander en ligne', 'btn lime')}<p class="petit">La commande en ligne s’ouvre dans un nouvel onglet : choisissez-y les mêmes plats, puis payez. Gardez cette page comme liste.</p>${absents.length ? `<p class="petit absents">Pas disponible en commande en ligne d’après la carte du 29 novembre : <b>${noms}</b></p>` : ''}`;
  };
  const heures = (b = boutique, date = '') => ((date && POINT(b).parJour?.[new Date(date + 'T12:00:00Z').getUTCDay()]) || POINT(b).heures || [['11:30', '15:00']]).flatMap(([a, b]) => { const m = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), l = []; for (let x = m(a); x <= m(b); x += 15) l.push(String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0')); return l; });
  /* some days have their own hours: the list of times follows the date */
  document.addEventListener('change', e => { const i = e.target, f = i.name === 'date' && i.type === 'date' && i.closest('#caisse,#eq'); if (!f || f.heure?.tagName !== 'SELECT') return; const b = f.id === 'eq' ? EQUIPE.boutique : boutique; if (!POINT(b).parJour) return; const v = f.heure.value, l = heures(b, i.value); f.heure.innerHTML = '<option value="">Choisir</option>' + l.map(h => `<option${h === v ? ' selected' : ''}>${h}</option>`).join(''); });
  /* pickup paid here, or delivery ordered on Zelty */
  /* private preview of the order form while sales are closed: shows everything, sends nothing */
  const apercuCmd = document.body.dataset.page === 'panier' && params.get('apercu') === 'commande';
  let apercuFerme = false;
  const LIVREURS = { cyclo: { tel: '06 27 82 72 60', email: 'contact@cyclosophia.fr' } };
  /* owner, 14 Dec 2026: the customer orders once, here, and chooses who delivers; Uber Eats and Deliveroo pages are no longer delivery options */
  const COURSIERS = { uber: ['Uber Direct', 'Coursier jusqu’à votre adresse'], deliveroo: ['Deliveroo Express', 'Coursier jusqu’à votre adresse'], cyclo: ['CycloSophia', 'À vélo-cargo, Sophia Antipolis'] }, coursiers = () => ((CONFIG.coursiers || {})[boutique] || []).filter(k => COURSIERS[k]);
  const carteOuverte = () => CONFIG.methodes.some(m => m !== 'boutique');
  const retraitTitre = () => `<h2 class="liv">Retrait en boutique</h2><p class="retrait-plan"><a class="btn-plan" data-plan href="${plan()}" target="_blank" rel="noopener">📍 Où nous trouver (Google Maps)</a></p>`;
  const choixReception = () => formulaire();
  /* sales closed: same block, the order goes through Zelty until our card payment opens */
  const choixFerme = () => `${retraitTitre()}<button class="btn lime" id="payer-carte" disabled>Payer par carte</button><p class="petit">Le paiement par carte sur ce site ouvre bientôt. En attendant, commandez en ligne.</p>${routeZelty()}<button class="btn contour" id="copier">Copier ma liste</button>`;
  /* how to receive at the shop: takeaway and eat-in are switched separately in the admin */
  const SERVICES = () => [...(POINT(boutique).retrait === false ? [] : ['emporter']), ...(POINT(boutique).surPlace ? ['place'] : [])];
  const formulaire = () => !SERVICES().length && !coursiers().length ? '<p class="petit">Cette boutique ne prend pas de commandes en ligne pour le moment.</p>' : Object.keys(panier).some(id => !enVente(id)) ? '<p class="petit">Un article du panier n’est pas encore en vente. Retirez-le pour commander.</p>' : `<form id="caisse"><div class="pc-carte"><h2 class="liv" id="livraison">Mode de réception</h2>
    ${SERVICES().length ? `<label class="choix"><input type="radio" name="recep" value="retrait"${coursiers().includes(saisie.recep) ? '' : ' checked'}> <span><b>${SERVICES().includes('emporter') ? 'Retrait en boutique' : 'Sur place'}</b><small>${esc(shop().adresse)}</small></span></label>` : ''}${coursiers().map((k, i) => `<label class="choix"><input type="radio" name="recep" value="${k}"${saisie.recep === k || (!i && !SERVICES().length) ? ' checked' : ''}> <span><b>Livraison par <span class="notranslate" translate="no">${COURSIERS[k][0]}</span></b><br><small>${COURSIERS[k][1]}</small></span></label>`).join('')}
    ${SERVICES().length > 1 ? `<p class="c-ret">${SERVICES().map(k => `<label class="choix"><input type="radio" name="service" value="${k}"${(saisie.service || lire('service', '') || 'emporter') === k ? ' checked' : ''}> <span>${k === 'place' ? 'Manger sur place' : 'À emporter'}</span></label>`).join('')}</p>` : SERVICES().length ? `<input type="hidden" name="service" value="${SERVICES()[0]}">` : ''}
    <p class="pc-plan c-ret"><a data-plan href="${plan()}" target="_blank" rel="noopener">Voir sur le plan</a> · ${esc(shop().horaires)}</p>
    <div class="c-cou"><label>Adresse de livraison<input name="livadr" maxlength="200" autocomplete="street-address" placeholder="Numéro, rue, ville" value="${esc(saisie.livadr || '')}"></label><label>Bâtiment, étage, accueil (facultatif)<input name="acces" maxlength="300" value="${esc(saisie.acces || '')}"></label><p class="petit">Vous commandez ici, une seule fois. La boutique vous appelle pour confirmer le prix de la livraison et le paiement.</p></div>
    </div><div class="pc-carte"><h2>Créneau</h2>
    <label><span class="c-ret">Jour de retrait</span><span class="c-cou">Jour de livraison</span><input name="date" type="date" required min="${jour(1)}" max="${jour(21)}" value="${esc(saisie.date || '')}"></label>
    <label><span class="c-ret">Heure de retrait</span><span class="c-cou">Heure de départ de la boutique</span><select name="heure" required><option value="">Choisir</option>${heures(boutique, saisie.date).map(h => `<option${saisie.heure === h ? ' selected' : ''}>${h}</option>`).join('')}</select></label>
    </div><div class="pc-carte"><h2>Vos coordonnées</h2>
    <label>Nom<input name="nom" required maxlength="80" autocomplete="name" value="${esc(saisie.nom || '')}"></label>
    <label>E-mail<input name="email" type="email" required maxlength="120" autocomplete="email" value="${esc(saisie.email || '')}"></label>
    <label>Téléphone<input name="tel" type="tel" required maxlength="25" autocomplete="tel" value="${esc(saisie.tel || '')}"></label>
    <label>Entreprise (facultatif)<input name="societe" maxlength="100" autocomplete="organization" value="${esc(saisie.societe || '')}"></label>
    <label class="c-ret">Adresse (facultatif)<input name="adresse" maxlength="200" autocomplete="street-address" value="${esc(saisie.adresse || '')}"></label>
    <label>Message (facultatif)<textarea name="note" maxlength="300" rows="2">${esc(saisie.note || '')}</textarea></label>
    </div><div class="pc-carte pc-paie"><h2>Paiement</h2><p class="petit c-cou">Paiement à convenir par téléphone avec la boutique, avec le prix de la livraison.</p><div class="c-ret"><p class="cartes-l" title="Moyens de paiement acceptés">${cartes(['cb', 'visa', 'mc', 'amex'])}${CONFIG.methodes.includes('boutique') ? LOGO_TR : ''}</p>${CONFIG.methodes.some(m => m !== 'boutique') ? '' : '<label class="choix choix-off"><input type="radio" name="methode" value="" disabled> <span>Paiement en ligne par carte (CB, Visa, Mastercard) : bientôt</span></label>'}${[...moyens().filter(m => m !== 'ticket'), 'off-tre', ...(CONFIG.methodes.includes('boutique') && !CONFIG.acompte && !CONFIG.surPlace ? ['off-ticket'] : []), ...moyens().filter(m => m === 'ticket')].map(m => m === 'off-ticket' ? `<label class="choix choix-off"><input type="radio" name="methode" value="" disabled> <span>Ticket Restaurant papier, au retrait en boutique : bientôt<small class="acpt">Bientôt disponible : il ouvre avec le paiement par carte, qui sert à l’acompte de 50 %, remboursé en boutique.</small>${CONFIG.reglages ? '<a class="cfg-paie" href="admin.html#o=paiements-stripe" target="_blank" rel="noopener">⚙ Configurer</a>' : ''}</span></label>` : m === 'off-tre' ? /* all options shown (owner, 19 Dec 2026): electronic meal-voucher cards not connected yet */ `<label class="choix choix-off"><input type="radio" name="methode" value="" disabled> <span>Carte Ticket Restaurant électronique (Swile, Pluxee, Up Déjeuner, Edenred) : bientôt disponible en ligne${CONFIG.reglages ? '<a class="cfg-paie" href="admin.html#o=paiements-titres-resto" target="_blank" rel="noopener">⚙ Configurer</a>' : ''}</span></label>` : `<label class="choix"><input type="radio" name="methode" value="${m}" ${(moyens().includes(saisie.methode) ? saisie.methode : moyens()[0]) === m ? 'checked' : ''}> <span>${LIBELLES[m]}${m === 'ticket' && CONFIG.acompte ? `<small class="acpt">${ACOMPTE_TXT}</small>` : ''}${CONFIG.reglages ? `<a class="cfg-paie" href="admin.html#o=paiements-${['ticket', 'mixte'].includes(m) ? 'boutique' : m}" target="_blank" rel="noopener">⚙ Configurer</a>` : ''}</span></label>${m === 'mixte' ? mxForm() : ''}`).join('')}</div>
    <label class="choix"><input type="checkbox" name="cgv" required> <span>J’accepte les <a href="cgv.html" target="_blank">conditions de vente</a></span></label>
    <label class="choix cas-alcool"><input type="checkbox" name="majeur"${document.body.dataset.alcool === 'oui' ? ' required' : ''}> <span><span>J’ai 18 ans ou plus. La vente d’alcool est interdite aux mineurs : une pièce d’identité peut être demandée.</span> <span>L’abus d’alcool est dangereux pour la santé, à consommer avec modération.</span></span></label>
    </div><div class="pc-payer"><div id="pc-bonus" class="notranslate" translate="no" data-brut hidden></div><p class="total"><span>Total</span><b id="pc-total">${euro(total())}</b></p><p class="erreur" id="erreur" role="alert"></p><p class="petit c-cou">Le total ne comprend pas encore la livraison.</p><button class="btn lime" id="payer">${carteOuverte() ? 'Payer et commander' : 'Commander avec obligation de paiement'}</button><p class="petit c-ret">Paiement sécurisé sur la page du prestataire : aucun numéro de carte ne passe par notre site.</p></div></form>`;
  /* member bonus (owner, 19 Dec 2026): shown here, worked out again by the server */
  const net = () => { const c = Math.round(total() * 100), r = window.MBCompte?.remise(c) || null; return { r, c, cents: c - (r?.cents || 0) }; };
  const majBonus = () => { const z = $('#pc-bonus'); if (!z) return; const { r, c, cents } = net(); z.hidden = !r; z.innerHTML = r ? `<p class="pc-ligne"><span>${LANGUE === 'en' ? 'Subtotal' : 'Sous-total'}</span><span>${euro(c / 100)}</span></p><p class="pc-ligne pc-bonus"><span>${r.texte}</span><span>−${euro(r.cents / 100)}</span></p>` : ''; $('#pc-total').textContent = euro(cents / 100); };
  document.addEventListener('mb-compte', majBonus);
  function brancherFormulaire() {
    const f = $('#caisse'); if (!f) return; window.MBCompte?.brancher(f, f.elements.nom.closest('label'), LANGUE === 'en');
    const livre = () => { const r = f.elements.recep, v = r.value ?? ''; return v === 'retrait' ? '' : v; };
    const voirRecep = () => { const k = livre(); f.querySelectorAll('.c-ret').forEach(e => { e.hidden = !!k; }); f.querySelectorAll('.c-cou').forEach(e => { e.hidden = !k; }); f.elements.livadr.required = !!k; $('#payer').textContent = !k && carteOuverte() && !['boutique', 'mixte', ...(CONFIG.acompte ? [] : ['ticket'])].includes(f.elements.methode?.value) ? 'Payer et commander' : 'Commander avec obligation de paiement'; mxMaj(f); };
    f.oninput = () => { saisie = Object.fromEntries(new FormData(f)); mxMaj(f); }; f.addEventListener('change', e => { if (e.target.name === 'methode') voirRecep(); if (e.target.name === 'recep') { voirRecep(); ecrire('v2-mode', livre() ? 'livraison' : 'retrait'); if (livre()) ecrire('v2-coursier', livre()); } }); voirRecep();
    f.onsubmit = async ev => {
      ev.preventDefault(); if (apercuFerme) { $('#erreur').textContent = 'Aperçu : la vente est fermée, rien n’a été envoyé.'; return; }
    if (!livre() && !moyens().length) { $('#erreur').textContent = 'Le paiement en ligne ouvre bientôt. En attendant, commandez par WhatsApp ou par téléphone à la boutique.'; return; }
      const d = Object.fromEntries(new FormData(f)), b = $('#payer'), mx = !livre() && d.methode === 'mixte' ? mxCents(d.mxTicket) : 0; if (!livre() && d.methode === 'mixte' && !(mx > 0 && mx < net().cents)) { $('#erreur').textContent = mxT(`Indiquez le montant en Ticket Restaurant, inférieur au total de ${euro(net().cents / 100)}.`, `Enter the Ticket Restaurant amount, less than the total of ${euro(net().cents / 100)}.`); f.elements.mxTicket.focus(); return; } b.disabled = true; $('#erreur').textContent = '';
      try {
        const r = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: JSON.stringify({ ...d, ...(mx ? { mixte: { ticket: mx, reste: d.mxReste } } : {}), ...(livre() ? { coursier: livre(), methode: 'coursier', adresse: d.livadr } : {}), cgv: true, majeur: !!d.majeur, items: panier, menus: lire('menus', {}) || {}, boutique, langue: LANGUE, source: SOURCE, total: net().cents }) });
        const x = await r.json().catch(() => ({})); if (r.status === 409) window.MBCompte?.actualiser(); if (!r.ok) throw new Error(x.erreur || 'Erreur du serveur. Réessayez.');
        location.href = x.url;
      } catch (x) { $('#erreur').textContent = x.message === 'Failed to fetch' ? 'Connexion impossible. Réessayez.' : x.message; b.disabled = false; }
    };
  }

  /* green frame: Market notice + its aisles (desktop menu only) */
  function cadrer() {
    if (V2()) return; /* V2 has its own header */
    const l = $$('#menu>ul>li.market').filter(x => getComputedStyle(x).display !== 'none'), a0 = $('.avis-market'), a = a0 && getComputedStyle(a0).display !== 'none' ? a0 : null, e = $('#entete'), v = $('.ouverture');
    let c = $('#cadre-market'); if (!c) { c = document.createElement('div'); c.id = 'cadre-market'; c.setAttribute('aria-hidden', 'true'); e.append(c); e.style.position = 'relative'; }
    if ($('.sophia-btn')) $('.sophia-btn').style.left = ''; const bureau = $('#burger').offsetParent === null; c.hidden = !bureau;
    { const mn = $('#menu'), ul = $('#menu>ul');
      document.body.classList.toggle('nav-bureau', bureau); document.documentElement.style.setProperty('--menu-h', bureau ? mn.offsetHeight + 'px' : '0px');
      if (bureau) { Object.assign(e.style, { position: 'sticky', zIndex: '60', top: -(e.offsetHeight - mn.offsetHeight) + 'px' }); document.documentElement.style.scrollPaddingTop = mn.offsetHeight + 12 + 'px'; }
      else { Object.assign(e.style, { position: 'relative', zIndex: '', top: '' }); document.documentElement.style.scrollPaddingTop = ''; }
      mn.classList.remove('defile'); mn.classList.toggle('defile', bureau && ul.scrollWidth > ul.clientWidth + 2);
      if (!mn.classList.contains('defile')) $$('#menu>ul>li.has-sub>ul').forEach(u => { u.style.left = u.style.top = ''; });
      if (!mn.dataset.defile) { mn.dataset.defile = '1'; const placer = ev => { const li = ev.target.closest && ev.target.closest('#menu.defile>ul>li.has-sub'); if (!li) return; const u = li.querySelector('ul'), r = li.getBoundingClientRect(); u.style.left = Math.max(0, Math.min(r.left, innerWidth - u.offsetWidth - 8)) + 'px'; u.style.top = r.bottom + 'px'; };
        mn.addEventListener('mouseover', placer); mn.addEventListener('focusin', placer); ul.addEventListener('wheel', ev => { if (!mn.classList.contains('defile') || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return; ev.preventDefault(); ul.scrollLeft += ev.deltaY; }, { passive: false }); ul.addEventListener('scroll', () => cadrer(), { passive: true }); } }
    /* orange band behind the Market aisles (owner's request, 2 Dec 2026) */
    let fo = $('#fond-market'); if (!fo) { fo = document.createElement('div'); fo.id = 'fond-market'; fo.setAttribute('aria-hidden', 'true'); $('#menu').prepend(fo); } fo.hidden = !bureau || !l.length; const rl = $('.rec-liste'); rl.style.left = ''; if (a0) a0.style.left = a0.style.width = '';
    if (!bureau) return;
    const o = e.getBoundingClientRect(), m = $('#menu').getBoundingClientRect(), vis = $$('#menu>ul>li').filter(x => x.offsetParent !== null), g = l.length ? l[0].getBoundingClientRect() : { left: vis.length ? vis.at(-1).getBoundingClientRect().right + 24 : m.left } /* kiosk and counter hide every menu item (20 Dec 2026) */, d = l.length ? l.at(-1).getBoundingClientRect() : { right: $('#menu>ul').getBoundingClientRect().right };
    /* the row may scroll sideways: frame, band and buttons stay inside its visible part */
    const ur = $('#menu>ul').getBoundingClientRect(), gL = Math.max(g.left, ur.left + 6), dR = Math.min(d.right, ur.right - 6);
    if (a) { a.style.left = gL - v.getBoundingClientRect().left - 5 + 'px'; a.style.width = dR - gL + 10 + 'px'; }
    const so = $('.sophia-btn'), vx = v.getBoundingClientRect().left; let min = 0;
    if (a && so) { const r = document.createRange(); r.selectNodeContents(a); so.style.left = r.getBoundingClientRect().right - vx + 16 + 'px'; min = so.getBoundingClientRect().right + 12 + rl.offsetWidth / 2 - vx; } else if (so) { so.style.left = gL - vx + 6 + 'px'; min = so.getBoundingClientRect().right + 12 + rl.offsetWidth / 2 - vx; }
    rl.style.left = Math.min(Math.max((gL + dR) / 2 - vx, min), dR - vx - rl.offsetWidth / 2) + 'px';
    const haut = (a || rl).getBoundingClientRect().top - 1;
    Object.assign(fo.style, { left: gL - m.left - 6 + 'px', width: dR - gL + 12 + 'px' });
    Object.assign(c.style, { left: gL - o.left - 6 + 'px', top: haut - o.top + 'px', width: dR - gL + 12 + 'px', height: m.bottom - haut - 1 + 'px' });
  }

  /* ── pages ── */
  /* top band colour, private preview (owner, 2 Dec 2026): ?bande=vert | creme, ?bande=off; this browser tab only, the live default stays lime */
  { try { const q = new URLSearchParams(location.search).get('bande'); if (q === 'off') sessionStorage.removeItem('mb-bande'); else if (['vert', 'creme', 'lime', 'ciel'].includes(q)) sessionStorage.setItem('mb-bande', q); const b = sessionStorage.getItem('mb-bande'); if (b) document.documentElement.dataset.bande = b; } catch { /* private mode */ } }
  const pages = {
    accueil() {
      $('.hero').insertAdjacentHTML('beforebegin', carrousel()); lancerPiste('#piste', '#prec', '#suiv', true);
      $('#ramen').innerHTML = PRODUITS.filter(p => p.sous === 'ramen').map(p => `<li>${carte(p)}</li>`).join(''); lancerPiste('#ramen', '#r-prec', '#r-suiv');
      $('#rayons').innerHTML = RAYONS.map(r => `<a class="rayon" href="epicerie.html?rayon=${r.id}">${dessin(...r.art)}<span>${r.nom}</span></a>`).join('');
      $('#selection').innerHTML = ['nuoc-mam', 'nouilles-pho', 'robusta', 'mangue', 'riz-st25', 'pak-choi', 'the-lotus', 'dragon'].map(produit).filter(Boolean).map(carte).join('');
      $('#apercu-carte').innerHTML = ['boons', 'banhmi', 'coms', 'entrees'].filter(id => CARTE.find(x => x.id === id)?.plats.some(p => p.prix)).map(id => { const s = CARTE.find(x => x.id === id), min = Math.min(...s.plats.filter(p => p.prix).map(p => p.prix)); return `<a class="plat-tuile" href="index.html#${id}"><span class="rond"><img src="${photoPlat(s.plats[id === 'entrees' ? 1 : 0])}" alt=""></span><b>${s.nom}</b><span>dès ${euro(min)}</span></a>`; }).join('');
      const liste = ['vermicelles', 'nuoc-mam', 'citronnelle', 'germes', 'coriandre'].filter(produit), prix = liste.reduce((t, id) => t + produit(id).prix, 0);
      $('#recette-liste').innerHTML = liste.map(id => { const p = produit(id); return `<li><a href="produit.html?id=${id}">${visuel(p)}<span>${p.nom}</span></a><b>${euro(p.prix)}</b></li>`; }).join('');
      $('#recette-cta').innerHTML = `<button class="btn vert" data-ajout="${liste.join(',')}">Ajouter les ${liste.length} ingrédients, ${euro(prix)}</button>`;
      $('#coffrets').innerHTML = PRODUITS.filter(p => p.rayon === 'coffrets').map(carte).join('');
    },

    market() {
      const R2 = RAYONS.filter(r => PRODUITS.some(p => p.rayon === r.id));
      $('#m-cats').innerHTML = '<a class="m-rec" href="recettes.html">Idées de Recettes</a><b class="m-t">Rayons</b>' + R2.map(r => `<a class="m-r" href="#r-${r.id}">${r.nom}</a>${Object.entries(r.sous).filter(([k]) => PRODUITS.some(p => p.rayon === r.id && p.sous === k)).map(([k, v]) => `<a class="m-s" href="#s-${r.id}-${k}">${v}</a>`).join('')}`).join('');
      $('#m-liste').innerHTML = R2.map(r => { const l = PRODUITS.filter(p => p.rayon === r.id); return `<section class="m-rayon" id="r-${r.id}"><h2>${r.nom} <small>${l.length} produits</small></h2>${Object.entries(r.sous).map(([k, v]) => { const x = l.filter(p => p.sous === k); return x.length ? `<h3 id="s-${r.id}-${k}">${v}</h3><div class="grille">${x.map(carte).join('')}</div>` : ''; }).join('')}</section>`; }).join('') + (R2.length ? '' : `<p>${LANGUE === 'en' ? 'Our products are coming soon.' : 'Nos produits arrivent bientôt.'}</p>`) /* all hidden in the admin */ + `<div class="bande">${noteDemo()}</div>`;
      const c = $('#m-cats'), liens = $$('#m-cats a.m-r'), tel = () => matchMedia('(max-width:860px)').matches;
      c.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return; e.preventDefault();
        const off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-h')) || 0) + (tel() ? c.offsetHeight : 0) + 14;
        scrollTo({ top: t.getBoundingClientRect().top + scrollY - off, behavior: 'smooth' }); history.replaceState(null, '', '#' + t.id); });
      const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; liens.forEach(a => a.classList.toggle('actif', a.getAttribute('href') === '#' + e.target.id)); const a = c.querySelector(`a[href="#${e.target.id}"]`); if (!a) return;
        if (tel()) c.scrollTo({ left: a.offsetLeft - c.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); else if (a.offsetTop < c.scrollTop || a.offsetTop > c.scrollTop + c.clientHeight - 60) c.scrollTo({ top: a.offsetTop - 50, behavior: 'smooth' }); }), { rootMargin: '-35% 0px -60% 0px' });
      $$('.m-rayon').forEach(x => io.observe(x));
      if (location.hash && document.getElementById(location.hash.slice(1))) setTimeout(() => { const t = document.getElementById(location.hash.slice(1)); scrollTo(0, t.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-h')) || 0) - (tel() ? c.offsetHeight : 0) - 14); }, 50);
    },

    epicerie() {
      const q = (params.get('q') || '').trim().slice(0, 80), r = rayon(params.get('rayon'));
      let sous = r && Object.hasOwn(r.sous, params.get('sous') || '') ? params.get('sous') : '';
      let tri = 'choix', vege = false, max = 30;
      const titre = q ? `Résultats pour « ${esc(q)} »` : r ? r.nom : 'Toute l’épicerie';
      document.title = (q ? 'Recherche' : r ? r.nom : 'Épicerie') + ' | ' + MARQUE;
      $('#contenu').innerHTML = `<p class="fil"><a href="index.html">Accueil</a> / ${r ? `<a href="epicerie.html">Épicerie</a> / ${r.nom}` : 'Épicerie'}</p>
        <div class="rayon-page"><aside><h2>Rayons</h2><ul>${RAYONS.map(x => `<li><a href="epicerie.html?rayon=${x.id}"${r === x ? ' aria-current="page"' : ''}>${x.nom}</a></li>`).join('')}</ul>
          ${r ? `<fieldset><legend>${r.nom}</legend><label><input type="radio" name="sous" value=""${sous ? '' : ' checked'}> Tout voir</label>${Object.entries(r.sous).map(([k, v]) => `<label><input type="radio" name="sous" value="${k}"${sous === k ? ' checked' : ''}> ${v}</label>`).join('')}</fieldset>` : ''}
          <details class="filtres"${petit ? '' : ' open'}><summary>Filtrer</summary><fieldset><legend>Filtrer</legend><label><input type="checkbox" id="vege"> Végétal uniquement</label><label class="max">Prix maximum <output id="max-val">${euro(max)}</output><input type="range" id="max" min="2" max="30" value="30"></label></fieldset></details></aside>
        <div><div class="rayon-tete"><div><h1>${titre}</h1><p id="nombre" aria-live="polite"></p></div><label class="tri">Trier par <select id="tri"><option value="choix">notre choix</option><option value="prix">prix croissant</option><option value="prix-">prix décroissant</option><option value="nom">nom</option></select></label></div>
          ${r && r.id === 'bio' ? '<p class="note">Exemples de produits : la certification bio de chaque référence sera confirmée par le fournisseur avant l’ouverture.</p>' : ''}<div class="grille" id="grille"></div><div id="liees"></div>${noteDemo()}</div></div>`;
      const aff = () => {
        const res = q ? chercher(q) : null, ok = p => (!r || p.rayon === r.id) && (!sous || p.sous === sous) && (!vege || p.vegetal) && (p.prix || 0) <= max;
        let l = res ? res.forts.filter(ok) : PRODUITS.filter(p => (!r || p.rayon === r.id) && (!sous || p.sous === sous) && (!vege || p.vegetal) && p.prix <= max);

        if (tri === 'prix') l.sort((a, b) => (a.prix || 999) - (b.prix || 999));
        if (tri === 'prix-') l.sort((a, b) => (b.prix || 0) - (a.prix || 0));
        if (tri === 'nom') l.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
        $('#nombre').textContent = q ? `${l.length} résultat${l.length > 1 ? 's' : ''}` : `${l.length} produit${l.length > 1 ? 's' : ''}`;
        const f2 = res && tri === 'choix' ? res.faibles.filter(ok).slice(0, 8) : [];
        $('#liees').innerHTML = f2.length && l.length ? `<h2>Pour aller avec</h2><div class="grille">${f2.map(carte).join('')}</div>` : r && r.id === 'bio' && !q ? `<h2>Déjà bio chez MamaBoon Traiteur</h2><div class="grille">${PLATS_VENTE().filter(p => /(^|\. )(Bio|Organic), /.test(p.desc)).map(carte).join('')}</div>` : '';
        $('#grille').innerHTML = l.map(carte).join('') || `<p class="vide">Aucun produit ne correspond. Essayez un mot plus court, élargissez le prix ou <a href="epicerie.html">voyez toute l’épicerie</a>.</p>`;
      };
      $$('[name=sous]').forEach(i => { i.onchange = () => { sous = i.value; const u = new URL(location); sous ? u.searchParams.set('sous', sous) : u.searchParams.delete('sous'); history.replaceState(null, '', u); aff(); }; });
      $('#vege').onchange = e => { vege = e.target.checked; aff(); };
      $('#max').oninput = e => { max = Number(e.target.value); $('#max-val').textContent = euro(max); aff(); };
      $('#tri').onchange = e => { tri = e.target.value; aff(); };
      aff();
    },

    produit() {
      const p = produit(params.get('id'));
      if (p && p.plat) { location.replace(lienProduit(p)); return; }
      if (!p) { $('#contenu').innerHTML = `<div class="vide-page"><h1>Ce produit n’existe plus</h1><p><a class="btn vert" href="epicerie.html">Voir toute l’épicerie</a></p></div>`; return; }
      const r = rayon(p.rayon);
      document.title = `${p.nom} (${p.vn}) | ${MARQUE}`;
      const proches = PRODUITS.filter(x => x !== p && x.rayon === p.rayon).sort((a, b) => (b.sous === p.sous) - (a.sous === p.sous)).slice(0, 4);
      $('#contenu').innerHTML = `<p class="fil"><a href="index.html">Accueil</a> / <a href="epicerie.html?rayon=${r.id}">${r.nom}</a> / <a href="epicerie.html?rayon=${r.id}&sous=${p.sous}">${r.sous[p.sous]}</a></p>
        <div class="fiche"><div class="fiche-visuel">${visuel(p)}</div><div><h1>${p.nom}</h1><p class="vn" lang="vi">${p.vn}</p><p class="prix grand">${euro(p.prix)} <span>${p.format}</span></p><p class="desc">${p.desc}</p>
          <div class="achat"><label>Quantité <input id="qte" type="number" min="1" max="99" value="1"></label>${vendable(p.id) ? `<button class="btn vert" data-ajout="${p.id}" data-qte="#qte">Ajouter au panier</button>` : '<button class="btn vert" disabled>Bientôt</button>'}</div>${(p.photo || '').startsWith('assets/produits/') || (!p.photo && CONTENU_COFFRET[p.id]) ? '<p class="note"><a href="credits-photos.html">Photo d’illustration</a></p>' : ''}
          <dl><dt>Retrait</dt><dd>Boutique <span data-nom-boutique>${shop().nom}</span></dd><dt>Ingrédients et allergènes</dt><dd>Voir l’étiquette du produit ou demander en boutique</dd></dl>${noteDemo()}</div></div>
        <section class="bande"><h2>Dans le même rayon</h2><div class="grille">${proches.map(carte).join('')}</div></section>`;
    },

    recettes() {
      const SECS = [['entrees', 'Entrées'], ['plats', 'Plats'], ['desserts', 'Desserts']], LIEUX = { b: ['Boucherie', 'boucherie'], v: ['Volaille', 'boucherie volaille'], p: ['Poissonnerie', 'poissonnerie'], c: ['Fruits de mer', 'poissonnerie'], m: ['Marché ou supermarché', 'marché alimentaire'] };
      const L = RECETTES.map(r => ({ ...r, nom: LANGUE === 'en' ? r.nomEn : r.nom, desc: LANGUE === 'en' ? r.descEn : r.desc, photo: `assets/recettes/${r.id}.webp` }));
      const sans = new Set(), choisies = new Set(), seul = L.find(r => r.id === params.get('r'));
      let n = Math.min(20, Math.max(1, parseInt(lire('recettes-pers', 4), 10) || 4));
      const nb = x => x.toLocaleString(LANGUE === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 2 });
      /* "1 kg" = 1000 g, "3 tiges" = 3 tiges; a format that cannot be read counts as one pack */
      const taille = p => { const m = /^([\d.,]+)\s*(.+)$/.exec(p.format || ''); if (!m) return null; const v = parseFloat(m[1].replace(',', '.')); return !(v > 0) ? null : m[2] === 'kg' ? { v: v * 1000, u: 'g' } : m[2] === 'l' ? { v: v * 1000, u: 'ml' } : { v, u: m[2] }; };
      const qte = (q, u) => { if (u === 'g' || u === 'ml') return q >= 1000 ? nb(q / 1000) + (u === 'g' ? ' kg' : ' l') : nb(Math.ceil(q - 1e-9)) + ' ' + u; const b = u.replace(/(?<=ch)es$|s$/, ''); return nb(q) + ' ' + (q >= 2 ? b + (/ch$/.test(b) ? 'es' : 's') : b); };
      /* what to buy for a set of recipes: needs are added first, then rounded up to whole packs */
      const courses = l => {
        const b = new Map(); l.forEach(r => r.m.forEach(([id, q]) => { if (!sans.has(r.id + ' ' + id)) b.set(id, (b.get(id) || 0) + q * n); }));
        return [...b].map(([id, q]) => { const p = produit(id), t = p && taille(p); return p && vendable(id) && { p, paquets: t ? Math.max(1, Math.ceil(q / t.v - 1e-9)) : 1 }; }).filter(Boolean);
      };
      const ids = c => c.flatMap(x => Array(x.paquets).fill(x.p.id)).join(','), prixDe = c => c.reduce((s, x) => s + Math.round(x.p.prix * 100) * x.paquets, 0) / 100;
      /* what is bought elsewhere, added up for a set of recipes: { b: [[name, text]], p: …, m: … } */
      const dehors = l => { const t = {}; l.forEach(r => r.a.forEach(([x, q, lieu, u = 'g']) => { const k = (t[lieu] ||= new Map()); k.set(x, [(k.get(x) || [0])[0] + q * n, u]); })); return Object.keys(LIEUX).filter(k => t[k]).map(k => [k, [...t[k]].map(([x, [q, u]]) => [x, !q ? '' : u === 'u' ? nb(Math.ceil(q)) : qte(q, 'g')])]); };
      const carteLieu = k => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(LIEUX[k][1] + ' ' + shop().adresse);
      const partenaires = k => (PARTENAIRES_BIO[k] || []).filter(([, u]) => /^https:\/\//.test(u)).map(([x, u]) => `<p class="r-bio"><span>Partenaire bio MamaBoon</span> : <a data-brut href="${esc(u)}" target="_blank" rel="noopener">${esc(x)}</a></p>`).join('');
      const trad = x => LANGUE === 'en' ? EN.tr(x) : x;
      const copier = async l => { const txt = l.map(r => r.nom).join(', ') + ` (${n})\n` + dehors(l).map(([k, v]) => trad(LIEUX[k][0]) + '\n' + v.map(([x, q]) => '- ' + trad(x) + (q ? ', ' + q : '')).join('\n')).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Liste copiée'); } catch { toast('La copie est bloquée par le navigateur. Sélectionnez la liste à la main.'); } };
      const duree = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`, lien = r => `recettes.html?r=${r.id}`;
      /* list: a simple card; recipe page: the full recipe, then the basket already filled */
      const fiche = r => `<article class="recette-carte" data-r="${r.id}"><a class="r-photo" href="${lien(r)}" tabindex="-1" aria-hidden="true"><img src="${r.photo}" alt="" loading="lazy"></a><div><h3><a href="${lien(r)}">${r.nom}</a></h3><p class="vn" lang="vi">${r.vn}</p></div><p class="r-desc">${r.desc}</p><p class="r-duree"><span>Temps total</span> <b data-brut>${duree(ETAPES[r.id].t)}</b></p><p class="r-prix"></p><a class="btn vert" href="${lien(r)}">Voir la recette</a><label class="r-choix"><input type="checkbox" ${choisies.has(r.id) ? 'checked' : ''}> <span>Combiner avec d’autres plats</span></label></article>`;
      const corps = r => {
        const ing = [...r.m.map(([id, q]) => { const p = produit(id), t = p && taille(p); return p ? [p.nom, t ? qte(q * n, t.u) : ''] : null; }).filter(Boolean), ...dehors([r]).flatMap(([, l]) => l)];
        return `<section class="rec-texte"><div><h2>Ingrédients</h2><ul class="rec-ing">${ing.map(([x, q]) => `<li><span>${x}</span>${q ? ` <b data-brut>${q}</b>` : ''}</li>`).join('')}</ul></div><div><h2>Préparation</h2><ol class="rec-etapes">${ETAPES[r.id][LANGUE === 'en' ? 'en' : 'fr'].map(x => `<li data-brut>${x}</li>`).join('')}</ol><div class="rec-liens">${[['Recette détaillée', '<path d="M6 3h9l4 4v14H6Z M9 11h7 M9 15h7"/>'], ['Voir la vidéo sur YouTube', '<path fill="#FF0000" stroke="none" d="M23 7.200a3 3 0 0 0-2.100-2.100C19 4.600 12 4.600 12 4.600s-7 0-8.900.500A3 3 0 0 0 1 7.200 31 31 0 0 0 .500 12a31 31 0 0 0 .500 4.800 3 3 0 0 0 2.100 2.100c1.900.500 8.900.500 8.900.500s7 0 8.900-.500a3 3 0 0 0 2.100-2.100 31 31 0 0 0 .500-4.800 31 31 0 0 0-.500-4.800Z"/><path fill="#fff" stroke="none" d="M9.700 15.100 15.500 12 9.700 8.900Z"/>']].map(([x, ic], i) => { const [u, ti, au] = LIENS_RECETTES[r.id][i]; return `<a href="${esc(u)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"${i ? ' class="yt"' : ''}>${ic}</svg><span><b>${x}</b><small data-brut lang="en">${esc(ti)}, ${esc(au)}</small></span></a>`; }).join('')}</div></div></section>
        <section class="rec-panier"><div class="rec-bloc"><h2>Votre panier est prêt</h2><p>Les produits MamaBoon sont déjà cochés. Décochez ce que vous avez à la maison.</p><ul class="r-liste">${r.m.map(([id, q]) => { const p = produit(id), t = p && taille(p), k = t ? Math.max(1, Math.ceil(q * n / t.v - 1e-9)) : 1; return !p ? '' : `<li><label><input type="checkbox" data-p="${id}" ${vendable(id) ? (sans.has(r.id + ' ' + id) ? '' : 'checked') : 'disabled'}> <span class="s-img">${visuel(p)}</span> <span><span>${p.nom}</span> <small>${p.format}</small></span></label><b data-brut>${vendable(id) ? `${k} × ${euro(p.prix)}` : ''}</b>${vendable(id) ? '' : '<small>Bientôt</small>'}</li>`; }).join('')}</ul><p class="r-prix"></p><button type="button" class="btn vert r-ajout">Ajouter au panier</button></div>
        <div class="rec-bloc"><h2>Au marché près de chez vous</h2><p>Les produits frais à prendre ailleurs.</p><div class="r-dehors"><div>${dehors([r]).map(([k, l]) => `<p class="r-lieu"><a href="${carteLieu(k)}" target="_blank" rel="noopener">${LIEUX[k][0]}</a></p><ul class="r-ailleurs">${l.map(([x, q]) => `<li><span>${x}</span>${q ? ` <small data-brut>${q}</small>` : ''}</li>`).join('')}</ul>${partenaires(k)}`).join('')}${dehors([r]).some(([k]) => k !== 'm') ? `<p class="r-bio"><a href="${ENGAGEMENTS}" target="_blank" rel="noopener">Partenaires MamaBoon : nos engagements</a></p>` : ''}</div><iframe class="r-carte" title="${`Plan : marchés près de MamaBoon ${shop().nom}`}" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent('marché ' + shop().adresse)}&hl=${LANGUE}&z=13&output=embed" referrerpolicy="no-referrer-when-downgrade"></iframe></div><button type="button" class="plus r-copie">Copier la liste du marché</button></div></section>`;
      };
      const pers = `<div class="rec-n"><span id="rec-lab">Nombre de personnes</span><div class="qte"><button type="button" id="n-moins" aria-label="Une personne de moins">−</button><input id="rec-n" type="number" min="1" max="20" inputmode="numeric" value="${n}" aria-labelledby="rec-lab"><button type="button" id="n-plus" aria-label="Une personne de plus">+</button></div></div>`;
      const note = `<div class="bande"><p class="note">Recettes vietnamiennes souvent citées en ligne, hors carte MamaBoon. Quantités indicatives pour cuisiner à la maison, à valider par MamaBoon. Photos d’illustration. Allergènes : voir l’étiquette de chaque produit.</p>${noteDemo()}</div><aside id="rec-menu" class="enseigne" hidden><p><b id="rec-quoi"></b><span id="rec-prix"></span></p><button type="button" class="btn lime" id="rec-tout">Ajouter le tout</button><button type="button" class="btn contour" id="rec-copie">Copier la liste du marché</button><button type="button" class="btn contour" id="rec-raz">Effacer</button></aside>`;
      if (seul) document.title = seul.nom + ' | ' + MARQUE;
      $('#contenu').innerHTML = seul ? `<p class="fil"><a href="recettes.html">Idées de Recettes</a> / <span>${seul.nom}</span></p><article class="rec-page" data-r="${seul.id}"><div class="rec-haut enseigne"><img src="${seul.photo}" alt="${esc(seul.nom)}" width="640" height="440"><div><h1>${seul.nom}</h1><p class="vn" lang="vi">${seul.vn}</p><p>${seul.desc}</p><p class="r-duree"><span>Temps total</span> <b data-brut>${duree(ETAPES[seul.id].t)}</b></p>${pers}</div></div><div id="rec-corps"></div></article>${note}`
        : `<section class="enseigne trat-hero rec-tete"><h1>Idées de Recettes</h1><p>10 classiques vietnamiens à cuisiner chez vous. Choisissez le nombre de personnes : les produits MamaBoon vont dans votre panier, la viande et le poisson frais se prennent au marché près de chez vous.</p>${pers}</section>
        <nav class="sauts" aria-label="Recettes">${SECS.map(([k, v]) => `<a href="#${k}">${v}</a>`).join('')}</nav>
        ${SECS.map(([k, v]) => `<section class="bande rec-sec" id="${k}"><h2>${v}</h2><div class="rec-grille"></div></section>`).join('')}${note}`;
      const majFiche = r => { const c = courses([r]), e = $(`[data-r="${r.id}"]`); if (!e) return; const b = e.querySelector('.r-ajout'); e.querySelector('.r-prix').innerHTML = c.length ? `<b data-brut>${euro(prixDe(c))}</b> <span>${c.length > 1 ? `${c.length} ingrédients` : '1 ingrédient'}</span>` : ''; if (b) { b.disabled = !c.length; b.dataset.ajout = ids(c); } };
      const majMenu = () => { const l = L.filter(r => choisies.has(r.id)), c = courses(l); $('#rec-menu').hidden = !l.length; $('#rec-quoi').textContent = `${l.length} plat${l.length > 1 ? 's' : ''} pour ${n} personne${n > 1 ? 's' : ''}`; $('#rec-prix').textContent = euro(prixDe(c)); $('#rec-tout').dataset.ajout = ids(c); $('#rec-tout').disabled = !c.length; };
      const tout = () => { if (seul) $('#rec-corps').innerHTML = corps(seul); else SECS.forEach(([k]) => { const l = L.filter(r => r.sec === k); $(`#${k}`).hidden = !l.length; $(`#${k} .rec-grille`).innerHTML = l.map(fiche).join(''); }); L.forEach(majFiche); majMenu(); };
      const poserN = v => { const x = Math.min(20, Math.max(1, parseInt(v, 10) || 1)); if (x === n) return; n = x; ecrire('recettes-pers', n); tout(); };
      $('#n-moins').onclick = () => { poserN(n - 1); $('#rec-n').value = n; }; $('#n-plus').onclick = () => { poserN(n + 1); $('#rec-n').value = n; };
      $('#rec-n').oninput = e => { if (e.target.value) poserN(e.target.value); }; $('#rec-n').onchange = e => { poserN(e.target.value); e.target.value = n; };
      $('#contenu').addEventListener('change', e => {
        const f = e.target.closest('[data-r]'); if (!f) return; const r = L.find(x => x.id === f.dataset.r), p = e.target.dataset.p;
        if (p) { const k = r.id + ' ' + p; e.target.checked ? sans.delete(k) : sans.add(k); majFiche(r); } else e.target.checked ? choisies.add(r.id) : choisies.delete(r.id);
        majMenu();
      });
      $('#rec-copie').onclick = () => copier(L.filter(r => choisies.has(r.id)));
      $('#contenu').addEventListener('click', e => { const f = e.target.closest('.r-copie') && e.target.closest('[data-r]'); if (f) copier([L.find(x => x.id === f.dataset.r)]); });
      $('#boutique').addEventListener('change', () => tout());
      $('#rec-raz').onclick = () => { choisies.clear(); $$('.r-choix input').forEach(x => { x.checked = false; }); majMenu(); };
      tout();
      const cible = !seul && SECS.some(([k]) => '#' + k === location.hash) && $(location.hash); if (cible) cible.scrollIntoView();
    },

    trattoria() {
      if (traiteurOn) { $('.trat-hero').insertAdjacentHTML('beforebegin', traiteur()); $('#tickets').before($('#traiteur'), $('.trat-hero'), $('#sauts')); $('#composer')?.remove(); /* « Composer mon repas » removed (owner, 16 Dec 2026) */ $('.composer-b summary').insertAdjacentHTML('afterend', calcEquipe() + blocIdees()); $('#tickets').insertAdjacentHTML('afterend', blocEquipe() + yacht() + (DEJEUNER_EQUIPE ? equipe() : '')); if ($('#menus-equipe')) ($('#calc-equipe') || $('.composer-b summary')).after($('#menus-equipe')); if (DEJEUNER_EQUIPE) lancerEquipe(); lancerYacht();
        /* page order: Traiteur Gourmet (dishes + the full menu), then Menu Business, then Menu Croisière */
        if ($('#carte') && $('#tickets')) { $('#carte').after($('#tickets')); if ($('#yacht')) $('#tickets').after($('#yacht')); }
        /* Boon Business at both shops (owner, 8 Dec 2026): only the Croisière card stays Antibes-only */
        [['.t-yacht', 'antibes']].forEach(([q, v]) => $$(q).forEach(x => { x.dataset.pour = v; })); lancerMenusEquipe(); lancerCalcEquipe(); document.addEventListener('click', e => { if (e.target.closest('a[href$="#menus-equipe"],a[href$="#calc-equipe"]') && $('.composer-b')) $('.composer-b').open = true; }); }
      $('#carte').innerHTML = barreFP('fp-carte') + sectionsCarte().map(s => `<section class="carte-section" id="${s.id}"><h2>${s.nom}</h2><ul class="plats">${s.plats.map(platLigne).join('')}</ul>${s.note ? `<p class="note">${s.note}</p>` : ''}</section>`).join('');
      /* the same dish filter on La carte (owner, 7 Dec 2026): hides dishes and empty sections, orders each section by price */
      { const fpCarte = () => $$('#carte .carte-section').forEach(x => { const ul = x.querySelector('ul.plats'); if (!ul) return; const l = [...ul.querySelectorAll(':scope > li.plat')];
          l.forEach(li => li.classList.toggle('fp-cache', !fpOkPlat(li.id.replace(/^plat-/, ''))));
          fpTri(l, li => (fpPlat(li.id.replace(/^plat-/, '')) || {}).prix || 0).forEach(li => ul.append(li));
          x.classList.toggle('fp-cache', l.length > 0 && l.every(li => li.classList.contains('fp-cache'))); });
        fpCarte(); fpAbonnes.push(fpCarte); }
      $('#sauts').innerHTML = (traiteurOn ? '<a href="#traiteur">Menu Gourmet</a><a href="#tickets">Ticket Resto Menu</a><a href="#menus-equipe">Menus Équipe</a><a data-pour="antibes" href="#yacht">Menu Croisière</a>' + (DEJEUNER_EQUIPE ? '<a href="#equipe">Déjeuner d’équipe</a>' : '') : '') + sectionsCarte().map(s => `<a href="#${s.id}">${s.nom}</a>`).join('');
      $$('[data-zelty]').forEach(a => { a.href = lienCmd(shop()); });
      if (petit) {
        $('#contenu').insertAdjacentHTML('afterbegin', (() => { const vue = document.body.dataset.vue || 'traiteur', cur = v => vue === v ? ' aria-current="page"' : '';
          /* owner, 2 Dec 2026: on phones, 2 big menus only (Gourmet + Business at Sophia, Gourmet + Croisière at Antibes) */
          return `<nav class="coeur coeur2" aria-label="Nos menus"><a class="c-gourmet" href="#la-carte"${cur('traiteur')}><b>Menu Gourmet</b><span>Boons, bánh mì, phở, nems : toute la carte</span></a><a data-pour="sophia" class="c-business" href="business.html"${cur('business')}><b>Menu Business</b><span>Ticket Resto dès ${euro(Math.min(...formules().map(m => m.prix)))}, menus d’équipe</span></a><a data-pour="antibes" class="c-croisiere" href="croisiere.html"${cur('croisiere')}><b>Menu Croisière</b><span>${YACHT_BIENTOT ? 'Bientôt : livré à bord' : 'Livré à bord'}</span></a></nav>`; })());
        $('.trat-hero').id = 'la-carte'; if (traiteurOn) { $('#tickets').before($('.trat-hero'), $('#carte')); $('.composer-b').open = /^#(menus-equipe|calc-equipe)$/.test(location.hash); }
        /* owner, 14 Dec 2026: the colored category pills of V2/V3 instead of the fold buttons: every section stays open, a pill jumps to it */
        { const l = $$('#carte .carte-section'), d = l[0]; if (d && !$('#cats-v1')) d.insertAdjacentHTML('beforebegin', `<nav class="cats-v1" id="cats-v1" aria-label="Catégories">${l.map(x => `<a href="#${x.id}">${x.querySelector('h2').textContent.trim()}</a>`).join('')}</nav>`); }
      }
      if (traiteurOn) {
        lancerPiste('#piste', '#prec', '#suiv', true);
        lancerCalcul();
        /* Sophia: team lunch first, then Midi Bánh mì ahead of the other formulas */
        const placer = () => { const so = boutique === EQUIPE.boutique; if ($('#equipe')) so ? $('#tickets').before($('#equipe')) : $('#tickets').after($('#equipe')); { const n = $('.note-sophia'); if (n) n.hidden = !so; } };
        placer(); $('#boutique').addEventListener('change', () => { placer(); if ($('#voir-tout')) trouver(); else if ($('#resultats')) $('#resultats').innerHTML = tousMenus(); });
      }
      if (/^#(menus-equipe|calc-equipe)$/.test(location.hash) && $('.composer-b')) $('.composer-b').open = true;
      /* the Ticket Restaurant budget at the top of the calculators (owner, 5 Dec 2026) */
      budHaut($('#calc-equipe')); lancerPretEquipe(); 
      const ancre = () => { const id = decodeURIComponent(location.hash.slice(1)), el = id && /^[\w-]+$/.test(id) && document.getElementById(id); if (!el) return; const d = el.closest('details'); if (d && !d.open) d.open = true; let h = 0, libre = true; const stop = () => { libre = false; }; ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, stop, { once: true, passive: true }));
        [80, 350, 800, 1500, 2400].forEach(d => setTimeout(() => { const n = el.getBoundingClientRect().top + scrollY; if (libre && Math.abs(n - h) > 4) { h = n; el.scrollIntoView({ block: 'start', behavior: 'auto' }); } }, d)); /* photos and blocks loading above push the target down: aim again until the visitor touches the page */ }; ancre(); addEventListener('hashchange', ancre); /* a #link into a closed fold opens it (owner, 6 Dec 2026) */
      /* one page per kind of menu (owner, 2 Dec 2026); the Traiteur Gourmet carousel is the only shared part */
      { const vue = document.body.dataset.vue || 'traiteur', garder = { traiteur: ['#traiteur', '.trat-hero', '#sauts', '#carte', '.coeur'], business: ['#tickets', '.coeur', '#traiteur'] /* Menu Gourmet slider back, under "Autres menus tout prêts" (owner, 7 Dec 2026) */, croisiere: ['#traiteur', '#yacht', '.coeur'] }[vue] || [];
        [...$('#contenu').children].forEach(x => { if (!garder.some(q => x.matches(q))) x.remove(); });
        /* owner 7 Dec 2026: the radio band on top of the menu; on Boon Business it opens on BFM Business */
        if (vue === 'traiteur' || vue === 'business') radioEnHaut();
        if (vue === 'traiteur') { touteLaCarte(); introV3(); ancre(); /* #la-carte exists only now: aim at it again */ }
        if (vue === 'business' && $('.composer-b')) $('.composer-b').open = true;
        /* the team calculator, team menus and ready-made menus straight under Ticket Resto Menu, out of the dish fold (owner, 5 Dec 2026) */
        if (vue === 'business' && $('.composer-b')) $('.composer-b').before(...['#calc-equipe', '#menus-equipe', '.idees'].map(q => $(q)).filter(Boolean));
        /* "Envie de plus ? Voici notre Menu Gourmet" carousel under "Autres menus tout prêts" (owner, 7 Dec 2026) */
        if (vue === 'business' && $('#traiteur')) { const ap = $('.idees') || $('#menus-equipe'); if (ap) ap.after($('#traiteur')); $('#traiteur').classList.add('encore', 'encore-biz'); $('#traiteur .bande-tete h2').innerHTML = '<span class="encore-q">Envie de plus ?</span> Voici notre Menu Gourmet'; }
        if (vue === 'business' && !V2()) $('#contenu').insertAdjacentHTML('afterbegin', teteBusiness());
        /* title above the painted frame, in the white space (owner, 3 Dec 2026) */
        if (vue === 'croisiere' && $('#yacht > .eq-tete')) { const t = document.createElement('section'); t.className = 'yt-entete'; t.id = 'yacht-titre'; t.append($('#yacht > .eq-tete')); { const hs = t.querySelector('h2.yt-enseigne'), lp = t.querySelector('.eq-lieu'); if (hs && lp) lp.before(hs); } /* sign above the Antibes links (owner, 6 Dec 2026) */ t.insertAdjacentHTML('beforeend', '<div class="yt-photo-bloc">' + blocWebcam() + (radioHaut() ? '' : blocRadio()) + '</div>'); /* owner's port photo, right of the text (6 Dec 2026) */ { const sa = t.querySelector('.yt-saison-info'), hs = t.querySelector('h2.yt-enseigne'); if (sa && hs) hs.after(sa); } /* « Saison 2027 » band under the wooden sign, no longer above the webcam (owner, 16 Dec 2026) */ { const bd = (CONFIG.croisiere || {}).bande || ''; if (bd !== 'off') t.insertAdjacentHTML('beforeend', `<img class="yt-bande" src="${/^\/api\/photos\/[0-9a-f]{24}\.(webp|jpg|png)$/.test(bd) ? bd : 'assets/croisiere/apero-bateau.webp'}" alt="Apéro MamaBoon à bord, au large d’Antibes" loading="lazy">`); } $('#yacht').before(t); { if (!radioHaut()) lancerRadio(); }; }
        /* Menu Gourmet under Menu Croisière, with an invitation above it (owner, 3 Dec 2026) */
        if (vue === 'croisiere' && $('#yacht') && $('#traiteur')) {
          /* "Time to relax" drinks and ice creams ABOVE Menu Croisière, full Menu Gourmet under it (owner, 3 Dec 2026) */
          const DETENTE = [/* 'Café viet glacé' removed (owner, 3 Dec 2026) */ 'Boissons glacées', 'Mocktails', 'Glaces artisanales', 'Glacés givrés', 'Cocktails', 'Bières Bacho'];
          const d = $('#traiteur').cloneNode(true); d.id = 'detente'; d.classList.add('detente');
          d.querySelectorAll('[id]').forEach(e => { e.id = 'd-' + e.id; });
          d.querySelectorAll('#d-piste > li').forEach(li => { if (!DETENTE.includes(li.querySelector('h3')?.textContent.trim())) li.remove(); });
          d.querySelector('.bande-tete h2').textContent = 'L’heure de se détendre'; d.querySelector('#d-piste').setAttribute('aria-label', 'Boissons et glaces, défilement horizontal');
          /* order (owner, 3 Dec 2026): Menu Croisière title > L'heure de se détendre > the whole Croisière menu (frame, dishes, form) > Menu Gourmet */
          $('#yacht').before(d); lancerPiste('#d-piste', '#d-prec', '#d-suiv', true, '#d-pause');
          $('#yacht').after($('#traiteur')); $('#traiteur').classList.add('encore');
          $('#traiteur .bande-tete h2').innerHTML = '<span class="encore-q">Envie de plus ?</span> Voici notre Menu Gourmet'; } }
      if (location.hash) { const c = document.getElementById(location.hash.slice(1)); if (c) { c.scrollIntoView({ block: c.classList.contains('plat') ? 'center' : 'start' }); c.classList.add('cible'); } }
    },

    panier() {
      const lignes = Object.entries(panier);
      if (!lignes.length) { $('#contenu').innerHTML = `<div class="vide-page">${dessin('sac', LIME, 'Trống')}<h1>Votre panier est vide</h1><p>Commencez par une sauce de poisson et un paquet de vermicelles.</p><p><a class="btn vert" href="epicerie.html">Voir l’épicerie</a></p></div>`; return; }
      $('#contenu').innerHTML = `<h1 class="page-titre pc-titre">Votre commande · MamaBoon ${esc(shop().nom)}</h1><div class="panier-page pc-v2"><div class="pc-carte pc-lignes">${VIDER_PANIER ? '<p class="vider"><button class="btn contour-vert" id="vider">Vider le panier</button></p>' : ''}${window.MBEncoreAvis(enVente)}<ul class="lignes">${lignes.map(([id, q]) => { const p = produit(id); return `<li><a class="visuel" href="${lienProduit(p)}" tabindex="-1" aria-hidden="true">${visuel(p)}</a><div><a href="${lienProduit(p)}"><b>${p.nom}</b></a><p>${p.format}, ${euro(p.prix)}</p></div>
        ${/^e[qbed]-/.test(id) ? `<div class="qte eq-q"><span>× ${q}</span></div>` : `<div class="qte"><button data-fixer="${id}" data-q="${q - 1}" aria-label="Retirer un ${esc(p.nom)}">−</button><span>${q}</span><button data-fixer="${id}" data-q="${q + 1}" aria-label="Ajouter un ${esc(p.nom)}">+</button></div>`}<b class="somme">${euro(p.prix * q)}</b></li>`; }).join('')}</ul>${NB_EQUIPE(panier) ? '<p class="retirer-eq"><button class="btn contour-vert" id="retirer-eq">Retirer les menus équipe</button></p>' : ''}</div>
        <aside class="pc-droite">
        ${apercuFerme ? '<p class="alerte" style="color:#032f17">Aperçu privé : aucune commande n’est envoyée.</p>' : ''}${CONFIG.vente ? choixReception() : `<div class="pc-carte pc-ferme"><p class="total"><span>Total</span><b>${euro(total())}</b></p>${choixFerme()}</div>`}</aside></div>`;
      if ($('#retirer-eq')) $('#retirer-eq').onclick = () => { viderEquipe(); ecrire('panier', panier); majCompteur(); pages.panier(); };
      if (VIDER_PANIER) $('#vider').onclick = () => { if (!confirm(LANGUE === 'en' ? 'Remove every item from your basket?' : 'Retirer tous les articles du panier ?')) return; panier = {}; ecrire('panier', panier); majCompteur(); pages.panier(); toast('Panier vidé'); };
      if (params.has('annule')) { toast('Paiement annulé. Votre panier est toujours là.'); params.delete('annule'); }
      if (CONFIG.vente) return brancherFormulaire();
      $('#copier').onclick = async () => {
        const txt = `${MARQUE}, retrait ${shop().nom}\n` + lignes.map(([id, q]) => `${q} x ${produit(id).nom} (${produit(id).format})`).join('\n') + `\nTotal : ${euro(total())}`;
        try { await navigator.clipboard.writeText(txt); toast('Liste copiée'); } catch { toast('La copie est bloquée par le navigateur. Sélectionnez la liste à la main.'); }
      };
    },

    boutiques() {
      if (document.body.dataset.page === 'boutiques') {
        const ligne = (t, h, x) => `<li><span>${t}</span><a href="${h}"${/^https/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${x}</a></li>`;
        /* only the shop chosen in the bar (owner, 25 Dec 2026); ?b=<shop> shows that one, ?b=toutes shows them all. The word leaves the address so that the next choice in the bar is followed */
        const bU = params.get('b') || '', seule = bU === 'toutes' ? '' : Object.hasOwn(BOUTIQUES, bU) && POINT(bU).actif !== false ? bU : VISIBLES().some(([k]) => k === boutique) ? boutique : '';
        if (bU) { const u = new URL(location.href); u.searchParams.delete('b'); history.replaceState(null, '', u); }
        const surPlan = (k, b) => encodeURIComponent((['antibes', 'sophia'].includes(k) ? 'MamaBoon ' : '') + b.adresse); /* Google Maps knows the two first shops by name; an added one is found by its address */
        $('#boutiques').classList.toggle('seule', !!seule);
        $('#boutiques').innerHTML = VISIBLES().filter(([k]) => !seule || k === seule).map(([k, b]) => `<article class="lieu" id="lieu-${k}"><iframe title="Plan Google Maps, ${b.nom}" src="https://www.google.com/maps?q=${surPlan(k, b)}&hl=${LANGUE}&z=16&output=embed" referrerpolicy="no-referrer-when-downgrade"></iframe><div class="lieu-corps"><h2>${b.nom}</h2><p>${b.adresse}</p><p>${b.horaires}</p><ul>${ligne('Téléphone', 'tel:' + b.tel.replace(/\s/g, ''), b.tel)}${CONTACT.whatsapp ? ligne('WhatsApp', 'https://wa.me/' + CONTACT.whatsapp, '+' + CONTACT.whatsapp) : ''}${ligne('E-mail', 'mailto:' + CONTACT.email, CONTACT.email)}${ligne('Emploi', 'mailto:' + CONTACT.emploi, CONTACT.emploi)}</ul><div class="actions"><a class="btn vert" href="${lienCmd(b)}" target="_blank" rel="noopener">Commander en ligne</a><a class="btn contour-vert" href="https://www.google.com/maps/dir/?api=1&destination=${surPlan(k, b)}" target="_blank" rel="noopener">Itinéraire</a></div></div></article>`).join('') + (seule && VISIBLES().length > 1 ? '<p class="toutes"><a class="btn contour-vert" href="boutiques.html?b=toutes">Voir toutes nos boutiques</a></p>' : '');
        if (/^#lieu-\w+$/.test(location.hash) && $(location.hash)) $(location.hash).scrollIntoView();
        return;
      }
      $('#boutiques').innerHTML = VISIBLES().map(([k, b]) => `<article class="enseigne boutique"><h2>${b.nom}</h2><p>${b.adresse}</p><p>${b.horaires}</p><p><a href="tel:${b.tel.replace(/\s/g, '')}">${b.tel}</a></p><div class="actions"><a class="btn lime" href="${lienCmd(b)}" target="_blank" rel="noopener">Commander à ${b.nom}</a><a class="btn contour" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('MamaBoon ' + b.adresse)}" target="_blank" rel="noopener">Itinéraire</a></div></article>`).join('');
    },
    /* one menu created in the admin (owner, 3 Dec 2026): menu.html?m=<id> */
    menu() {
      const mn = MENUS_PERSO().find(x => x.id === params.get('m')), shops = mn && (mn.boutique === 'deux' ? ['sophia', 'antibes'] : [mn.boutique]).filter(k => BOUTIQUES[k] && POINT(k).actif !== false);
      if (!mn) { $('#contenu').innerHTML = `<section class="enseigne mp-vide"><h1>Menu introuvable</h1><p>Ce menu n’est pas (ou plus) en ligne.</p><p><a class="btn lime" href="index.html">Voir le Menu Gourmet</a></p></section>`; return; }
      document.title = mn.titre + ' | ' + MARQUE;
      /* the introduction as the owner typed it: blank line = paragraph, line break kept, **bold** */
      const pres = s => esc(s).trim().split(/\n\s*\n/).map(x => `<p>${x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\s*\n\s*/g, '<br>')}</p>`).join('');
      $('#contenu').innerHTML = `${mn.publie ? '' : '<p class="mp-brouillon">Aperçu : ce menu est un brouillon, les visiteurs ne le voient pas.</p>'}
        <section class="enseigne mp-tete"><p class="eq-lieu">${shops.map(k => esc(BOUTIQUES[k].nom)).join(' · ')}</p><h1>${esc(mn.titre)}</h1>${mn.accroche ? pres(mn.accroche) : ''}</section>
        ${mn.groupes.map(g => `<section class="bande mp-groupe"><h2>${esc(g.titre)}</h2><ul class="mp-plats">${g.plats.map(d => `<li class="mp-plat">${d.photo ? `<img src="${esc(d.photo)}" alt="${esc(d.nom)}" loading="lazy">` : ''}<div><h3>${esc(d.nom)}</h3>${d.desc ? `<p>${esc(d.desc)}</p>` : ''}<b>${d.prix !== null && d.prix !== undefined ? euro(d.prix) : 'Prix sur demande'}</b></div></li>`).join('')}</ul></section>`).join('')}
        <section class="bande mp-cmd"><h2>Commander ou réserver</h2><div class="actions">${shops.map(k => `<a class="btn lime" href="tel:${BOUTIQUES[k].tel.replace(/\s/g, '')}">Appeler ${esc(BOUTIQUES[k].nom)}</a>`).join('')}<a class="btn contour" href="mailto:${CONTACT.email}?subject=${encodeURIComponent(mn.titre + ', MamaBoon')}">Écrire à MamaBoon</a></div><p class="petit">Prix TTC. Disponibilité selon la boutique et la saison.</p></section>`;
    },
    /* "Ouvrez votre MamaBoon": the franchise section on its own page, in the menu bar (owner, 3 Dec 2026) */
    franchise() { this.rejoindre(); },
    rejoindre() {
      const opt = l => l.map(x => `<option>${x}</option>`).join(''), surFranchise = document.body.dataset.page === 'franchise';
      /* franchise texts from the admin "Franchise" tab, defaults in catalogue.js (owner, 3 Dec 2026) */
      const FC = CONFIG.franchise || {}, FR = { actif: FC.actif !== false, titre: (FC.titre && !['Ouvrez votre MamaBoon, à votre façon', 'Ouvrez votre MamaBoon, à votre façon, avec la richesse de votre région'].includes(FC.titre) /* old defaults = not customised */ ? FC.titre : FRANCHISE_DEF.titre), accroche: FC.accroche || FRANCHISE_DEF.accroche, intro: FC.intro || FRANCHISE_DEF.intro, question: FC.question || FRANCHISE_DEF.question, bouton: FC.bouton || FRANCHISE_DEF.bouton, atouts: (FC.atouts || []).filter(a => a[0]).length ? FC.atouts.filter(a => a[0]) : FRANCHISE_DEF.atouts, apports: (FC.apports || []).length ? FC.apports : FRANCHISE_DEF.apports, delais: (FC.delais || []).length ? FC.delais : FRANCHISE_DEF.delais, email: FC.email || CONTACT.email,
        sur: FC.sur || FRANCHISE_DEF.sur, legende: FC.legende || FRANCHISE_DEF.legende, recrute: FC.recrute || FRANCHISE_DEF.recrute, formTitre: FC.formTitre || FRANCHISE_DEF.formTitre,
        experiences: (FC.experiences || []).length ? FC.experiences : FRANCHISE_DEF.experiences, pack: FC.pack || FRANCHISE_DEF.pack };
      /* one takeover proposal per shop (owner, 8 Dec 2026): Antibes, or Sophia Antipolis when that is the visitor's shop */
      const propo = (c, d) => ({ badge: c.badge || d.badge, titre: c.titre || d.titre, accroche: c.accroche || d.accroche, bouton: c.bouton || d.bouton, post: c.post || d.post });
      /* only the visitor's own shop (owner, 11 Dec 2026): its offer, or none at all when it is switched off */
      const SOPH_FR = boutique === 'sophia' && !!FRANCHISE_DEF.soph;
      const FA = SOPH_FR ? propo(FC.soph || {}, FRANCHISE_DEF.soph) : propo(FC.ant || {}, FRANCHISE_DEF.ant);
      /* the visitor's shop offer switched off in the admin (owner, 8 Dec 2026): the page keeps only the franchise programme */
      const OFFRE = OFFRE_VISIBLE(SOPH_FR ? 'soph' : 'ant');
      /* Sophia proposal, left column (owner, 8 Dec 2026): live map of the technopole with its number of companies, then the
         key figures from sophia-antipolis.fr; the official company map refuses to be embedded, so it opens in a new tab */
      const sophiaChiffres = () => { const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
        const CH = [['46 000', 'Emplois', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18M11 12v2h2v-2"/>'],
          ['2 750', 'Entreprises', '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>'],
          ['102', 'Nationalités', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'],
          ['+500', 'Écoles de premier cycle (Alpes-Maritimes)', '<path d="M4 21V10l8-5 8 5v11M9 21v-5h6v5M12 9v3"/><circle cx="12" cy="10.5" r="0.5"/>']]; /* "+40 000 nouveaux logements" removed at the owner's request (8 Dec 2026) */
        return `<aside class="soph-eco" aria-label="Sophia Antipolis en chiffres"><p class="soph-eco-sur">Un écosystème riche d’entreprises</p><h3>Travailler à Sophia Antipolis</h3>
          <a class="soph-carte" href="https://www.sophia-antipolis.fr/les-entreprises-de-sophia-antipolis/" target="_blank" rel="noopener"><img src="assets/franchise/sophia-entreprises-carte.webp" width="960" height="840" alt="Carte des entreprises de Sophia Antipolis (sophia-antipolis.fr)" loading="lazy">${/* a fixed picture of the official company map in its expanded view, no embedded plug-in (owner, 8 Dec 2026); opens the official map */''}
            <p class="soph-nb"><b>2 750</b> entreprises</p></a>
          <a class="soph-lien" href="https://www.sophia-antipolis.fr/les-entreprises-de-sophia-antipolis/" target="_blank" rel="noopener">Voir les entreprises sur la carte officielle ↗</a>
          <ul class="soph-chiffres">${CH.map(([n, l, d]) => `<li>${ic(d)}<b>${n}</b><span>${l}</span></li>`).join('')}</ul>
          <p class="soph-source">Carte et chiffres : sophia-antipolis.fr · fond de carte © contributeurs OpenStreetMap</p></aside>`; };
      const LOGOS_ANT = '<div class="fr-preuves"><a class="fr-preuve" data-gm-sans-lien=""><img src="assets/gault-millau.png" width="290" height="290" alt="Gault&amp;Millau, guide régional PACA Corse 2024 2025"></a><a class="fr-preuve" href="https://www.google.com/maps/search/?api=1&amp;query=MamaBoon+Antibes" target="_blank" rel="noopener"><img src="assets/google-avis.png" width="293" height="66" alt="Google, avis MamaBoon Antibes"></a><a class="fr-preuve fr-ig" href="https://www.instagram.com/mamaboon/" target="_blank" rel="noopener" aria-label="Instagram MamaBoon"><svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><defs><linearGradient id="ig-dg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".35" stop-color="#fa7e1e"/><stop offset=".6" stop-color="#d62976"/><stop offset=".85" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="6" fill="url(#ig-dg)"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#fff"/></svg><span>@mamaboon</span></a></div>';
      /* the post text from the admin, escaped first, then the few marks turned into HTML */
      const postAnt = t => { const out = []; let ul = false, par = [], dernier = -1; const IG_IN = '<a class="fr-ig-in" href="https://www.instagram.com/mamaboon/" target="_blank" rel="noopener" aria-label="Instagram MamaBoon"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><defs><linearGradient id="ig-in" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".35" stop-color="#fa7e1e"/><stop offset=".6" stop-color="#d62976"/><stop offset=".85" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="6" fill="url(#ig-in)"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#fff"/></svg><span>@mamaboon</span></a>';
        const GM_IN = '<a class="fr-badge-in" data-gm-sans-lien=""><img src="assets/gault-millau.png" width="72" height="72" alt="Gault&amp;Millau, guide régional PACA Corse 2024 2025"></a>', GG_IN = '<a class="fr-google" href="https://www.google.com/maps/search/?api=1&amp;query=MamaBoon+Antibes" target="_blank" rel="noopener" aria-label="Avis Google MamaBoon Antibes : plus de 1 000 avis, note supérieure à 4,7 sur 5"><svg class="g-logo" viewBox="0 0 48 48" width="30" height="30" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.6h7.1c4.2-3.9 6.6-9.6 6.6-16.3z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.6c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.2c-.4-1.3-.7-2.7-.7-4.2s.3-2.9.7-4.2v-5.7H4.5C3 17.1 2.2 20.5 2.2 24s.8 6.9 2.3 9.9l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14.1l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg><span class="g-note"><b>4,7</b><span class="g-et" aria-hidden="true">★★★★★</span></span><span class="g-nb">Plus de 1 000 avis Google</span></a>';
        const CR_IN = '<a class="fr-croisiere-in" href="croisiere.html" aria-label="Voir le Menu Croisière"><img src="assets/croisiere/enseigne-menu-croisiere.webp" width="920" height="246" alt="Menu Croisière, MamaBoon Antibes"></a>', EG_IN = '<span class="fr-engrenages"><img src="assets/franchise/organisation-en-place.webp" width="320" height="320" alt="Une organisation en place : les box MamaBoon de la cuisine centrale, portées par l’accompagnement" loading="lazy"></span>';
        const AP_IN = '<a class="fr-app-in" href="index.html" aria-label="Le site et l’app MamaBoon"><img class="fr-site-mini" src="assets/franchise/site-mini.webp" width="480" height="270" alt="Le site MamaBoon" loading="lazy"><img class="fr-app-coin" src="assets/app-192.png" width="72" height="72" alt="" loading="lazy"></a>';
        /* one icon per kind of menu (owner, 7 Dec 2026): Gourmet = a big smile, Entreprise = a tie, Plage et Port = beach umbrella + yacht */
        const MN_ICO = (t, svg) => `<span class="fr-mn"><svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#032F17"/>${svg}</svg><small>${t}</small></span>`;
        const MN_IN = '<span class="fr-menus-in" role="img" aria-label="Menus Gourmet, Entreprise, Plage et Port de plaisance">'
          + MN_ICO('Gourmet', '<circle cx="24" cy="24" r="16" fill="#f7c934"/><path d="M15.5 19.5q3-3.5 6 0M26.5 19.5q3-3.5 6 0" fill="none" stroke="#032F17" stroke-width="2.4" stroke-linecap="round"/><path d="M13.5 25c2 10.5 19 10.5 21 0z" fill="#032F17"/><path d="M18 32.5c3.5 2.6 8.5 2.6 12 0" fill="none" stroke="#e8455a" stroke-width="3" stroke-linecap="round"/><path d="M15.2 25.6h17.6v2.2H15.2z" fill="#fff"/>')
          + MN_ICO('Entreprise', '<path d="M14 9l10 7 10-7v6l-10 6-10-6z" fill="#FFF8E8"/><path d="M21 16h6l-1.5 4h-3z" fill="#B9D600"/><path d="M22.5 20h3l4 17-5.5 5-5.5-5z" fill="#B9D600"/><path d="M23.2 25l5 8M22.4 30l4.6 7" stroke="#032F17" stroke-width="1.3" opacity=".45"/>')
          + MN_ICO('Plage &amp; Port', '<path d="M8 22a14 11 0 0 1 28 0z" fill="#f7c934"/><path d="M13 22a9 11 0 0 1 9-11M31 22a9 11 0 0 0-9-11" fill="none" stroke="#e8455a" stroke-width="3"/><path d="M22 22v15" stroke="#FFF8E8" stroke-width="2.2" stroke-linecap="round"/><path d="M27 34h15l-3 5H30z" fill="#FFF8E8"/><path d="M33 34v-9l6 9z" fill="#7cc4ff"/><path d="M6 41c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0 5-2 6 0" fill="none" stroke="#7cc4ff" stroke-width="2" stroke-linecap="round"/>')
          + '</span>';
        /* Sophia: Gourmet + Entreprise only (Plage & Port is Antibes); [entreprise] = the tie alone */
        const MN_SO = MN_IN.replace(/<span class="fr-mn">(?:(?!<span class="fr-mn">).)*?<small>Plage &amp; Port<\/small><\/span>/, '').replace('Menus Gourmet, Entreprise, Plage et Port de plaisance', 'Menus Gourmet et Entreprise');
        /* business section icon = the Ticket Restaurant logo (owner, 8 Dec 2026) */
        const EN_IN = '<a class="fr-tr-in" href="business.html#tickets" aria-label="Ticket Resto Menu"><img src="assets/ticket-restaurant.png" width="188" height="79" alt="Ticket Restaurant" loading="lazy"></a>';
        /* Menu Business strip for the Sophia proposal (owner, 8 Dec 2026): the real lunch formulas with their live "from" price + team menus */
        /* owner 8 Dec 2026 ("correct this", the single-photo strip crossed out): the real Ticket Resto Menu cards instead,
           dish + drink photos as on the business page, cheapest first (Petit midi, Midi Bánh mì, Midi Cơm, Midi Boon) */
        const BANDEAU_BIZ = () => { const fo = [...formules()].sort((x, y) => (x.prix || 0) - (y.prix || 0)).filter(m => m.prix);
          return `<div class="fr-tk" role="list" aria-label="Ticket Resto Menu">${fo.map(m => { const c = m.choix[0]; return `<a role="listitem" class="fr-tk-c" href="business.html#tickets"><span class="f-photos n${c.ids.length}">${photosDe(c)}</span><span class="fr-tk-t"><span class="fr-tk-livr">Livraison rapide</span><b>${esc(m.nom.replace(/ Saïgon$/, ''))}</b><small>dès ${euro(m.prix)} · Ticket Restaurant</small></span></a>`; }).join('')}</div>`; };
        const cartesFr = (c, lab, cls = '') => `<div class="fr-biz${cls}" role="list" aria-label="${esc(lab)}">${c.map(([n, s, f, u]) => `<a role="listitem" class="fr-biz-c" href="${u}"><img src="assets/${f}.webp" alt="" loading="lazy"><b>${esc(n)}</b><small>${esc(s)}</small></a>`).join('')}</div>`;
        /* Menu Gourmet strip: the signature sections with their live lowest price */
        const BANDEAU_GM = () => { const sc = sectionsCarte(), px = id => { const s = sc.find(x => x.id === id), l = s ? s.plats.map(p => p.prix).filter(Boolean) : []; return l.length ? 'dès ' + euro(Math.min(...l)) : ''; };
          const c = [['boons', 'Boons', 'traiteur/boon-saigon-photo'], ['banhmi', 'Bánh mì', 'traiteur/banhmi-hoian'], ['coms', 'Cơm', 'traiteur/com-saigon'], ['specialites', 'Spécialités', 'traiteur/pho-bo']].filter(([id]) => px(id)).map(([id, n, f]) => [n, px(id), f, 'index.html#' + id]);
          return cartesFr(c, 'Le Menu Gourmet signature MamaBoon', ' fr-gm'); };
        /* the two menu sections of the Sophia proposal, each with its own header (owner, 8 Dec 2026) */
        const TITRE_GM = '<h3 class="fr-biz-tete fr-gm-tete"><span class="fr-gm-ico" aria-hidden="true">' + ((MN_IN.match(/<svg(?:(?!<\/svg>).)*<\/svg>/) || [''])[0]) + '</span><span>Le Menu Gourmet signature MamaBoon</span></h3>';
        const TITRE_BIZ = '<h3 class="fr-biz-tete"><img src="assets/ticket-restaurant.png" width="188" height="79" alt="Ticket Restaurant" loading="lazy"><span>Ticket Resto Menu <small>· le Menu Business des entreprises de Sophia Antipolis</small></span></h3>';
        const inl = x => esc(x).replace(/\[menus-sophia\]/g, MN_SO).replace(/\[entreprise\]/g, EN_IN).replace(/\[menus\]/g, MN_IN).replace(/\[appli\]/g, AP_IN).replace(/\[croisiere\]/g, CR_IN).replace(/\[engrenages\]/g, EG_IN).replace(/\[instagram\]/g, IG_IN).replace(/\[gaultmillau\]/g, GM_IN).replace(/\[google\]/g, GG_IN).replace(/!!(.+?)!!/g, '<b class="fr-gros">$1</b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|[a-z0-9-]+\.html(?:[#?][\w=&;#-]*)?)\)/g, (m, a, u) => '<a class="fr-ant-lien" href="' + u + '"' + (/^https:/.test(u) ? ' target="_blank" rel="noopener"' : '') + '>' + a + '</a>');
        const fin = () => { if (par.length) { dernier = out.length; out.push('<p>' + inl(par.join(' ')) + '</p>'); par = []; } }, ful = () => { if (ul) { out.push('</ul>'); ul = false; } };
        String(t || '').replace(/\r/g, '').split('\n').map(l => l.trim()).forEach(l => {
          if (!l) { fin(); ful(); } else if (/^### /.test(l)) { fin(); ful(); out.push('<h3>' + inl(l.slice(4)) + '</h3>'); } else if (/^## /.test(l)) { fin(); ful(); out.push('<h2>' + inl(l.slice(3)) + '</h2>'); }
          else if (/^[-•] /.test(l)) { fin(); if (!ul) { out.push('<ul class="fr-ant-liste">'); ul = true; } const lg = l.slice(2).match(/^((?:\[(?:instagram|gaultmillau|google|croisiere|engrenages|appli|menus|menus-sophia|entreprise)\]\s*)+)(.*)$/); out.push(lg ? '<li class="fr-li-logo"><span class="fr-li-logos">' + inl(lg[1].trim()) + '</span><span class="fr-li-txt">' + inl(lg[2]) + '</span></li>' : '<li>' + inl(l.slice(2)) + '</li>'); } else if (l === '[logos]') { fin(); ful(); out.push(LOGOS_ANT); } else if (l === '[bandeau-business]') { fin(); ful(); out.push(BANDEAU_BIZ()); } else if (l === '[bandeau-gourmet]') { fin(); ful(); out.push(BANDEAU_GM()); } else if (l === '[titre-gourmet]') { fin(); ful(); out.push(TITRE_GM); } else if (l === '[titre-business]') { fin(); ful(); out.push(TITRE_BIZ); } else if (l === '[bandeau-croisiere]') { fin(); ful(); out.push('<a class="fr-bandeau" href="croisiere.html" aria-label="Voir le Menu Croisière"><img src="assets/franchise/bandeau-menu-croisiere.webp" width="1711" height="376" alt="Les plats du Menu Croisière : Grand Apéro Croisière pour 10, Set Crevettes et Coriandre, Tapas de Langouste, Yacht Party, Baptême du Bateau, Brise du Couchant, Retour au Pont" loading="lazy"></a>'); }
          else if (/^> /.test(l)) { fin(); ful(); out.push('<p class="fr-ant-resume">' + inl(l.slice(2)) + '</p>'); } else { ful(); par.push(l); } });
        fin(); ful(); if (dernier >= 0) out[dernier] = out[dernier].replace('<p>', '<p class="fr-ant-appel">'); return out.join(''); };
      const MOSA = [['traiteur/boon-saigon-photo', 'Boon Saïgon'], ['traiteur/banhmi-hoian', 'Bánh mì Hội An'], ['traiteur/nems', 'Nems maison'], ['traiteur/pho-bo', 'Phở bò']];
      const formF = `<form class="rj-form" id="f-franchise" novalidate><h3>${esc(FR.formTitre)}</h3><div class="rj-champs">
            <label>Prénom et nom<input name="nom" autocomplete="name" maxlength="80" required></label><label>E-mail<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
            <label>Téléphone<input name="tel" type="tel" autocomplete="tel" maxlength="30" required></label><label>Ville ou zone visée<input name="ville" maxlength="80" required></label>
            <label>Apport personnel<select name="apport">${opt(FR.apports.map(esc))}</select></label>
            <label>Expérience<select name="exp">${opt(FR.experiences.map(esc))}</select></label>
            <label>Ouverture souhaitée<select name="quand">${opt(FR.delais.map(esc))}</select></label>
            <label class="large">Votre projet<span class="rj-aide">${esc(FR.question)}</span><textarea name="msg" rows="4" maxlength="1500"></textarea></label></div>
            <p class="erreur" role="alert"></p><div class="actions"><button class="btn lime">${esc(FR.bouton)}</button><button type="button" class="btn contour" data-copie>Copier ma candidature</button></div>
            <p class="petit">Votre demande part depuis votre messagerie vers ${esc(FR.email)} : ce site ne la conserve pas.</p></form>`;
      if (surFranchise) { document.title = (FR.actif ? FR.titre : 'Ouvrez votre MamaBoon') + ' | ' + MARQUE;
        $('#contenu').innerHTML = !FR.actif ? `<section class="enseigne fr-hero"><div class="fr-texte"><h1>Ouvrez votre MamaBoon</h1><p>Le programme de franchise ouvrira bientôt. Écrivez-nous à <a href="mailto:${CONTACT.email}">${CONTACT.email}</a>.</p></div></section>`
          : `${!OFFRE ? '' : `<section class="fr-hero fr-hero-ant${SOPH_FR ? ' fr-hero-soph' : ''}" id="${SOPH_FR ? 'fr-sophia' : 'fr-antibes'}"><div class="fr-texte"><p class="fr-sur fr-sur-lime">${esc(FA.badge)}</p><h1>${esc(FA.titre)}</h1><p class="fr-accroche">${esc(FA.accroche)}</p><div class="actions"><a class="btn lime" href="#${SOPH_FR ? 'sophia' : 'antibes'}-reprise">${esc(FA.bouton)}</a></div></div>
            <div class="fr-visuel">${SOPH_FR ? `<div class="fr-biz-logos" aria-label="Le Menu Business">${/* mini copies of the two Boon Business blocks (owner, 8 Dec 2026 "correct this with those logos") */''}<a class="fr-bl fr-bl-tk" href="business.html#tickets"><span class="fr-bl-tete"><img src="assets/ticket-restaurant.png" width="188" height="79" alt="Ticket Restaurant"><b>Ticket Resto Menu</b></span><span class="fr-bl-vert"><span class="fr-bl-bud">Mon budget Ticket Restaurant est de : <i>20</i> <em>€</em></span><span class="fr-bl-btn">Trouver mon menu</span></span></a><a class="fr-bl fr-bl-eq" href="business.html#calc-equipe"><span class="fr-bl-vert"><b>Calculer mon menu équipe</b>${remiseTxt() ? `<span class="fr-bl-remise">🔥 ${remiseTxt()}</span>` : ''}<img src="assets/banniere/com-hanoi.webp" alt="Cơm Hanoï bœuf" loading="eager"><small>Midi Cơm Hanoï bœuf · 4 à 10 personnes</small></span></a></div><div class="fr-mosaique fr-mosa-soph"><img src="assets/traiteur/banhmi-saigon.webp" alt="Bánh mì Saïgon" loading="eager"><img src="assets/traiteur/com-saigon.webp" alt="Cơm Saïgon" loading="eager"><img src="assets/traiteur/boon-hanoi-photo.webp" alt="Boon Hanoï" loading="eager"><img src="assets/traiteur/pate-chaud.webp" alt="Pâté chaud" loading="eager"><img class="fr-embleme" src="assets/embleme.png" alt="" aria-hidden="true"></div>` : '<div class="fr-mosaique fr-mosa-ant"><img src="assets/franchise/antibes-port.webp" alt="Le port et le Vieil Antibes" loading="eager"><img src="assets/franchise/antibes-bateau.webp" alt="Apéritif MamaBoon à bord" loading="eager"><img src="assets/franchise/antibes-boutique.webp" alt="La boutique MamaBoon d’Antibes" loading="eager"><img src="assets/franchise/antibes-box.webp" alt="Box MamaBoon à partager" loading="eager"><img class="fr-embleme" src="assets/embleme.png" alt="" aria-hidden="true"></div>'}</div></section>
          <section class="bande fr-antibes fr-avec-cote${SOPH_FR ? ' fr-sophia' : ''}" id="${SOPH_FR ? 'sophia' : 'antibes'}-reprise"><div class="fr-ant-in">${postAnt(FA.post)}
            <div class="actions"><a class="btn lime" href="#f-franchise">${esc(FR.bouton)}</a></div>
          </div>${SOPH_FR ? sophiaChiffres() : `<aside class="ant-cam yt-photo-bloc" aria-label="Le port Vauban d’Antibes en direct">${blocWebcam(false)}</aside>` /* Antibes: the live port webcam in the left column (owner, 8 Dec 2026) */}</section>`}
          <section class="fr-hero avec-carte"><div class="fr-texte"><p class="fr-sur">${esc(FR.sur)}</p><h2 class="fr-h">${esc(FR.titre)}</h2><p class="fr-accroche">${esc(FR.accroche)}</p><figure class="fr-cotes"><img src="assets/franchise/a-vos-cotes-mains.webp" width="480" height="278" alt="" loading="lazy"><figcaption>${esc(FR.legende)}</figcaption></figure><p>${esc(FR.intro)}</p><div class="actions"><a class="btn lime" href="#f-franchise">${esc(FR.bouton)}</a><a class="btn fr-clair" href="rejoindre.html#recrutement">${esc(FR.recrute)}</a></div></div>
            ${carteFrance()}<div class="fr-visuel">${/^\/api\/photos\/[0-9a-f]{24}\.(webp|jpg|png)$/.test(FC.photo || '') ? `<img class="fr-photo" src="${FC.photo}" alt="MamaBoon">` : `<div class="fr-mosaique">${MOSA.map(([f, n]) => `<img src="assets/${f}.webp" alt="${n}" loading="eager">`).join('')}<img class="fr-embleme" src="assets/embleme.png" alt="" aria-hidden="true"></div>`}</div></section>
          <section class="bande fr-blocs" id="franchise"><ol class="fr-atouts">${FR.atouts.map(([t, d], i) => `<li><span class="fr-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h2>${esc(t)}</h2><p>${esc(d || '')}</p></li>`).join('')}</ol></section>
          ${FR.pack.trim() ? `<section class="bande fr-antibes fr-pack" id="pack-franchise"><div class="fr-ant-in">${postAnt(FR.pack)}</div></section>` : ''}
          <section class="bande fr-candidature">${formF}</section>`; }
      else $('#contenu').innerHTML = `<section class="enseigne rj-hero"><h1>MamaBoon recrute</h1><p>Cuisiner, servir, vendre, livrer à bord ou ouvrir votre propre MamaBoon : choisissez votre façon de nous rejoindre.</p><div class="rj-choix"><a class="btn lime" href="#recrutement">Nous recrutons</a>${FR.actif ? '<a class="btn contour" href="franchise.html">Devenir franchisé</a>' : ''}</div></section>
        <section class="bande" id="recrutement"><h2>Nous recrutons</h2><p class="note">Annonces d’exemple : postes, contrats et dates seront confirmés par MamaBoon.</p>
          <div class="rj-postes">${RECRUTEMENT.map(([id, t, lieu, d]) => `<article class="rj-poste"><span class="rj-lieu">${lieu}</span><h3>${t}</h3><p>${d}</p><button type="button" class="btn vert" data-poste="${esc(t)}">Postuler</button></article>`).join('')}</div>
          <form class="rj-form" id="f-emploi" novalidate><h3>Ma candidature</h3><div class="rj-champs">
            <label>Poste<select name="poste">${opt(RECRUTEMENT.map(x => x[1]))}<option>Candidature spontanée</option></select></label>
            <label>Prénom et nom<input name="nom" autocomplete="name" maxlength="80" required></label><label>E-mail<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
            <label>Téléphone<input name="tel" type="tel" autocomplete="tel" maxlength="30" required></label><label>Disponible à partir du<input name="dispo" type="date"></label>
            <label>Lien vers votre CV ou LinkedIn (facultatif)<input name="cv" type="url" maxlength="300" placeholder="https://"></label>
            <label class="large rj-cv">Joindre mon CV (PDF ou Word, 5 Mo maximum, facultatif)<input name="cvfichier" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>
            <label class="large">Quelques mots sur vous<textarea name="msg" rows="4" maxlength="1500"></textarea></label></div>
            <p class="erreur" role="alert"></p><div class="actions"><button class="btn lime">Envoyer par e-mail</button><button type="button" class="btn contour" data-copie>Copier ma candidature</button></div>
            <p class="petit">Votre candidature part depuis votre messagerie vers ${CONTACT.emploi}. Si vous joignez un CV, il est déposé sur notre serveur, visible seulement par l’équipe MamaBoon, et effacé au bout de 6 mois.</p></form></section>
        ${FR.actif ? `<section class="bande rj-vers-fr"><h2>Envie d’ouvrir votre propre MamaBoon ?</h2><p>${esc(FR.accroche)}</p><a class="btn vert" href="franchise.html">Ouvrez votre MamaBoon</a></section>` : ''}`;
      const EM = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      const brancher = (f, dest, sujet, lignes) => {
        const err = f.querySelector('.erreur'), pret = () => { const m = !f.nom.value.trim() ? 'Indiquez votre nom.' : !EM.test(f.email.value.trim()) ? 'Indiquez un e-mail valide.' : f.tel.value.replace(/\D/g, '').length < 9 ? 'Indiquez un téléphone.' : f.ville && !f.ville.value.trim() ? 'Indiquez la ville visée.' : ''; err.textContent = m; if (m) (f.querySelector(':invalid') || f.nom).focus(); return !m; };
        const texte = () => lignes().filter(x => x !== null).join('\n');
        f.onsubmit = async e => { e.preventDefault(); if (!pret() || (f.avant && !(await f.avant()))) return; location.href = `mailto:${dest}?subject=${encodeURIComponent(sujet())}&body=${encodeURIComponent(texte().replace(/\n/g, '\r\n'))}`; toast('Votre messagerie s’ouvre'); };
        f.querySelector('[data-copie]').onclick = async () => { if (!pret() || (f.avant && !(await f.avant()))) return; try { await navigator.clipboard.writeText(texte()); toast('Candidature copiée'); } catch { toast('La copie est bloquée par le navigateur.'); } };
      };
      const fe = $('#f-emploi'), ff = $('#f-franchise'), v = (f, k) => f[k].value.trim();
      /* CV file (owner, 6 Dec 2026): uploaded to the server, the mail carries a link that opens only for the MamaBoon admin */
      if (fe) { let cvLien = '', cvDe = null; const fi = fe.cvfichier, er = fe.querySelector('.erreur');
        fi.onchange = () => { cvLien = ''; cvDe = null; er.textContent = ''; };
        fe.avant = async () => { const x = fi.files[0]; if (!x) { cvLien = ''; return true; } if (cvDe === x && cvLien) return true;
          if (!/\.(pdf|docx?)$/i.test(x.name)) { er.textContent = 'Le CV doit être un fichier PDF ou Word.'; return false; }
          if (x.size > 5e6) { er.textContent = 'Le CV dépasse 5 Mo.'; return false; }
          toast('Envoi de votre CV…');
          try { const r = await fetch('/api/candidature/cv', { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-mb': '1' }, body: x }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erreur || 'Envoi du CV impossible. Réessayez.'); cvLien = location.origin + '/api/admin/cv/' + j.cv; cvDe = x; return true; }
          catch (z) { er.textContent = z.message === 'Failed to fetch' ? 'Connexion impossible. Réessayez.' : z.message; return false; } };
        fe.cvLien = () => cvLien; }
      if (fe) brancher(fe, CONTACT.emploi, () => 'Candidature MamaBoon, ' + fe.poste.value + ', ' + v(fe, 'nom'), () => ['Candidature MamaBoon', '', 'Poste : ' + fe.poste.value, 'Nom : ' + v(fe, 'nom'), 'E-mail : ' + v(fe, 'email'), 'Téléphone : ' + v(fe, 'tel'), fe.dispo.value ? 'Disponible à partir du : ' + fe.dispo.value.split('-').reverse().join('/') : null, v(fe, 'cv') ? 'CV : ' + v(fe, 'cv') : null, fe.cvLien() ? 'CV joint (ouvrir connecté à l’admin MamaBoon) : ' + fe.cvLien() : null, v(fe, 'msg') ? '\n' + v(fe, 'msg') : null]);
      if (ff) brancher(ff, FR.email, () => 'Candidature franchise MamaBoon, ' + v(ff, 'ville'), () => ['Candidature franchise MamaBoon', '', 'Nom : ' + v(ff, 'nom'), 'E-mail : ' + v(ff, 'email'), 'Téléphone : ' + v(ff, 'tel'), 'Ville ou zone : ' + v(ff, 'ville'), 'Apport personnel : ' + ff.apport.value, 'Expérience : ' + ff.exp.value, 'Ouverture souhaitée : ' + ff.quand.value, v(ff, 'msg') ? '\n' + v(ff, 'msg') : null]);
      $$('[data-poste]').forEach(b => { b.onclick = () => { fe.poste.value = b.dataset.poste; fe.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => fe.nom.focus({ preventScroll: true }), 400); }; });
    },

    inscription() {
      const c = $('#contenu'), d = params.get('d');
      const envoi = async (u, b) => { const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || 'Erreur du serveur. Réessayez.'); };
      if (d) {
        c.innerHTML = '<section class="enseigne ins"><h1>Se désinscrire</h1><p>Vous ne recevrez plus nos e-mails.</p><button class="btn lime" id="des">Confirmer la désinscription</button><p class="erreur" id="ins-err" role="alert"></p></section>';
        $('#des').onclick = async () => { try { await envoi('/api/desinscription', { jeton: d }); c.innerHTML = '<section class="enseigne ins"><h1>C’est fait</h1><p>Votre adresse a été retirée de notre liste.</p></section>'; } catch (x) { $('#ins-err').textContent = x.message; } };
        return;
      }
      /* owner, 14 Dec 2026: "Créer mon compte", for the members' discounts, under the newsletter's intro */
      $('#ins').insertAdjacentHTML('beforebegin', '<div class="ins-compte"><p>Créez votre compte pour bénéficier de réductions pour nos membres !</p><button type="button" class="btn" data-compte="creer">Créer mon compte</button></div>');
      $('#ins').onsubmit = async ev => {
        ev.preventDefault(); const f = ev.target, b = f.querySelector('button'); b.disabled = true; $('#ins-err').textContent = '';
        try { await envoi('/api/inscription', { email: f.email.value, prenom: f.prenom.value, site: f.site.value, accord: f.accord.checked, langue: LANGUE }); c.innerHTML = '<section class="enseigne ins"><h1>Merci, vous êtes inscrit</h1><p>Nous vous écrirons pour les prochaines dégustations gratuites et promotions.</p><a class="btn lime" href="index.html">Voir le menu</a></section>'; scrollTo(0, 0); }
        catch (x) { $('#ins-err').textContent = x.message === 'Failed to fetch' ? 'Connexion impossible. Réessayez.' : x.message; b.disabled = false; }
      };
    },
    culture() {}, texte() {},
    async commande() {
      const id = params.get('id') || '', k = params.get('k') || '', c = $('#contenu');
      let essais = 0;
      const voir = async () => {
        let o; try { const r = await fetch(`/api/orders/${encodeURIComponent(id)}?k=${encodeURIComponent(k)}`); if (!r.ok) throw 0; o = await r.json(); }
        catch { c.innerHTML = '<div class="vide-page"><h1>Commande introuvable</h1><p>Vérifiez le lien reçu après votre commande.</p><p><a class="btn vert" href="index.html">Retour à l’accueil</a></p></div>'; return; }
        const annulee = o.statut === 'annulee', ok = o.payee || o.methode === 'boutique';
        if (ok && !annulee && lire('derniere', '') !== o.id) { panier = {}; ecrire('panier', panier); ecrire('derniere', o.id); majCompteur(); }
        c.innerHTML = `<div class="recu"><h1>${annulee ? 'Commande annulée' : o.payee ? 'Merci, votre commande est payée' : ok ? 'Merci, votre commande est enregistrée' : 'Paiement en cours de vérification'}</h1>
          ${o.test ? '<p class="alerte">Commande de test : aucun argent n’a été encaissé.</p>' : ''}<p>Numéro de commande <b data-brut>${esc(o.id)}</b></p>${o.num && !annulee && (!o.coursier || o.code) ? `<div class="num-retrait"><span>Votre numéro de retrait</span><b data-brut>${esc(o.num)}</b>${o.appel ? `<strong class="notranslate" translate="no" data-brut>${esc(o.appel)}</strong>` : ''}<div>${o.lignes.map(l => `<span>${l.q} × <span>${esc((produit(l.id) || l).nom)}</span></span>`).join('')}</div><em>${o.payee ? 'Commande payée' : 'À payer au retrait'}</em><small>Il s’affiche sur l’écran de la boutique quand votre commande est prête.</small></div>` : ''}
          ${o.coursier && !annulee && !o.payee ? `<p class="alerte">Livraison par <span class="notranslate" translate="no">${esc(o.coursier.nom)}</span>. <span>${o.coursier.confirme ? 'Le prix de la livraison est confirmé.' : 'La boutique vous appelle pour confirmer le prix de la livraison et le paiement.'}</span></p><p><span>Adresse de livraison</span> : <b data-brut>${esc(o.client?.adresse || '')}</b></p>` : ''}${!ok && !annulee ? '<p>Cette page se met à jour toute seule. Si vous avez fermé la page de paiement, retournez au panier.</p>' : `<p><b>${esc(o.boutique)}</b><br>${esc(o.adresse)}<br>${new Date(o.date + 'T12:00').toLocaleDateString(LANGUE === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${o.heure ? ', ' + esc(o.heure) : ''}</p><p><a class="btn-plan" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('MamaBoon ' + o.adresse)}" target="_blank" rel="noopener">📍 Où nous trouver (Google Maps)</a></p>`}
          ${o.methode === 'boutique' && !o.coursier && !o.payee && !annulee ? (o.titreResto ? '<p>Réglez au retrait, en boutique, en Ticket Restaurant.' + (o.acompte ? ' ' + ({ paye: `Acompte de ${euro(o.acompte.cents / 100)} payé par carte : il vous est remboursé dès que vous réglez au retrait.`, rembourse: `Acompte de ${euro(o.acompte.cents / 100)} remboursé sur votre carte.`, a_rembourser: `Acompte de ${euro(o.acompte.cents / 100)} en cours de remboursement.`, garde: `Commande non retirée : l’acompte de ${euro(o.acompte.cents / 100)} est conservé.` }[o.acompte.statut] || `Acompte de ${euro(o.acompte.cents / 100)} par carte à payer pour confirmer la commande.`) : '') + '</p>' : o.mixte ? `<p class="notranslate" translate="no" data-brut>${mxT('À payer au retrait : ', 'To pay on pickup: ')}${o.mixte.map(p => `${euro(p.cents / 100)} ${{ ticket: mxT('en Ticket Restaurant', 'with Ticket Restaurant'), especes: mxT('en espèces', 'in cash'), carte: mxT('par carte', 'by card') }[p.moyen]}`).join(' + ')}.</p>` : '<p>Réglez au retrait, en boutique.</p>') : ''}
          <ul>${o.lignes.map(l => `<li><span>${l.q} × <span>${esc((produit(l.id) || l).nom)}</span></span><b>${euro(l.cents * l.q / 100)}</b></li>`).join('')}${o.remise ? `<li><span><span>${o.remise.points ? 'Points Club' : o.remise.caisse ? 'Remise' : 'Bonus membre'}</span> ${String(o.remise.pct).replace('.', ',')} %</span><b>−${euro(o.remise.cents / 100)}</b></li>` : ''}${o.remiseGroupe ? `<li><span>${T('Remise de groupe', 'Group discount')}</span><b>−${euro(o.remiseGroupe.cents / 100)}</b></li>` : ''}${o.coursier ? `<li><span>Livraison</span><b>${o.coursier.confirme ? euro(o.frais / 100) : 'à confirmer'}</b></li>` : ''}</ul><p class="total"><span>Total</span><b>${euro(o.total / 100)}</b></p>
          <div class="actions">${ok && !annulee ? '<button class="btn vert" id="imprimer">Imprimer</button>' : '<a class="btn vert" href="panier.html">Panier</a>'}<a class="btn contour-vert" href="index.html">Retour à l’accueil</a></div></div>`;
        window.MBRecu($('.num-retrait'), o); if ($('#imprimer')) $('#imprimer').onclick = () => print();
        if (!ok && !annulee && essais++ < 40) setTimeout(voir, 4000);
      };
      voir();
    }
  };

  async function demarrer() {
    try { const r = await fetch('/api/config', { signal: AbortSignal.timeout(2500) }); if (r.ok) Object.assign(CONFIG, await r.json()); if (CONFIG.zelty) CONFIG.vente = false; } catch { /* shop closed if the server does not answer */ }
    if (params.get('apercu') === '1') try { const r = await fetch('/api/admin/state', { headers: { 'x-mb': '1' }, signal: AbortSignal.timeout(2500) }); if (r.ok) MENUS_APERCU = (await r.json()).menus || null; } catch { /* not logged in: published menus only */ }
    if (apercuCmd && !CONFIG.vente) { apercuFerme = CONFIG.vente = true; if (!CONFIG.methodes.length) CONFIG.methodes = ['stancer', 'boutique']; }
    /* dish pictures: real photos (default) or drawings, chosen in Admin > Menus (owner, 5 Dec 2026); an uploaded photo (below) still wins */
    if (CONFIG.imagesPlats === 'dessins') { MENU_BANH_BAO.photo = ''; MENU_BANH_BAO.boisson = ''; }
    else CARTE.forEach(s => s.plats.forEach(p => { if (!p.photo && PHOTOS_REELLES.includes(p.id)) p.photo = 'assets/carte-photo/' + p.id + '.webp'; }));
    const propre = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? esc(v).replace(/&#39;/g, '’') : v]));
    /* the owner's own sections, after the starters (Admin › Menus › Menu Gourmet) */
    { const i = CARTE.findIndex(s => s.id === 'entrees') + 1; CARTE.splice(i, 0, ...(CONFIG.rubriques || []).filter(r => !CARTE.some(s => s.id === r.id)).map(r => ({ id: r.id, nom: propre(r).nom, vn: '', note: '', plats: [], rubrique: true }))); const N = propre(CONFIG.rubriquesNoms || {}); for (const s of CARTE) if (Object.hasOwn(N, s.id)) s.nom = s.renomme = N[s.id]; }
    /* their order (owner, 1 Jan 2027): moved up or down in Admin › Menus › Menu Gourmet; window.MB_ORDRE sorts any list of sections, nothing moved = the order of always */
    { const O = CONFIG.ordreRubriques || []; window.MB_ORDRE = id => l => l.slice().sort((a, b) => O.indexOf(id(a)) - O.indexOf(id(b))); }
    for (const [id, brut] of Object.entries(CONFIG.produits || {})) {
      const { nomEn, descEn, ...m } = propre(brut), p = produit(id), avant = p && { nom: p.nom, desc: p.desc, format: p.format };
      if (m.rayon === 'trattoria') {
        const cible = CARTE.flatMap(s => s.plats).find(x => x.id === id) || TRAITEUR.find(x => x.id === id) || [MENU_BANH_BAO, AJOUT].find(x => x.id === id);
        if (cible) { cible.prix = m.prix; cible.masque = m.masque; if (m.photo && !(CONFIG.imagesPlats !== 'dessins' && m.photo === 'assets/carte/' + id + '.webp' && PHOTOS_REELLES.includes(id))) cible.photo = m.photo; /* a saved drawing path is not a custom photo */ if (LANGUE === 'en') { if (nomEn) cible.nom = nomEn; if (descEn) cible.desc = descEn; } else { cible.nom = m.nom; cible.desc = m.desc; } const de = CARTE.find(s => s.plats.includes(cible)), vers = CARTE.find(s => s.id === m.sous); if (de && vers && de !== vers) { de.plats.splice(de.plats.indexOf(cible), 1); vers.plats.push(cible); } /* moved to another section in the back office */ }
        else if (m.nouveau) { const z = CARTE.find(x => x.id === m.sous) || CARTE.find(x => x.id === 'aussi'); if (z) z.plats.push({ id, nom: LANGUE === 'en' && nomEn ? nomEn : m.nom, desc: LANGUE === 'en' && descEn ? descEn : m.desc, prix: m.prix, allergenes: '', vegetal: !!m.vegetal, photo: m.photo || '', nouveau: true, masque: m.masque }); } /* a dish created in the back office */
        continue;
      }
      if (!rayon(m.rayon) || !Object.hasOwn(rayon(m.rayon).sous, m.sous)) continue;
      const q = p || { id, dessin: 'sachet', couleur: '#f7c934' };
      Object.assign(q, m);
      if (LANGUE === 'en') { q.nom = nomEn || (avant ? avant.nom : m.nom); q.desc = descEn || (avant ? avant.desc : m.desc); q.format = EN.tr(m.format); q.fr = m.nom + ' ' + m.desc; }
      if (!p) PRODUITS.push(q);
    }
    /* this shop's own prices, on site or click & collect; the server works out every total again */
    { const Z = (CONFIG.tarifs || {})[boutique], P0 = POINT(boutique), md = P0.surPlace && (P0.retrait === false || lire('service', '') === 'place') ? 'place' : 'retrait'; if (Z) { [...CARTE.flatMap(s => s.plats), ...TRAITEUR, MENU_BANH_BAO, AJOUT].forEach(p => { const v = Object.hasOwn(Z, p.id || '') ? Z[p.id] : null; if (!v) return; if (v[md] === null) p.masque = true; else if (Number.isFinite(v[md])) { p.prix = v[md]; p.indispo = false; p.menuSeul = md === 'retrait' && !!v.menus; /* the « unavailable » notes of the catalogue file come from Antibes' old list */ } });
        /* a shop with its own list does not show the dishes that have neither a price nor a line in it */
        if (Object.values(Z).some(v => Number.isFinite(v[md]))) CARTE.flatMap(s => s.plats).forEach(p => { if (!p.prix && !Object.hasOwn(Z, p.id || '')) p.masque = true; }), TRAITEUR.forEach(t => { if (!t.prix && !t.id) t.masque = true; });
        if (P0.surPlace && P0.retrait !== false) document.addEventListener('change', e => { if (e.target.name === 'service') { ecrire('service', e.target.value); if (Object.values(Z).some(v => v.place !== v.retrait)) location.reload(); } }); } }
    for (let i = PRODUITS.length - 1; i >= 0; i--) if (PRODUITS[i].masque) PRODUITS.splice(i, 1);
    CARTE.forEach(s => { s.plats = s.plats.filter(p => !p.masque); });
    for (let i = TRAITEUR.length - 1; i >= 0; i--) if (TRAITEUR[i].masque) TRAITEUR.splice(i, 1);
    { const tous = CARTE.flatMap(s => s.plats);
      TRAITEUR.forEach(t => { const d = tous.find(p => p.id === t.id); if (d) t.prix = d.prix; });
      EXTRAS_NEUFS(CARTE.flatMap(s => s.plats.filter(p => p.nouveau && p.prix && !(CONFIG.fiches || {})[p.id]?.al).map(p => ({ id: p.id, nom: p.nom, sous: s.id }))), CHOIX_MIDI((CONFIG.formulesMidi || {})[boutique], boutique, id => tous.find(p => p.id === id)?.nom || id)); REMISE_EQUIPE = CONFIG.remiseEquipe; calculerMenus(); MENUS_EQUIPE.forEach(m => { if (m.cat && tous.some(p => p.id === m.ids[0] && p.indispo)) m.masque = true; }); { const pm = FORMULES.find(m => m.id); if (pm) pm.nom = MENU_BANH_BAO.nom; /* another restaurant has no « Petit midi » */ } }
    [...CARTE.flatMap(s => s.plats), ...TRAITEUR].forEach(p => { const f = (CONFIG.fiches || {})[p.id]; if (!f) return; p.allergenes = f.a.join(', ') || (f.v ? (LANGUE === 'en' ? 'none of the 14 declared allergens' : 'aucun des 14 allergènes à déclarer') : ''); p.origine = f.o || ''; p.viande = !!f.vi; p.alcool = !!f.al; });
    /* sold only inside the menus: out of the à la carte lists, still found by id (menus, basket, pictures) */
    CARTE.forEach(s => { const l = s.plats.filter(p => p.menuSeul); if (l.length) { HORS_CARTE.push({ id: s.id, nom: s.nom, plats: l }); s.plats = s.plats.filter(p => !p.menuSeul); } }); for (let i = TRAITEUR.length - 1; i >= 0; i--) if (horsCarte(TRAITEUR[i].id)) TRAITEUR.splice(i, 1);
    chargerPanier(); marquerAlcool(panier);
    PRODUITS.forEach(p => { if (Number.isFinite(CONFIG.prix[p.id])) p.prix = CONFIG.prix[p.id]; });
    if (window.MB_V2) await window.MB_V2;
    /* owner, 16 Dec 2026 (drawings): V1's home page has its shop, address, hours, account and sign-up in the green block, not in the header */
    if (document.body.dataset.page === 'trattoria' && !document.body.dataset.vue && !V2() && traiteurOn) document.body.classList.add('v1-accueil');
    cadre();
    lancerApp(); /* owner, 15 Dec 2026: the install offer on V2 and V3 too (their header skips the V1 one) */
    const page = document.body.dataset.page;
    if (V2()) await window.MBV2.lancer({ $, $$, esc, euro, LANGUE, GT, LANGUES, AUTRES, choisirLangue, CONFIG, SOURCE, page, vue: document.body.dataset.vue || '', params, lire, ecrire, sansAccent, produit, vendable, photoPlat, toast, shop, plan, tel, waBoutique, lienCmd, cartes,chercher, fpPorc, fpVege, fpTexte, autresMenus, teteBusiness, filtresCarte, trierPrix, blocTickets, nbCombis, lancerCalcul, calcEquipe, lancerCalcEquipe, budHaut, lancerPret, lancerPretEquipe, majPrets, regimePret, blocRadio, lancerRadio, boutique: () => boutique, panier: () => panier, viderPanier: () => { panier = {}; ecrire('panier', panier); majCompteur(); }, majCompteur, plafonner, MARKET_VISIBLE, MENUS_PERSO, YACHT: YACHT_BIENTOT, LIVREURS, appelOuWa, drapeau });
    if (!(V2() && window.MBV2.prise)) pages[page]();
    /* owner 8 Dec 2026 ("where is my radio ?"): the radio band on every public page, both shops;
       owner 19 Dec 2026 ("have tuner on in all pages"): the cart, order and sign-up pages too (nginx allows the radio there); not the admin */
    if (page !== 'admin' && !(V2() && window.MBV2.prise)) radioEnHaut();
    avisClients();
    /* phones: tap a shortened croisière description to read it all */
    document.addEventListener('click', e => { const d = e.target.closest('.yt-groupe .yt-desc'); if (d) d.classList.toggle('tout'); });
    /* click a dish picture to see it big (owner, 2 Dec 2026) */
    document.addEventListener('click', e => { const im = e.target.closest('.eqm-img img, .yt-slide img'); if (!im) return; e.preventDefault();
      let d = $('#zoom'); if (!d) { d = document.createElement('dialog'); d.id = 'zoom'; d.className = 'zoom'; d.innerHTML = '<button type="button" class="zoom-x" aria-label="Fermer">×</button><img alt=""><p></p>'; document.body.append(d); d.addEventListener('click', () => d.close()); }
      const li = im.closest('li, figure'), nom = li && li.querySelector('.eqm-nom b, figcaption b'); d.querySelector('img').src = im.currentSrc || im.src; d.querySelector('img').alt = nom ? nom.textContent : ''; d.querySelector('p').textContent = nom ? nom.textContent : ''; d.showModal(); });
    /* links that point to another menu's page */
    { const ici = page === 'trattoria' ? (document.body.dataset.vue || 'traiteur') : '', VERS = { tickets: 'business', 'menus-equipe': 'business', 'calc-equipe': 'business', equipe: 'business', yacht: 'croisiere', 'la-carte': 'traiteur', sauts: 'traiteur' }, FIC = { traiteur: 'index.html', business: 'business.html', croisiere: 'croisiere.html' };
      $$('a[href]').forEach(a => { const h = a.getAttribute('href'), m = h.match(/^(?:index\.html)?#([\w-]+)$/); if (!m) return; const v = VERS[m[1]] || (h.startsWith('index.html') ? 'traiteur' : null); if (v) a.setAttribute('href', v === ici ? '#' + m[1] : FIC[v] + '#' + m[1]); }); }
    if (page === 'accueil') pages.boutiques();
    $$('[data-zelty]').forEach(a => { a.href = lienCmd(shop()); });
    $$('[data-tel]').forEach(a => { a.href = tel(); });
    $$('[data-plan]').forEach(a => { a.href = plan(); });
    if (LANGUE === 'en') EN.activer();
    lancerGoogle();
    document.body.classList.add('pret');
    cadrer(); addEventListener('resize', cadrer); document.fonts.ready.then(cadrer); new ResizeObserver(cadrer).observe($('#menu>ul'));
  }
  /* Shift + A opens the admin page (never while typing) */
  document.addEventListener('keydown', e => {
    if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.key.toLowerCase() !== 'a' || document.documentElement.dataset.borne) return;
    const t = e.target; if (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
    e.preventDefault(); location.href = 'admin.html';
  });
  /* phones and tablets (owner, 4 Dec 2026: "hot key to access admin on mobile phone, like tap the MamaBoon logo 3 times"):
     3 quick taps on the header logo (less than 0.7 s apart) open the admin page. One tap still opens the home page, after a short wait
     (0.5 s) to see whether more taps follow. Mouse users keep the instant logo link and Shift + A. */
  { let n = 0, minut = 0;
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('header a.logo'); if (!a || !matchMedia('(hover: none) and (pointer: coarse)').matches || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); n++; clearTimeout(minut);
      if (n >= 3) { n = 0; location.href = 'admin.html'; return; }
      minut = setTimeout(() => { const k = n; n = 0; if (k) location.href = a.href; }, n === 1 ? 500 : 700);
    }, true); }
  /* ── audience, without cookies: pages, clicks for the heatmap, active time and scroll depth. Never in a frame or for robots. ── */
  (function suivi() {
    if (window.self !== window.top || navigator.webdriver /* automatic tests */ || /bot|crawl|spider|headless/i.test(navigator.userAgent) || location.protocol === 'file:') return;
    const nouveau = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    let sid = ''; try { sid = sessionStorage.getItem('mbg-sid') || ''; if (!/^[a-z0-9]{8,32}$/.test(sid)) { sid = nouveau(); sessionStorage.setItem('mbg-sid', sid); } } catch { sid = nouveau(); }
    const chemin = location.pathname === '/' ? '/index.html' : location.pathname, file = [], page = { dur: 0, dep: 0, sale: false }; let actif = Date.now();
    const envoyer = () => { if (!file.length) return; const c = JSON.stringify({ sid, w: innerWidth, src: SOURCE, lg: navigator.language || '', tz: (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })(), ev: file.splice(0, 100) }); try { if (navigator.sendBeacon && navigator.sendBeacon('/api/suivi', new Blob([c], { type: 'text/plain' }))) return; } catch { /* fetch below */ } fetch('/api/suivi', { method: 'POST', body: c, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {}); };
    const bilan = () => { if (page.sale) { page.sale = false; file.push({ t: 'stat', path: chemin, dur: page.dur, dep: page.dep }); } };
    const profondeur = () => { const d = Math.min(100, Math.round((scrollY + innerHeight) / Math.max(1, document.documentElement.scrollHeight) * 100)); if (d > page.dep) { page.dep = d; page.sale = true; } };
    const css = el => { const p = []; let n = el; while (n && n !== document.body && n !== document.documentElement) { if (n.id && /^[A-Za-z][\w-]*$/.test(n.id)) { p.unshift('#' + n.id); return p.join('>'); } const par = n.parentElement; if (!par || p.length >= 25) return ''; const memes = [...par.children].filter(x => x.tagName === n.tagName); p.unshift(n.tagName.toLowerCase() + (memes.length > 1 ? `:nth-of-type(${memes.indexOf(n) + 1})` : '')); n = par; } p.unshift('body'); return p.join('>'); };
    addEventListener('scroll', () => { actif = Date.now(); profondeur(); }, { passive: true });
    ['mousemove', 'keydown', 'touchstart', 'wheel'].forEach(n => addEventListener(n, () => { actif = Date.now(); }, { passive: true }));
    document.addEventListener('click', e => {
      actif = Date.now(); const t = e.target instanceof Element ? e.target : null; if (!t) return;
      const el = t.closest('svg') || t, r = el.getBoundingClientRect(), a = t.closest('a,button,summary'), u = v => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
      let href = ''; if (a && a.href) { try { const x = new URL(a.href, location.href); href = x.host === location.host ? x.pathname + x.search + x.hash : x.host + x.pathname; } catch { /* none */ } }
      file.push({ t: 'click', path: chemin, x: Math.round(e.pageX), y: Math.round(e.pageY), sel: css(el), ox: u((e.clientX - r.left) / r.width), oy: u((e.clientY - r.top) / r.height), lab: a ? (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '', href: href.slice(0, 160) });
      if (a && a.tagName === 'A') { bilan(); envoyer(); }
    }, { capture: true, passive: true });
    setInterval(() => { if (document.visibilityState !== 'visible' || Date.now() - actif > 60000) return; page.dur++; page.sale = true; profondeur(); }, 1000);
    setInterval(() => { bilan(); envoyer(); }, 20000);
    const quitter = () => { bilan(); envoyer(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') quitter(); }); addEventListener('pagehide', quitter);
    file.push({ t: 'view', path: chemin }); envoyer();
  })();
  demarrer();
})();
