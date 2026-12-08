-- MamaBoon AI-ready database (owner, 8 Dec 2026).
-- The site's JSON files in /var/lib/mamaboon stay the master copy: db/sync-pg.mjs mirrors them here every 5 minutes.
--   raw      exact copies of the files (secrets removed)
--   core     tables for analysis and AI (orders, order lines, sales, every back-office record, products)
--   private  personal data (customers, staff, candidates): kept apart, never put in rag
--   rag      text passages for retrieval: full-text search now, vector search once an embedding model runs (GPU)
-- Safe to run again (IF NOT EXISTS / OR REPLACE).
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS unaccent;
-- French full-text search that ignores accents ("bo bun" finds "bo bún", "pho" finds "phở")
DO $d$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_ts_config WHERE cfgname = 'mb_fr') THEN
    CREATE TEXT SEARCH CONFIGURATION public.mb_fr (COPY = french);
    ALTER TEXT SEARCH CONFIGURATION public.mb_fr ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;
  END IF; END $d$;
CREATE SCHEMA IF NOT EXISTS raw;
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS private;
CREATE SCHEMA IF NOT EXISTS rag;

CREATE TABLE IF NOT EXISTS raw.files  (name text PRIMARY KEY, data jsonb NOT NULL, synced_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS raw.orders (id text PRIMARY KEY, data jsonb NOT NULL, synced_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS raw.visits (file text NOT NULL, n int NOT NULL, data jsonb NOT NULL, PRIMARY KEY (file, n));

CREATE TABLE IF NOT EXISTS core.orders (
  id text PRIMARY KEY, created_at timestamptz, status text, method text, test boolean, source text, shop text,
  pickup_date date, pickup_time text, total numeric, language text);
CREATE TABLE IF NOT EXISTS core.order_lines (
  order_id text NOT NULL REFERENCES core.orders(id) ON DELETE CASCADE, n int NOT NULL, product_id text, name text,
  format text, qty numeric, unit_cents numeric, PRIMARY KEY (order_id, n));
CREATE TABLE IF NOT EXISTS core.sales_lines (
  h text PRIMARY KEY, sold_at timestamptz, shop text, channel text, product text, qty numeric, amount_cents numeric,
  order_ref text, import_id text);
-- every back-office list (ingredients, recipes, lots, expenses, supplier orders, cash counts, shifts, projects...)
CREATE TABLE IF NOT EXISTS core.records (
  section text NOT NULL, id text NOT NULL, day date, shop text, data jsonb NOT NULL, PRIMARY KEY (section, id));
CREATE INDEX IF NOT EXISTS records_day ON core.records (section, day);
CREATE TABLE IF NOT EXISTS core.products (
  id text PRIMARY KEY, kind text, name text, name_vn text, category text, price numeric, format text, description text, data jsonb);

CREATE TABLE IF NOT EXISTS private.order_customers (order_id text PRIMARY KEY, client jsonb);
CREATE TABLE IF NOT EXISTS private.people (section text NOT NULL, id text NOT NULL, data jsonb NOT NULL, PRIMARY KEY (section, id));

-- embedding: 1024 dimensions (e.g. BAAI/bge-m3, multilingual FR/VN/EN); NULL until an embedding model fills it.
-- content_hash changes when the text changes; the sync then clears the old embedding.
CREATE TABLE IF NOT EXISTS rag.documents (
  id bigserial PRIMARY KEY, source text NOT NULL, ref text NOT NULL, title text, content text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}', content_hash text NOT NULL, embedding vector(1024), embedding_model text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('public.mb_fr'::regconfig, coalesce(title, '') || ' ' || content)) STORED,
  UNIQUE (source, ref));
CREATE INDEX IF NOT EXISTS documents_tsv ON rag.documents USING gin (tsv);
CREATE INDEX IF NOT EXISTS documents_emb ON rag.documents USING hnsw (embedding vector_cosine_ops);

-- safe casts: one bad value never stops the sync
CREATE OR REPLACE FUNCTION core.d(t text) RETURNS date LANGUAGE plpgsql IMMUTABLE AS $f$
BEGIN RETURN nullif(t, '')::date; EXCEPTION WHEN others THEN RETURN NULL; END $f$;
CREATE OR REPLACE FUNCTION core.ts(t text) RETURNS timestamptz LANGUAGE plpgsql STABLE AS $f$
BEGIN RETURN nullif(t, '')::timestamptz; EXCEPTION WHEN others THEN RETURN NULL; END $f$;
CREATE OR REPLACE FUNCTION core.num(t text) RETURNS numeric LANGUAGE plpgsql IMMUTABLE AS $f$
BEGIN RETURN nullif(t, '')::numeric; EXCEPTION WHEN others THEN RETURN NULL; END $f$;

-- rebuild core + private from raw (called by the sync, in the same transaction)
CREATE OR REPLACE FUNCTION core.refresh() RETURNS void LANGUAGE plpgsql AS $f$
DECLARE g jsonb := coalesce((SELECT data FROM raw.files WHERE name = 'gestion'), '{}');
        v jsonb := coalesce((SELECT data FROM raw.files WHERE name = 'ventes'), '{}');
        c jsonb := coalesce((SELECT data FROM raw.files WHERE name = 'catalogue'), '{}');
        k text; x jsonb;
BEGIN
  TRUNCATE core.order_lines, core.orders, core.sales_lines, core.records, core.products, private.order_customers, private.people;
  INSERT INTO core.orders SELECT id, core.ts(data->>'creeLe'), data->>'statut', data->>'methode', coalesce((data->>'test')::boolean, false),
    data->>'source', data->>'boutique', core.d(data->>'date'), data->>'heure', core.num(data->>'total'), data->>'langue' FROM raw.orders;
  INSERT INTO core.order_lines SELECT o.id, l.n, l.e->>'id', l.e->>'nom', l.e->>'format', core.num(l.e->>'q'), core.num(l.e->>'cents')
    FROM raw.orders o, jsonb_array_elements(CASE WHEN jsonb_typeof(o.data->'lignes') = 'array' THEN o.data->'lignes' ELSE '[]' END) WITH ORDINALITY l(e, n);
  INSERT INTO private.order_customers SELECT id, data->'client' FROM raw.orders WHERE data ? 'client';
  IF jsonb_typeof(v->'lignes') = 'array' THEN
    INSERT INTO core.sales_lines SELECT e->>'h', core.ts(e->>'d'), e->>'b', e->>'c', e->>'p', core.num(e->>'q'), core.num(e->>'m'), e->>'cmd', e->>'imp'
      FROM jsonb_array_elements(v->'lignes') e WHERE e->>'h' IS NOT NULL ON CONFLICT DO NOTHING;
  END IF;
  FOR k, x IN SELECT * FROM jsonb_each(g) LOOP
    IF jsonb_typeof(x) = 'array' THEN
      IF k IN ('employes', 'candidatures') THEN
        INSERT INTO private.people SELECT k, coalesce(e->>'id', n::text), e FROM jsonb_array_elements(x) WITH ORDINALITY t(e, n) ON CONFLICT DO NOTHING;
      ELSE
        INSERT INTO core.records SELECT k, coalesce(e->>'id', n::text), core.d(coalesce(e->>'jour', e->>'date')), e->>'boutique', e
          FROM jsonb_array_elements(x) WITH ORDINALITY t(e, n) WHERE jsonb_typeof(e) = 'object' ON CONFLICT DO NOTHING;
      END IF;
    ELSIF jsonb_typeof(x) = 'object' THEN
      INSERT INTO core.records VALUES (k, k, NULL, NULL, x);
    END IF;
  END LOOP;
  INSERT INTO core.products SELECT e->>'id', 'plat', e->>'nom', e->>'vn', coalesce(e->>'sous', e->>'rayon'), core.num(e->>'prix'), e->>'format', e->>'desc', e
    FROM jsonb_array_elements(coalesce(c->'plats', '[]')) e ON CONFLICT DO NOTHING;
  INSERT INTO core.products SELECT e->>'id', 'epicerie', e->>'nom', e->>'vn', coalesce(e->>'sous', e->>'rayon'), core.num(e->>'prix'), e->>'format', e->>'desc', e
    FROM jsonb_array_elements(coalesce(c->'produits', '[]')) e ON CONFLICT DO NOTHING;
END $f$;

-- handy views for analysis
CREATE OR REPLACE VIEW core.daily_sales AS
  SELECT o.pickup_date AS day, o.shop, count(DISTINCT o.id) AS orders, sum(l.qty * l.unit_cents) / 100.0 AS revenue_eur
  FROM core.orders o JOIN core.order_lines l ON l.order_id = o.id
  WHERE NOT o.test AND o.status NOT IN ('annulee', 'panier') GROUP BY 1, 2;
CREATE OR REPLACE VIEW core.ingredients AS
  SELECT id, data->>'nom' AS name, data->>'unite' AS unit, core.num(data->>'prix') AS price, data->>'fournisseur' AS supplier,
         core.num(data->>'delai') AS lead_days, core.num(data->'stocks'->>'sophia') AS stock_sophia, core.num(data->'stocks'->>'antibes') AS stock_antibes
  FROM core.records WHERE section = 'ingredients';
CREATE OR REPLACE VIEW core.expenses AS
  SELECT id, day, data->>'cat' AS category, data->>'libelle' AS label, data->>'fournisseur' AS supplier, core.num(data->>'ht') AS amount_ht,
         core.num(data->>'tva') AS vat_rate, (data->>'paye')::boolean AS paid, shop
  FROM core.records WHERE section = 'depenses';

-- retrieval now (no model needed): full-text search in French
--   SELECT title, content FROM rag.search('bo bun allergènes', 5);
CREATE OR REPLACE FUNCTION rag.search(q text, k int DEFAULT 5)
RETURNS TABLE (source text, ref text, title text, content text, rank real) LANGUAGE sql STABLE AS $f$
  SELECT d.source, d.ref, d.title, d.content, ts_rank(d.tsv, websearch_to_tsquery('public.mb_fr'::regconfig, q)) AS rank
  FROM rag.documents d WHERE d.tsv @@ websearch_to_tsquery('public.mb_fr'::regconfig, q) ORDER BY rank DESC LIMIT k $f$;

-- sync bookkeeping
CREATE TABLE IF NOT EXISTS raw.sync_log (at timestamptz PRIMARY KEY DEFAULT now(), orders int, records int, documents int, ms int);
