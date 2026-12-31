// node essais/remplir.mjs <results folder> <blank plan.html> <filled plan.html> <build>: writes the results of essais/plan-*.mjs into the owner's test plan.
// Pass only when every condition was seen; a device or an account missing = Blocked; nothing run = Not run, with the reason.
import fs from 'node:fs'; import path from 'node:path';
const [DOS, VIDE, SORTIE, BUILD] = process.argv.slice(2), SITES = { sophia: 'Sophia Antipolis', antibes: 'Antibes' }, h = fs.readFileSync(VIDE, 'utf8'), TESTS = JSON.parse(h.split('\n').find(l => l.startsWith('const tests=')).replace(/^const tests=/, '').replace(/(\}\]),features=.*$|;\s*$/s, '$1'));
const PAS = fs.existsSync(DOS + '/pas-fait.json') ? JSON.parse(fs.readFileSync(DOS + '/pas-fait.json')) : {}, records = {}, n = {}, notes = [];
for (const [b, site] of Object.entries(SITES)) {
  const R = {}; for (const f of fs.readdirSync(DOS).filter(f => f.startsWith('plan-') && f.endsWith(`-${b}.json`)).sort()) for (const [id, x] of Object.entries(JSON.parse(fs.readFileSync(path.join(DOS, f))))) (R[id] ||= []).push({ ...x, f, le: fs.statSync(path.join(DOS, f)).mtime });
  for (const t of TESTS) { const L = R[t.id] || [], C = L.flatMap(x => x.C), ko = C.filter(c => !c.ok), manque = PAS[t.id] || L.map(x => x.bloque).filter(Boolean).join(' '), mot = L.map(x => x.note).filter(Boolean).join(' '), r = { status: 'Not run' };
    if (ko.length) r.status = 'Fail'; else if (PAS[t.id] && !L.length) r.status = 'Not run'; else if (/NOT ONE RUN/.test(manque)) r.status = 'Not run'; else if (manque) r.status = 'Blocked'; else if (C.length) r.status = 'Pass';
    if (L.length) { r.tester = 'Claude (Jeff), automatic run'; r.date = L.at(-1).le.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); }
    r.note = [manque && (r.status === 'Not run' ? 'Not done: ' : 'Missing: ') + manque, C.length && `Seen on a test copy with made-up customers: ${C.filter(c => c.ok).map(c => c.nom).join('; ')}.`, mot].filter(Boolean).join(' ').slice(0, 1800); if (!r.note) r.note = 'Not run yet.';
    if (ko.length) r.defect = ko.map(c => `${c.nom} (read: ${String(c.lu).slice(0, 200)})`).join('; ').slice(0, 900);
    if (t.id === 'T07A') r.defect = 'Found during this run and fixed: when the paired drink was not on sale, the kiosk suggested no drink at all.';
    records[`${site}-${t.id}`] = r; n[r.status] = (n[r.status] || 0) + 1; if (r.status !== 'Pass') notes.push(`${site} ${t.id} ${r.status}: ${(r.defect || r.note).slice(0, 160)}`); } }
const db = { build: BUILD, env: 'Test copy on a PC: own data, made-up customers, pretend PayGreen, e-mails kept in a folder. The 3.50 tea of the plan is played by the mineral water at 3.50', records }, avant = '<script type="application/json" id="snapshot">';
const i = h.indexOf(avant), j = h.indexOf('</script>', i); if (i < 0) throw new Error('no place for the results'); fs.writeFileSync(SORTIE, h.slice(0, i + avant.length) + JSON.stringify(db).replace(/</g, '\\u003c') + h.slice(j));
console.log(TESTS.length, 'checks x', Object.keys(SITES).length, JSON.stringify(n)); console.log(notes.join('\n'));
