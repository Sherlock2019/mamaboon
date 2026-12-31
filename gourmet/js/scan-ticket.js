/* Counter app: « Scanner QR » (owner, 30 Dec 2026: « the pos app can read and confirm its status, and get it paid »).
   Reads the QR code of the customer's receipt (js/ticket.js) with the tablet's camera, from the customer's phone or from the saved picture of the ticket.
   The picture never leaves the tablet: js/jsqr.js reads it here. The server then checks the code (POST /api/cuisine/scan): only its order number AND its secret key open the order.
   Without a camera: the ticket's number typed by hand, or a picture of the ticket. */
window.MBScan = (() => {
  const { $, esc, lire, garder, api, dialogue } = window.MB, CARTE = /^MBC-[A-Z2-9]{8}$/, CODE = /[?&]id=(MB-[A-Z0-9-]{6,24})&k=([\w-]{16,64})(?:&|$)/;
  let flux = null, tour = 0, session = 0;
  const lecteur = () => window.jsQR ? Promise.resolve() : new Promise((ok, non) => { const s = document.createElement('script'); s.src = '/js/jsqr.js'; s.onload = ok; s.onerror = () => { s.remove(); non(new Error('Lecteur non chargé. Vérifiez le Wi-Fi.')); }; document.head.append(s); });
  const arreter = () => { session++; clearTimeout(tour); flux?.getTracks().forEach(t => t.stop()); flux = null; };
  /** the text of the QR code in a picture or a video, or '' */
  function decoder(img, l, h, max = 900) { const e = Math.min(1, max / Math.max(l, h)), c = document.createElement('canvas'); c.width = Math.round(l * e); c.height = Math.round(h * e); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height); return window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || ''; }
  const probleme = e => /NotAllowed|Security/.test(e?.name) ? window.MBNatif && JSON.parse(window.MBNatif.etat()).version < 4 ? 'Cette version de l’appli n’a pas accès à la caméra : installez la nouvelle appli Caisse (administration, « Applis »).' : 'La caméra est bloquée. Autorisez-la pour cette appli dans les réglages de la tablette.' : 'Pas de caméra sur cet appareil.';
  /** trouver(order, checked): called with the order; numero(text): the open order with this number, or null; perdu(error): true when it handled the error (signed out) */
  /** carte(q): reads a MamaBoon Club card instead of a ticket, { code } from the QR or { tel } typed; it throws the message to show */
  function ouvrir({ trouver, numero, perdu, carte }) {
    arreter(); const moi = session; let occupe = false, dernier = '';
    const d = dialogue(`<div class="sc"><h2>${carte ? 'Carte MamaBoon Club' : 'Scanner un ticket'}</h2><div class="sc-v"><video id="sc-v" playsinline muted></video><i></i></div><p id="sc-m" role="status">${carte ? 'Placez la carte du client devant la caméra.' : 'Placez le QR code du client devant la caméra.'}</p>
      <form id="sc-f">${carte ? '<label>Ou le téléphone du client<input name="n" type="tel" autocomplete="off" maxlength="20" placeholder="06 12 34 56 78"></label><button class="b plein">Chercher</button>' : '<label>Ou le numéro du ticket<input name="n" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="S003"></label><button class="b plein">Ouvrir</button>'}</form>
      <div class="fin"><button type="button" class="b contour" id="sc-c" hidden>Changer de caméra</button>${window.MBNatif ? '' : '<label class="b contour sc-p">Lire une photo<input type="file" id="sc-p" accept="image/*"></label>'}<button type="button" class="b contour" data-fermer>Fermer</button></div></div>`);
    const dire = (t, ko) => { const m = $('#sc-m'); if (m) { m.textContent = t; m.className = ko ? 'ko' : ''; } }, vivant = () => moi === session && !!$('#sc-v'); const clos = () => { if (d.open) return; /* closed, then opened again at once: the late event must not stop the new camera */ d.removeEventListener('close', clos); if (moi === session) arreter(); }; d.addEventListener('close', clos);
    const lireCarte = async q => { occupe = true; dire('Vérification…'); try { await carte(q); navigator.vibrate?.(80); return; } catch (e) { if (e.code === 401) { arreter(); perdu(e); return; } dernier = e.code && q.code ? q.code : ''; dire(e.message, true); if (!e.code) await new Promise(r => setTimeout(r, 2000)); } occupe = false; };
    async function lu(texte) {
      if (occupe || !texte || texte === dernier) return; if (carte) { if (CARTE.test(texte)) return lireCarte({ code: texte }); dernier = texte; return dire('Ce QR code n’est pas une carte MamaBoon Club.', true); }
      if (CARTE.test(texte)) { dernier = texte; return dire('C’est une carte du Club. Lisez-la depuis le panier, avec « Carte MamaBoon Club ».', true); } const m = CODE.exec(texte); if (!m) { dernier = texte; return dire('Ce QR code n’est pas un ticket MamaBoon.', true); }
      occupe = true; dire('Vérification…'); try { const o = await api('scan', { id: m[1], k: m[2] }); if (!vivant()) return; arreter(); navigator.vibrate?.(80); trouver(o, true); }
      catch (e) { if (e.code === 401) { arreter(); perdu(e); return; } dernier = e.code ? texte : ''; dire(e.message, true); if (!e.code) await new Promise(r => setTimeout(r, 2000)); } occupe = false; }
    async function demarrer(face) {
      flux?.getTracks().forEach(t => t.stop()); clearTimeout(tour);
      try { await lecteur(); if (!navigator.mediaDevices?.getUserMedia) throw new Error('camera'); const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: face }, width: { ideal: 1280 }, height: { ideal: 720 } } }); if (!vivant()) return f.getTracks().forEach(t => t.stop());
        flux = f; const v = $('#sc-v'); v.srcObject = f; v.classList.toggle('sc-miroir', face === 'user'); await v.play().catch(() => { /* starts with the first picture */ }); navigator.mediaDevices.enumerateDevices().then(l => { const b = $('#sc-c'); if (b) b.hidden = l.filter(x => x.kind === 'videoinput').length < 2; }).catch(() => {});
        let n = 0; const voir = () => { if (!vivant()) return; if (v.videoWidth) lu(decoder(v, v.videoWidth, v.videoHeight, n++ % 2 ? 1280 : 900)); /* one picture out of two at full size: shrunk to 900, about 1 small code in 20 cannot be read (measured on 300 codes, 31 Dec 2026) */ tour = setTimeout(voir, 160); }; voir(); }
      catch (e) { if (vivant()) { $('.sc-v').hidden = true; dire(/Lecteur/.test(e.message) ? e.message : probleme(e) + (carte ? ' Tapez le téléphone du client.' : ' Tapez le numéro du ticket.'), true); } } }
    let face = lire('camera') === 'user' ? 'user' : 'environment'; demarrer(face); $('#sc-c').onclick = () => { face = face === 'user' ? 'environment' : 'user'; garder('camera', face); demarrer(face); };
    $('#sc-f').onsubmit = e => { e.preventDefault(); if (carte) { const t = e.target.n.value.trim(); return occupe ? undefined : t ? void lireCarte({ tel: t }) : dire('Tapez le téléphone du client.', true); } const n = e.target.n.value.trim().toUpperCase(), o = n && numero(n); if (!o) return dire(n ? `Pas de commande ouverte avec le numéro ${n}.` : 'Tapez le numéro du ticket.', true); arreter(); trouver(o, false); };
    if ($('#sc-p')) $('#sc-p').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await lecteur(); const i = await createImageBitmap(f); let t = ''; for (const m of [900, 1600, 500]) if ((t = decoder(i, i.width, i.height, m))) break; dernier = ''; t ? lu(t) : dire('Aucun QR code lisible sur cette photo.', true); } catch (x) { dire(/Lecteur/.test(x.message) ? x.message : 'Photo illisible.', true); } };
  }
  /** what the cashier must know first, on top of the order */
  const bandeau = (o, verifie, boutons = '') => { const p = o.paiement.etat, fini = o.etape === 'annulee' ? 'ko' : o.etape === 'remise' ? 'fait' : p === 'payee' || p === 'facture' ? 'ok' : 'du', euro = window.MB.euro;
    return `<p class="sc-etat ${fini}"><span>${verifie ? 'Ticket vérifié' : 'Ticket'}</span><b data-brut>${esc(o.num || '')}</b><strong>${o.etape === 'annulee' ? 'Commande annulée' : o.etape === 'remise' ? 'Déjà remise au client' : p === 'payee' ? 'Payée' : p === 'facture' ? 'Sur facture' : `À payer : ${euro(o.total)}`}</strong><em>${window.MB.etat(o)}</em>${boutons}</p>`; };
  return { ouvrir, bandeau, decoder, lecteur };
})();
