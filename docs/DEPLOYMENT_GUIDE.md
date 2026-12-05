# NexaFlow AI — Setup, Deployment and Troubleshooting

Status: **runs locally and is tested.** Public (production) deployment is **not done yet**; section 4 describes the plan.

## 1. Requirements

| Tool | Used for |
|---|---|
| Docker Desktop | Runs n8n |
| Node.js 20+ and npm | Website and scripts |
| Git | Version control |
| Supabase account (free) | Database |
| OpenAI API key | AI model and embeddings |

## 2. Local setup (first time)

### Step 1 — Database (Supabase)
1. Create or open a Supabase project.
2. SQL Editor → run `database/01_schema.sql` → *Success. No rows returned.*
3. SQL Editor → run `database/02_seed_products.sql` → 6 products listed.

### Step 2 — n8n in Docker
Example command for a new installation (data kept in a folder on your computer):
```powershell
docker run -d --name n8n -p 5555:5678 -v "$HOME\n8n_data:/home/node/.n8n" n8nio/n8n
```
Open http://localhost:5555 and create the owner account.
(On the development laptop the existing container is named `n8n_tunnel`.)

### Step 3 — Credentials in n8n (names must match exactly)

| Name | Type | Values |
|---|---|---|
| `OpenAI – NexaFlow` | OpenAI | API key (set an expiry, e.g. 90 days) |
| `Supabase – NexaFlow` | Supabase | Host = project URL **without** `/rest`; Service Role Secret = `service_role` key (Legacy API keys tab) |
| `Postgres – NexaFlow` | Postgres | Supabase **Connect → Session pooler**: host `*.pooler.supabase.com`, port 5432, database `postgres`, user `postgres.<project-ref>`, password, SSL = Require (+ Ignore SSL Issues if certificate error) |

### Step 4 — Workflows
1. Import `n8n/workflows/01-ingest-knowledge-base.json`, `02-core-agent.json`, `03-web-chat-channel.json` — **each into a new, empty workflow**.
2. In 03, open **Run core agent** → choose *NexaFlow – 02 Core Agent*.
3. **Save and Publish** all three.

### Step 5 — Knowledge base
```powershell
node scripts/ingest-knowledge-base.mjs
```
Expected: 5 ✔ lines. Check in SQL Editor:
```sql
select metadata->>'source' as source, count(*) from kb_documents group by 1;
```

### Step 6 — Test the backend
```powershell
node scripts/test-chat.mjs
node tests/detect-language.test.mjs
node tests/format-reply.test.mjs
```

### Step 7 — Website
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. If n8n is not on `http://localhost:5555`, copy `.env.example` to `.env` and set `N8N_URL`.

## 3. Daily start / stop

```powershell
# start
docker start n8n_tunnel          # then open http://localhost:5555
cd "$HOME\Documents\NexaFlow-AI\frontend"; npm run dev

# stop (before shutting down the laptop)
docker stop n8n_tunnel
```
Before a demo: open the Supabase dashboard once (wakes a paused free project).

## 4. Production deployment plan (not done yet)

| Part | Option | Notes |
|---|---|---|
| n8n | n8n Cloud (paid) or self-hosted on a small VPS with Docker + HTTPS (reverse proxy such as Caddy or Nginx) | Needs a domain or subdomain, e.g. `n8n.example.com` |
| Website | Static hosting (e.g. Netlify, Vercel, Cloudflare Pages) after `npm run build` | `dist/` folder is the website |
| `/api/chat` | Hosting rewrite rule: `/api/chat` → `https://n8n.example.com/webhook/nexaflow-chat` | Keeps the frontend code unchanged; the Vite proxy only works in development |
| CORS | In workflow 03 Webhook → Allowed Origins: the real website domain | Currently `http://localhost:5173` |
| Database | Same Supabase project, or the client's own | Free projects pause when idle; paid plan for production |
| Security | Remove "Ignore SSL Issues" and add Supabase's CA certificate; add rate limiting | |

Check current prices of each service before quoting a client.

## 5. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Website: "The assistant is offline…" | HTTP 404: n8n not running or workflow 03 not published | `docker ps`; open localhost:5555; Publish 03 |
| Website: "Cannot reach the assistant…" | Network / proxy can't reach n8n | Check n8n is running and `N8N_URL` |
| Website: "took too long to reply" | OpenAI slow or agent stuck | Check n8n Executions for the error |
| Website: "temporarily unavailable" (503) | Core agent failed (e.g. OpenAI key expired: 401) | Executions tab → fix credential → retry |
| `webhook … is not registered` (404) | Workflow not published | Publish it |
| Changes in n8n have no effect | Saved but not published | Publish again |
| Container `Exited (255)`, log `EIO: i/o error` | Docker lost access to the Windows folder after sleep | Quit Docker Desktop, reopen, `docker start n8n_tunnel` |
| Supabase credential red error | `/rest` in Host or `anon` key used | Base URL only; `service_role` key |
| Postgres "could not connect" | Direct IPv6 host, wrong user, or SSL | Session pooler, `postgres.<ref>`, Ignore SSL Issues |
| Node error: `The connection cannot be established… incorrect host (domain) value` | The node has **no credential selected** (grey placeholder such as "Postgres account") — happens after pasting nodes | Open the node → select the NexaFlow credential → check every credential node → Save → Publish |
| `ENETUNREACH` | Direct connection host (IPv6) from Docker | Session pooler host |
| Supabase Table Editor disabled | Project still restoring after pause | Wait a few minutes, refresh |
| `401 Incorrect API key` | OpenAI key expired (current key ≈ 2027-02-27) | New key → paste into same credential |
| Old policy in answers | Not re-ingested | `node scripts/ingest-knowledge-base.mjs` |
| `npm run dev`: port 5173 in use | Another dev server running | Close it (strictPort is on by design) |
| Bot answers in wrong language | Message has only one Roman Urdu word | Known limitation; extend word list in `detect-language.js` + run its test |

## 6. Maintenance

- **Policy change:** edit `knowledge-base/*.md` → run the ingest script.
- **Product change:** edit rows in Supabase `products` (no re-ingestion needed).
- **Prompt change:** edit `n8n/prompts/system-prompt.md` → paste into the agent's System Message (keep `{{ $json.replyLanguage }}` at the end, expression mode) → Save → Publish → run `test-chat.mjs`.
- **Code-node change:** edit `n8n/code/*.js` → run its unit test → paste into the node → Save → Publish.
- After every change: run the tests, then `git add . && git commit -m "…" && git push`.
