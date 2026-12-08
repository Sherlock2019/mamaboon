#!/usr/bin/env node
// Mirror the MamaBoon data files into PostgreSQL (schema: db/schema.sql) and build the RAG text passages.
// The JSON files stay the master copy; this only READS them. One transaction per run: all or nothing.
// Secrets (payment keys, password hashes, order access tokens) are never copied.
//   MB_DATA=/var/lib/mamaboon MB_CATALOGUE=/opt/mamaboon/slot-8993/catalogue.js node db/sync-pg.mjs
// psql connection: the usual PG* variables (default: local socket, database "mamaboon", current OS user).
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';

const DATA = process.env.MB_DATA || '/var/lib/mamaboon';
const CAT = process.env.MB_CATALOGUE || new URL('../gourmet/js/catalogue.js', import.meta.url).pathname;
const t0 = Date.now();
const lire = f => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Error(f + ': ' + e.message); } };

/* ---- secrets out: whole branches + any key that looks like a secret ---- */
const SECRET_BRANCH = new Set(['keys', 'admin', 'utilisateurs', 'jeton']);
const SECRET_KEY = /(secret|token|apikey|api_key|password|motdepasse|mdp|hash|salt|privatekey|private_key|jeton|cle|clé)$/i;
const propre = o => Array.isArray(o) ? o.map(propre) : o && typeof o === 'object'
  ? Object.fromEntries(Object.entries(o).filter(([k]) => !SECRET_BRANCH.has(k) && !SECRET_KEY.test(k)).map(([k, v]) => [k, propre(v)])) : o;

/* ---- read everything ---- */
const gestion = lire('gestion.json') || {}, settings = propre(lire('settings.json') || {}), ventes = lire('ventes.json'), abonnes = lire('abonnes.json');
const ordersDir = path.join(DATA, 'orders');
const orders = (fs.existsSync(ordersDir) ? fs.readdirSync(ordersDir) : []).filter(f => /^[\w-]+\.json$/.test(f))
  .map(f => { try { return propre(JSON.parse(fs.readFileSync(path.join(ordersDir, f), 'utf8'))); } catch { return null; } }).filter(o => o && o.id);
const visits = []; const sd = path.join(DATA, 'suivi');
if (fs.existsSync(sd)) for (const f of fs.readdirSync(sd).filter(f => f.endsWith('.jsonl')))
  fs.readFileSync(path.join(sd, f), 'utf8').split('\n').forEach((l, n) => { if (!l.trim()) return; try { visits.push([f, n + 1, JSON.parse(l)]); } catch {} });
const C = vm.runInNewContext(fs.readFileSync(CAT, 'utf8') + ';({PRODUITS,BOUTIQUES,PLATS:PLATS_VENTE(),CARTE,MENUS_EQUIPE,FR:typeof FRANCHISE_DEF!=="undefined"?FRANCHISE_DEF:{}})', {}, { timeout: 3000 });

/* ---- RAG passages (no personal data) ---- */
const docs = [];
const eur = n => (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' €';
const net = s => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/[#*!_>\[\]]+/g, ' ').replace(/\s+/g, ' ').trim();
const doc = (source, ref, title, content, metadata = {}) => { content = net(content); if (!content) return;
  // long texts: passages of ~1200 characters cut at sentence ends
  const parts = []; let cur = '';
  for (const s of content.split(/(?<=[.!?])\s+/)) { if ((cur + ' ' + s).length > 1200 && cur) { parts.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s; }
  if (cur) parts.push(cur);
  parts.forEach((p, i) => docs.push({ source, ref: parts.length > 1 ? `${ref}#${i + 1}` : ref, title, content: p, metadata })); };
const G = k => Array.isArray(gestion[k]) ? gestion[k] : [];
const ingNom = Object.fromEntries([...G('ingredients'), ...G('preparations')].map(i => [i.id, i]));
for (const [id, b] of Object.entries(C.BOUTIQUES || {})) doc('boutique', id, `Boutique MamaBoon ${b.nom || id}`, Object.entries(b).filter(([, v]) => typeof v === 'string' || typeof v === 'number').map(([k, v]) => `${k} : ${v}`).join('. '), { shop: id });
for (const s of C.CARTE || []) for (const p of s.plats || []) doc('menu', p.id, `${p.nom} (${s.nom})`, `Plat de la carte MamaBoon, rubrique ${s.nom}. ${p.nom}${p.vn ? ` (${p.vn})` : ''}. Prix ${eur(p.prix)}. ${p.desc || ''}${p.allergenes ? ` Allergènes : ${p.allergenes}.` : ''}${p.vegetal ? ' Végétarien.' : ''}${p.indispo ? ' Actuellement indisponible.' : ''}`, { section: s.id, price: p.prix });
for (const p of C.PLATS || []) if (!docs.some(d => d.ref === p.id)) doc('plat', p.id, p.nom, `Plat MamaBoon : ${p.nom}${p.vn ? ` (${p.vn})` : ''}. ${p.format || ''}. Prix ${eur(p.prix)}. ${p.desc || ''}`, { price: p.prix, rayon: p.rayon });
for (const p of C.PRODUITS || []) doc('epicerie', p.id, p.nom, `Produit d’épicerie MamaBoon : ${p.nom}${p.vn ? ` (${p.vn})` : ''}, ${p.format || ''}, ${eur(p.prix)}. ${p.desc || ''}${p.vegetal ? ' Végétal.' : ''}`, { price: p.prix, rayon: p.rayon });
for (const m of C.MENUS_EQUIPE || []) if (!m.masque) doc('menu-equipe', m.id, m.nom, `Menu équipe Boon Business : ${m.nom}, formule ${m.formule}, ${eur(m.prix)} par personne.`, { price: m.prix });
for (const r of G('recettes')) doc('recette', r.id, `Recette ${r.nom}`, `Recette de ${r.nom}. Prix de vente ${eur(r.prix)}. Fournée de ${r.lot || '?'} portions. Ingrédients pour une fournée : ${(r.lignes || []).map(([i, q]) => `${q} ${ingNom[i]?.unite || ''} ${ingNom[i]?.nom || i}`).join(', ')}. Conservation ${r.conservation || '?'} jour(s). Travail ${r.minutes || 0} min, attente ${r.attente || 0} min.`, { price: r.prix });
for (const p of G('preparations')) doc('preparation', p.id, `Préparation ${p.nom}`, `Préparation de base ${p.nom} : ${p.qte} ${p.unite} avec ${(p.lignes || []).map(([i, q]) => `${q} ${ingNom[i]?.unite || ''} ${ingNom[i]?.nom || i}`).join(', ')}. Travail ${p.minutes || 0} min, attente ${p.attente || 0} min.`);
for (const i of G('ingredients')) doc('ingredient', i.id, `Ingrédient ${i.nom}`, `Ingrédient ${i.nom} (${i.unite}) : prix ${eur(i.prix)}, fournisseur ${i.fournisseur || 'non renseigné'}, délai de livraison ${i.delai ?? '?'} jour(s), stock Sophia Antipolis ${i.stocks?.sophia ?? 0}, Antibes ${i.stocks?.antibes ?? 0}${i.dlc ? `, date limite ${i.dlc}` : ''}.`, { supplier: i.fournisseur });
for (const f of G('fournisseurs')) doc('fournisseur', f.id, `Fournisseur ${f.nom}`, `Fournisseur ${f.nom} : délai ${f.delai ?? '?'} jour(s), jours de livraison ${f.jours || '?'}, fournisseur de secours ${f.secours || 'aucun'}. Plan B : ${f.plan || '—'}. ${f.note || ''}`);
for (const c of G('chantiers')) doc('chantier', c.id, `Chantier ${c.id}`, `Chantier ${c.id} : état ${c.etat}. ${c.note || ''}`);
/* franchise texts: code defaults, owner's saved overrides win */
const FRS = { ...(C.FR || {}), ...(settings.franchise || {}) };
for (const k of ['accroche', 'intro', 'question', 'pack']) if (typeof FRS[k] === 'string') doc('franchise', k, `Franchise MamaBoon · ${k}`, FRS[k]);
for (const k of ['atouts', 'apports', 'delais']) if (Array.isArray(FRS[k])) doc('franchise', k, `Franchise MamaBoon · ${k}`, FRS[k].map(x => Array.isArray(x) ? x.join(' : ') : x).join('. '));
for (const s of ['ant', 'soph']) { const o = { ...((C.FR || {})[s] || {}), ...((settings.franchise || {})[s] || {}) }; for (const k of ['titre', 'accroche', 'post']) if (typeof o[k] === 'string' && o[k].trim()) doc('franchise', `${s}-${k}`, `Franchise ${s === 'ant' ? 'Antibes' : 'Sophia Antipolis'} · ${k}`, o[k], { shop: s === 'ant' ? 'antibes' : 'sophia' }); }
/* daily sales summaries (website orders + imported till sales), per day and shop */
const jours = {};
for (const o of orders) { if (o.test || ['annulee', 'panier'].includes(o.statut)) continue; const j = `${o.date || (o.creeLe || '').slice(0, 10)}|${o.boutique || '?'}`;
  const J = jours[j] ||= { n: 0, ca: 0, p: {} }; J.n++; for (const l of o.lignes || []) { J.ca += (l.q || 0) * (l.cents || 0) / 100; J.p[l.nom] = (J.p[l.nom] || 0) + (l.q || 0); } }
for (const l of ventes?.lignes || []) { const j = `${(l.d || '').slice(0, 10)}|${l.b || '?'}`; const J = jours[j] ||= { n: 0, ca: 0, p: {} }; J.ca += (l.m || 0) / 100; J.p[l.p] = (J.p[l.p] || 0) + (l.q || 0); }
for (const [k, J] of Object.entries(jours)) { const [j, b] = k.split('|'); const top = Object.entries(J.p).sort((a, c) => c[1] - a[1]).slice(0, 8);
  doc('ventes-jour', k, `Ventes du ${j} · ${b}`, `Ventes MamaBoon le ${j}, boutique ${b} : ${J.n} commande(s) en ligne, chiffre d’affaires ${eur(J.ca)}. Plats les plus vendus : ${top.map(([n, q]) => `${n} (${q})`).join(', ')}.`, { day: j, shop: b, revenue: Math.round(J.ca * 100) / 100 }); }
/* monthly expenses per category */
const dep = {}; for (const d of G('depenses')) { const k = `${(d.date || '').slice(0, 7)}|${d.cat}`; dep[k] = (dep[k] || 0) + Number(d.ht || 0); }
const parMois = {}; for (const [k, v] of Object.entries(dep)) { const [m, c] = k.split('|'); (parMois[m] ||= []).push(`${c} ${eur(v)} HT`); }
for (const [m, l] of Object.entries(parMois)) doc('depenses-mois', m, `Dépenses ${m}`, `Dépenses MamaBoon en ${m} par catégorie : ${l.join(', ')}.`, { month: m });
for (const d of docs) d.content_hash = crypto.createHash('sha256').update(d.title + '\n' + d.content).digest('hex');

/* ---- SQL (dollar-quoted literals with a tag that never occurs in the text) ---- */
const lit = v => { const s = typeof v === 'string' ? v : JSON.stringify(v); let t = 'mb'; while (s.includes('$' + t + '$')) t += crypto.randomBytes(2).toString('hex'); return `$${t}$${s}$${t}$`; };
const q = [];
q.push('BEGIN;', 'SET LOCAL statement_timeout = 120000;');
const files = { gestion, settings, catalogue: { plats: C.PLATS, produits: C.PRODUITS, carte: C.CARTE, menus_equipe: C.MENUS_EQUIPE, boutiques: C.BOUTIQUES } };
if (ventes) files.ventes = ventes; if (abonnes) files.abonnes_count = { n: Array.isArray(abonnes) ? abonnes.length : Object.keys(abonnes).length };
q.push(`DELETE FROM raw.files WHERE name NOT IN (${Object.keys(files).map(lit).join(',')});`);
for (const [n, d] of Object.entries(files)) q.push(`INSERT INTO raw.files (name, data, synced_at) VALUES (${lit(n)}, ${lit(d)}::jsonb, now()) ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data, synced_at = now();`);
q.push('TRUNCATE raw.orders;'); for (const o of orders) q.push(`INSERT INTO raw.orders (id, data) VALUES (${lit(o.id)}, ${lit(o)}::jsonb);`);
q.push('TRUNCATE raw.visits;'); for (const [f, n, v] of visits) q.push(`INSERT INTO raw.visits VALUES (${lit(f)}, ${n}, ${lit(v)}::jsonb);`);
q.push('SELECT core.refresh();');
q.push('CREATE TEMP TABLE d_new (source text, ref text, title text, content text, metadata jsonb, content_hash text) ON COMMIT DROP;');
for (const d of docs) q.push(`INSERT INTO d_new VALUES (${lit(d.source)}, ${lit(d.ref)}, ${lit(d.title)}, ${lit(d.content)}, ${lit(d.metadata)}::jsonb, ${lit(d.content_hash)});`);
q.push(`DELETE FROM rag.documents r WHERE NOT EXISTS (SELECT 1 FROM d_new n WHERE n.source = r.source AND n.ref = r.ref);`,
  `INSERT INTO rag.documents (source, ref, title, content, metadata, content_hash) SELECT DISTINCT ON (source, ref) source, ref, title, content, metadata, content_hash FROM d_new
   ON CONFLICT (source, ref) DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content, metadata = EXCLUDED.metadata, updated_at = now(),
     content_hash = EXCLUDED.content_hash, embedding = CASE WHEN rag.documents.content_hash = EXCLUDED.content_hash THEN rag.documents.embedding END,
     embedding_model = CASE WHEN rag.documents.content_hash = EXCLUDED.content_hash THEN rag.documents.embedding_model END
   WHERE rag.documents.content_hash IS DISTINCT FROM EXCLUDED.content_hash OR rag.documents.metadata IS DISTINCT FROM EXCLUDED.metadata;`);
q.push(`INSERT INTO raw.sync_log (orders, records, documents, ms) VALUES (${orders.length}, (SELECT count(*) FROM core.records), ${docs.length}, ${Date.now() - t0});`);
q.push(`DELETE FROM raw.sync_log WHERE at < now() - interval '30 days';`, 'COMMIT;');

const r = spawnSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', process.env.PGDATABASE || 'mamaboon'], { input: q.join('\n'), encoding: 'utf8', maxBuffer: 64 << 20 });
if (r.status !== 0) { console.error('sync failed:', (r.stderr || r.error?.message || '').slice(0, 2000)); process.exit(1); }
console.log(`sync ok: ${orders.length} orders, ${Object.values(gestion).filter(Array.isArray).reduce((t, a) => t + a.length, 0)} back-office rows, ${visits.length} visits, ${docs.length} rag passages, ${Date.now() - t0} ms`);
