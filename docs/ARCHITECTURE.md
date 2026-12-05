# NexaFlow AI — Architecture

This document explains **what the parts are, how they connect, and why they were designed this way**.
For step-by-step flows of each workflow, see [WORKFLOW_DIAGRAM.md](WORKFLOW_DIAGRAM.md).

## 1. System overview

```mermaid
flowchart LR
    C[Customer] --> W[React website<br/>Vite :5173]
    W -->|POST /api/chat| P[Vite dev proxy]
    P -->|POST /webhook/nexaflow-chat| WC[n8n 03<br/>Web Chat Channel]
    WA[n8n 04 WhatsApp<br/>PLANNED]:::planned -.-> CA
    WC -->|Execute Workflow| CA[n8n 02 Core Agent]
    CA --> LLM[OpenAI gpt-4.1-mini]
    CA -->|search_products| PR[(Supabase: products)]
    CA -->|store_policies| KB[(Supabase: kb_documents<br/>pgvector)]
    CA -->|Postgres Chat Memory| M[(Supabase: nexaflow_chat_histories)]
    F[knowledge-base/*.md] -->|scripts/ingest-knowledge-base.mjs| I[n8n 01 Ingest] --> KB
    classDef planned stroke-dasharray: 5 5
```

| Layer | Component | Responsibility |
|---|---|---|
| Presentation | React website (`frontend/`) | Chat UI, input validation, errors, Urdu RTL, session ID |
| Channel | n8n **03 Web Chat Channel** | Receive, validate, call the brain, return HTTP response |
| Intelligence | n8n **02 Core Agent** | Language detection, quick-reply router, AI agent with tools and memory, output guardrail |
| Knowledge | n8n **01 Ingest** + `knowledge-base/` | Turn policy documents into searchable embeddings |
| Data | Supabase (Postgres + pgvector) | Products, knowledge chunks, chat memory |
| AI | OpenAI | `gpt-4.1-mini` (reasoning + writing), `text-embedding-3-small` (vectors) |

## 2. Key design decisions

| # | Decision | Why | Alternative rejected |
|---|---|---|---|
| 1 | **Exact data in SQL, free text in RAG** | Vector search returns the *closest* text, which can be the wrong product; stock changes often | All data in the vector store (risk of wrong prices, constant re-embedding) |
| 2 | **Channel workflows separate from the Core Agent** | One brain, many doors: WhatsApp = one new small workflow | One big workflow per channel (duplicated logic, harder fixes) |
| 3 | **Language decided in code** | Prompt-only fixes failed twice; code is deterministic and unit-testable | Asking the model to detect the language |
| 4 | **Output guardrail in code** | The model sometimes added vague offers or "connecting you" lines | Only prompt rules |
| 5 | **Partial-match product search with `exact_match` flag** | Zero results made the model improvise; closest products let it answer truthfully | All-keywords-must-match search |
| 6 | **Stock shown as `in_stock / low_stock / out_of_stock`** | The model never sees exact numbers, so it can't leak them | Sending `stock_quantity` to the model |
| 7 | **Vite proxy `/api/chat`** | n8n address not in browser code; no CORS problems | Browser calls n8n directly |
| 8 | **No FastAPI backend** | n8n already provides webhooks, validation and orchestration | Extra Python service (more to build and host) |
| 9 | **gpt-4.1-mini** | Non-reasoning model: fast, good tool use, low cost ($0.40 / $1.60 per 1M tokens, Dec 2026) | gpt-5-mini (hidden reasoning tokens, slower), gpt-4o-mini (listed as deprecating) |
| 11 | **Quick-reply router before the agent** | Greetings and thanks need no AI: instant (≈0.5 s) and free | Sending every message to the LLM |
| 12 | **Catalogue fallback in product search** | If no keyword matches ("cheapest item"), return the whole catalogue marked `exact_match=false` instead of nothing | Returning 0 rows (the model then said "no products") |
| 10 | **Reuse an existing Supabase project** | Free plan allows two active projects; the other is used by another product | Pausing another project |

## 3. Data model

```mermaid
erDiagram
    products {
        bigint id PK
        text sku UK
        text name
        text category
        text description
        int price_pkr
        text_array sizes
        text_array colors
        int stock_quantity
        bool is_active
        timestamptz created_at
        timestamptz updated_at
    }
    kb_documents {
        bigint id PK
        text content
        jsonb metadata "source = file name"
        vector embedding "1536 dimensions"
    }
    nexaflow_chat_histories {
        int id PK
        varchar session_id "channel:sessionId"
        jsonb message "type + content"
    }
```

- `products` and `kb_documents` are created by `database/01_schema.sql`.
- `nexaflow_chat_histories` is created **automatically by n8n** (Postgres Chat Memory node).
- `match_kb_documents(query_embedding, match_count, filter)` returns the closest chunks by cosine similarity.
- Old tables in the same project (`documents`, `n8n_chat_histories`) belong to an earlier project and are not used by NexaFlow.

## 4. API contract (website ↔ n8n)

**Request** `POST /webhook/nexaflow-chat`
```json
{ "sessionId": "3f2a9c1e-…", "message": "Do you have any kurtas?" }
```
Rules: `sessionId` 8–64 characters `[A-Za-z0-9-]`; `message` 1–1000 characters.

**Responses**

| Status | Body | When |
|---|---|---|
| 200 | `{ "reply": "…", "handover": false, "route": "agent" }` | Normal answer (`route` = `agent` or `quick`) |
| 200 | `{ "reply": "…", "handover": true, "route": "agent" }` | Needs a human; reply includes support contact |
| 400 | `{ "error": "Message is empty" }` | Invalid input |
| 404 | n8n error | Workflow 03 not published / n8n not running |
| 503 | `{ "error": "The assistant is temporarily unavailable…" }` | Core agent failed (e.g. OpenAI error) |

Internal call from 03 to 02 passes: `{ valid, error, sessionId, message, channel: "web" }`.
02 returns `{ reply, handover, route }`.

## 5. Security

| Risk | Protection |
|---|---|
| API key leak | Keys only in n8n credentials (encrypted in `n8n_data`); never in code, Git or the browser |
| Public database access | Row Level Security enabled on `products` and `kb_documents`, no public policies |
| Master key misuse | Supabase `service_role` key used only inside n8n |
| Bad input | Validation in the website and again in n8n (never trust the browser alone) |
| SQL injection | Product search uses a query parameter (`$1`), not string building |
| Stock leakage | SQL converts stock numbers into availability labels |
| Social engineering | Bot never asks for card numbers, PINs, OTPs or passwords |
| Leaking keys in demos | Demo checklist: never show credentials screens |

Known development-only setting: the Postgres credential uses **Ignore SSL Issues** (connection still encrypted, certificate not verified). For production, add Supabase's CA certificate.

## 6. Limitations

- Runs locally (n8n on `localhost:5555`); clients need hosted n8n and a public HTTPS URL.
- No live human transfer: handover returns the support email and hours.
- Order status is not available (needs the store's order system).
- Roman Urdu detection uses a word list; a message with only one Roman Urdu word is treated as English.
- Free Supabase projects pause after about a week without activity.
