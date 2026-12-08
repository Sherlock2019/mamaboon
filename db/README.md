# MamaBoon AI-ready database (PostgreSQL + pgvector)

The site keeps its data in JSON files (`/var/lib/mamaboon`). Every 5 minutes, `sync-pg.mjs` copies all of it into
PostgreSQL on the same server, in one transaction, so an AI model can use it later. The site never reads this database:
if the database stops, the site keeps working.

| Schema | What is in it |
|---|---|
| `raw` | Exact copies of the files: `files` (gestion, settings without secrets, catalogue, ventes), `orders`, `visits` (anonymous statistics), `sync_log` |
| `core` | Tables for analysis: `orders`, `order_lines`, `sales_lines` (till imports), `records` (every back-office list: ingredients, recipes, lots, expenses, supplier orders, cash counts, shifts, projects…), `products`; views `daily_sales`, `ingredients`, `expenses` |
| `private` | Personal data, kept apart: `order_customers`, `people` (staff, candidates). Never in `rag` |
| `rag` | `documents`: text passages (menu, dishes, groceries, recipes, ingredients, suppliers, franchise texts, daily sales, monthly expenses) with `embedding vector(1024)` |

Never copied: payment keys, password hashes, order access tokens.

## Use it (on the server)
```bash
sudo -u mamaboon psql mamaboon
SELECT title, content FROM rag.search('bo bun allergènes', 5);   -- full-text search now (accents ignored)
SELECT * FROM core.daily_sales ORDER BY day DESC;
```

## Embeddings (later, on a GPU server)
`embedding` is empty until a model fills it (suggested: `BAAI/bge-m3`, 1024 dimensions, French/Vietnamese/English):
`UPDATE rag.documents SET embedding = $1, embedding_model = 'bge-m3' WHERE id = $2` for rows where `embedding IS NULL`.
When a text changes, the sync clears its embedding so it gets recomputed. Vector search:
`SELECT title, content FROM rag.documents ORDER BY embedding <=> $1 LIMIT 5;` (HNSW index, cosine).

## Files
- `schema.sql`: tables, functions, views (safe to run again; applied by the sync when it changes)
- `sync-pg.mjs`: the mirror (reads the files, never writes them)
- `install-server.sh`: one-time setup: PostgreSQL + pgvector (local socket only), database `mamaboon`, timer
  `mamaboon-pg-sync.timer` (`systemctl list-timers`, logs: `journalctl -u mamaboon-pg-sync`)

The deploy (`deploy-gourmet.sh`) ships `sync-pg.mjs` and `schema.sql` with each release; the timer runs the live slot's copy.
