/* Code 128 barcode, sets B and C (owner, 30 Dec 2026: the bottom of the ticket). Used by js/ticket.js in the browser and by server/impression.mjs for the paper.
   MBCode128.barres(text) → { n: width in modules, b: [[x, width]…] } without the quiet zone (10 modules on each side); MBCode128.epson(text) → the bytes after « GS k 73 n ». */
globalThis.MBCode128 = (() => {
  const T = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  /* pieces: runs of 4 digits or more go two by two (set C), everything else letter by letter (set B) */
  const bouts = t => (String(t).match(/(?:\d\d){2,}|(?:(?!\d{4})[\x20-\x7e])+/g) || []).map(x => /^\d{4,}$/.test(x) ? ['C', x.match(/\d\d/g).map(Number)] : ['B', [...x].map(c => c.charCodeAt(0) - 32)]);
  const barres = t => { const l = bouts(t); if (!l.length) return { n: 0, b: [] }; const v = [l[0][0] === 'C' ? 105 : 104]; l.forEach(([k, x], i) => { if (i) v.push(k === 'C' ? 99 : 100); v.push(...x); }); v.push(v.reduce((s, x, i) => s + x * (i || 1), 0) % 103, 106);
    const b = []; let n = 0; for (const x of v) [...T[x]].forEach((w, i) => { if (i % 2 === 0) b.push([n, +w]); n += +w; }); return { n, b }; };
  const epson = t => bouts(t).flatMap(([k, x]) => [123, k.charCodeAt(0), ...(k === 'C' ? x : x.map(c => c + 32))]);
  return { barres, epson, T };
})();
