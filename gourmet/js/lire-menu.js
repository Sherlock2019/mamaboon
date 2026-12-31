/* Reads a menu from a PDF, Word (.docx) or text file, in the browser: the file is never sent (owner, 31 Dec 2026: « add upload menu pdf or word doc »).
   Returns text in the shape lireMenu (server/solution.mjs) knows: one dish per line, its price at the end.
   js/pdfjs = PDF.js 6.1.200, Mozilla, Apache 2.0 licence, unchanged; loaded only when a PDF is chosen. */
const PRIX = /^(?:€\s*)?\d{1,3}(?:[.,]\d{1,2})?\s*(?:€|eur|euros?)?$/i, FIN = /[\s.…:_–—-](?:€\s*)?\d{1,3}(?:[.,]\d{1,2})?\s*(?:€|eur|euros?)?$/i;
const net = s => s.normalize('NFC').replace(/[\u00a0\u2000-\u200a\u202f]/g, ' ').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u00ad\u200b-\u200f\ufeff]/g, '').replace(/(?:\s?[.…·_]){3,}\s*/g, ' ').replace(/[ \t]+/g, ' ').trim();

/** A price alone on its line belongs to the dish above it, even with a description in between. */
export function ranger(lignes) {
  const S = [];
  for (const brut of lignes) { const l = net(brut); if (!l) { continue; }
    if (PRIX.test(l) && S.length) { let i = S.length - 1; while (i > 0 && /^[(*•\p{Ll}-]/u.test(S[i]) && !FIN.test(S[i])) i--; if (!FIN.test(' ' + S[i])) { S[i] += ' ' + l; continue; } }
    S.push(l); }
  return S.join('\n');
}

/** One PDF page: pieces of text with their place → lines in reading order, prices back on their dish, two columns read one after the other. */
export function lignesPage(M, largeur) {
  const T = M.filter(m => m.s.trim()).sort((a, b) => b.y - a.y || a.x - b.x), rangs = [];
  for (const m of T) { const r = rangs.find(r => Math.abs(r.y - m.y) < Math.min(r.h, m.h) * .45); if (r) r.l.push(m); else rangs.push({ y: m.y, h: m.h, l: [m] }); }
  let S = [];
  for (const r of rangs) { let c = null; const R = [];
    for (const m of r.l.sort((a, b) => a.x - b.x)) { const e = c ? m.x - c.x2 : 0;
      if (c && e < Math.max(c.h, m.h) * 1.4) { c.s += (e > Math.max(c.h, m.h) * .16 && !/\s$/.test(c.s) && !/^\s/.test(m.s) ? ' ' : '') + m.s; c.x2 = Math.max(c.x2, m.x + m.w); } else { c = { s: m.s, x: m.x, x2: m.x + m.w, y: r.y, h: m.h }; R.push(c); } }
    /* « Bo bun ........ 12,50 »: the dots and the price go back to the piece on their left */
    const J = []; for (const s of R) { const av = J.at(-1), t = net(s.s); if (av && (PRIX.test(t) || /^[\s.…·_-]+(?:\d.*)?$/.test(s.s)) ) { av.s += ' ' + s.s; av.x2 = s.x2; } else J.push(s); } S.push(...J); }
  S = S.filter(s => net(s.s));
  /* the empty strip between two columns: the place that the fewest lines cross, with enough text on both sides */
  let coupe = 0, moins = Infinity; for (let x = largeur * .3; x <= largeur * .7; x += largeur / 100) { const cr = S.filter(s => s.x < x && s.x2 > x).length, g = S.filter(s => s.x2 <= x).length, d = S.filter(s => s.x >= x).length; if (g >= 3 && d >= 3 && cr <= S.length * .2 && (cr < moins || (cr === moins && Math.abs(x - largeur / 2) < Math.abs(coupe - largeur / 2)))) { moins = cr; coupe = x; } }
  if (!coupe) return S.map(s => s.s);
  const L = []; let g = [], d = []; const vider = () => { L.push(...g, ...d); g = []; d = []; };
  for (const s of S) if (s.x < coupe && s.x2 > coupe) { vider(); L.push(s.s); } else (s.x < coupe ? g : d).push(s.s);
  vider(); return L;
}

async function pdf(buf) {
  const P = await import('./pdfjs/pdf.min.js'); P.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.js', import.meta.url).href;
  let D; const tache = P.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useWasm: false, useSystemFonts: true, disableFontFace: true, verbosity: 0 });
  try { D = await tache.promise; } catch (e) { throw new Error(e?.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe.' : 'Ce PDF est illisible.'); }
  try { if (D.numPages > 40) throw new Error('Ce PDF a trop de pages : 40 au maximum.'); const L = [];
    for (let i = 1; i <= D.numPages; i++) { const p = await D.getPage(i), v = p.getViewport({ scale: 1 }), c = await p.getTextContent();
      L.push(...lignesPage(c.items.filter(t => t.str).map(t => { const [a, b, , , x, y] = t.transform, [X, Y] = v.convertToViewportPoint(x, y); return { s: t.str, x: X, y: -Y, w: t.width, h: Math.hypot(a, b) || t.height || 10 }; }), v.width)); }
    if (!L.some(l => /\p{L}{2}/u.test(l))) throw new Error('Ce PDF est une photo du menu : il ne contient pas de texte. Copiez le menu à la main.');
    return L; } finally { tache.destroy(); }
}

async function word(buf) {
  const KO = new Error('Ce fichier Word est illisible.'), v = new DataView(buf), u = new Uint8Array(buf); let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw KO;
  let p = v.getUint32(e + 16, true), xml = ''; const n = v.getUint16(e + 10, true);
  try { for (let k = 0; k < n; k++) { const ln = v.getUint16(p + 28, true);
    if (new TextDecoder().decode(u.subarray(p + 46, p + 46 + ln)) === 'word/document.xml') { const o = v.getUint32(p + 42, true), d = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), b = u.subarray(d, d + v.getUint32(p + 20, true)); if (v.getUint32(p + 24, true) > 30e6) throw KO;
      xml = v.getUint16(p + 10, true) ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(b); break; }
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); } } catch { throw KO; }
  const corps = new DOMParser().parseFromString(xml || '<x/>', 'application/xml').getElementsByTagName('w:body')[0]; if (!corps) throw KO;
  const L = [];
  const para = P => { let s = ''; const bulles = []; (function va(N) { for (const c of N.children) { const t = c.localName; if (t === 'Fallback' || t === 'del') continue; if (t === 'txbxContent') bulles.push(c); else if (t === 't') s += c.textContent; else if (t === 'tab' && c.parentNode.localName === 'r') s += ' \t '; else if (t === 'br' || t === 'cr') s += '\n'; else if (t === 'noBreakHyphen') s += '-'; else va(c); } })(P); return [...s.split('\n'), ...bulles.flatMap(bloc)]; };
  const bloc = N => { const R = []; for (const c of N.children) { const t = c.localName; if (t === 'p') R.push(...para(c)); else if (t === 'tbl') R.push(...table(c)); else if (t === 'sdt' || t === 'sdtContent' || t === 'ins' || t === 'customXml' || t === 'AlternateContent' || t === 'Choice') R.push(...bloc(c)); } return R; };
  const table = N => [...N.children].filter(c => c.localName === 'tr').flatMap(tr => { const C = [...tr.children].filter(c => c.localName === 'tc').map(c => bloc(c).filter(l => l.trim())).filter(c => c.length); if (!C.length) return [];
    const der = C.at(-1); if (C.length > 1 && C.every(c => c.length === 1)) return C.slice(1).every(c => PRIX.test(net(c[0]))) || !C.some((c, i) => i < C.length - 1 && FIN.test(c[0])) ? [C.map(c => c[0]).join(' ')] : C.map(c => c[0]); /* one dish per row */
    if (C.length === 2 && der.every(l => PRIX.test(net(l)))) { if (der.length === 1) return [C[0][0] + ' ' + der[0], ...C[0].slice(1)]; if (der.length === C[0].length) return C[0].map((l, i) => l + ' ' + der[i]); }
    return C.flat(); }); /* one column of the menu per cell */
  L.push(...bloc(corps)); if (!L.some(l => l.trim())) throw new Error('Ce fichier Word ne contient pas de texte.'); return L;
}

export async function lireFichierMenu(f) {
  if (f.size > 20e6) throw new Error('Fichier trop lourd : 20 Mo au maximum.');
  const buf = await f.arrayBuffer(), u = new Uint8Array(buf), debut = String.fromCharCode(...u.subarray(0, 1024));
  if (debut.includes('%PDF-')) return ranger(await pdf(buf));
  if (debut.startsWith('PK')) return ranger(await word(buf));
  if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('Ancien format Word (.doc) : dans Word, « Enregistrer sous », choisissez .docx, puis réessayez.');
  if (/\.txt$/i.test(f.name)) { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); } return ranger(t.split(/\r?\n/)); }
  throw new Error('Choisissez un PDF ou un fichier Word (.docx).');
}
