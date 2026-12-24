/* The page behind an invitation link (/g/…). Opening it joins nothing: only the button does. No other script runs here. */
(() => {
  const z = document.getElementById('z'), jeton = location.pathname.split('/')[2] || ''; history.replaceState(null, '', '/g/'); /* the secret leaves the address bar at once */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), api = async (p, b) => { const r = await fetch(p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: JSON.stringify(b) }), o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.erreur || 'Réessayez dans un instant.'); return o; };
  const h = x => x.replace(':', ' h '), jour = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), menu = '/index.html#la-carte';
  const entrer = b => { try { localStorage.setItem('mbg-boutique', JSON.stringify(b)); localStorage.setItem('mbg-v2-mode', JSON.stringify('groupe')); } catch { /* blocked */ } location.replace('/index.html?groupe=1#la-carte'); };
  /* the same key if the button is tapped twice or the connection drops: one place in the group */
  const cle = [...crypto.getRandomValues(new Uint8Array(32))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  const ouvrir = async () => {
    try {
      const g = await api('/api/g/lien', { t: jeton }), P1 = g.type === 'GROUP_PICKUP', eur = c => (c / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €', promo = g.offre ? `<p><b>Dès ${eur(g.offre.seuil)} de produits à plusieurs, chacun profite de ${String(g.offre.bps / 100).replace('.', ',')} % de remise.</b></p>` : '', quand = `<p class="quand"><b>${P1 ? 'Retrait' : 'Livraison'} · ${esc(jour(g.date))} · ${esc(h(g.heure))}</b><span>MamaBoon ${esc(g.boutiqueNom)}</span></p>`;
      if (g.deja) { z.innerHTML = `<h2>${esc(g.nom)}</h2>${quand}<p>Vous êtes déjà dans ce groupe.</p><button type="button" id="ok">Choisir mes plats</button>`; document.getElementById('ok').onclick = async e => { e.target.disabled = true; await api('/api/g/rejoindre', { t: jeton, prenom: '-' }).catch(() => {}); entrer(g.boutique); }; return; }
      if (!g.ouvert || g.complet) { z.innerHTML = `<h2>${g.complet && g.ouvert ? 'Ce groupe est complet' : 'Les commandes sont closes pour ce déjeuner'}</h2>${quand}<a class="b" href="${menu}">Commander seul</a><a href="/index.html?groupe=creer#la-carte">Voir le prochain créneau</a>`; return; }
      let prenom = ''; try { prenom = (JSON.parse(localStorage.getItem('mbg-v2-moi') || '{}').nom || '').split(' ')[0]; } catch { /* none */ }
      z.innerHTML = `<h2>${esc(g.nom)}</h2><p class="code">${esc(g.code)} · ${g.n}/${g.max} participants</p>${quand}<p>Commandez avant <b>${esc(new Date(g.cloture).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).replace(':', ' h '))}</b>. ${P1 ? 'Une personne récupère tous les repas. Vous pouvez aussi vous faire livrer à votre adresse.' : 'Nous livrons tous les sachets au même endroit. Vous payez seulement vos plats et votre part de la livraison.'}</p>${promo}<form><label>Votre prénom<input name="prenom" maxlength="40" autocomplete="given-name" required value="${esc(prenom)}"></label><p class="non" role="alert"></p><button>Rejoindre et choisir mes plats</button></form>${g.prive ? '<p>L’organisateur doit accepter votre demande.</p>' : ''}`;
      z.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true; try { await api('/api/g/rejoindre', { t: jeton, prenom: f.prenom.value.trim(), cle }); entrer(g.boutique); } catch (x) { f.querySelector('.non').textContent = x.message; b.disabled = false; } };
    } catch (x) { z.innerHTML = `<h2>Invitation indisponible</h2><p>${esc(x.message)}</p><a class="b" href="${menu}">Voir la carte</a>`; }
  };
  ouvrir();
})();
