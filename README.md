# NexaFlow AI — AI Customer Support Assistant

An AI assistant that answers an online clothing store's customer questions **24/7 in English, Urdu and Roman Urdu**, using **only the store's own product data and policies**, and hands difficult cases to the human support team.

## 🎥 Demo video (3 minutes)

[![Watch the NexaFlow AI demo on YouTube](docs/screenshots/00-demo-video.jpg)](https://youtu.be/2z7fDj-vT4E)

▶️ **[Watch on YouTube](https://youtu.be/2z7fDj-vT4E)** — products, memory, policies (RAG), Urdu and Roman Urdu, honest answers, human handover, and the architecture.

> Demo store: **Noor & Thread**, a fictional women's clothing brand in Pakistan. All products, prices and policies are sample data.

## Screenshots

| Welcome | Exact product answers | Urdu (right-to-left) |
|---|---|---|
| <img src="docs/screenshots/01-welcome.png" width="260" alt="Welcome message with suggested questions"> | <img src="docs/screenshots/02-products.png" width="260" alt="Kurtas with exact prices from the database"> | <img src="docs/screenshots/03-urdu.png" width="260" alt="Cash on delivery question answered in Urdu"> |

| Human handover | Mobile |
|---|---|
| <img src="docs/screenshots/04-handover.png" width="260" alt="Order question handed to the support team with contact email"> | <img src="docs/screenshots/05-mobile.png" width="200" alt="Mobile layout"> |

---

## What it does

| Feature | Status |
|---|---|
| Website chat (React, mobile-first, Urdu right-to-left) | ✅ Implemented and tested |
| Exact product answers (price, sizes, colors, availability) from a database | ✅ Implemented and tested |
| Policy answers (delivery, returns, payments, FAQs) with RAG | ✅ Implemented and tested |
| Replies in English, Urdu script or Roman Urdu, following the customer's latest message | ✅ Implemented and tested |
| Conversation memory per customer | ✅ Implemented and tested |
| Human handover (order issues, complaints) with the real support contact | ✅ Implemented and tested |
| Output guardrail that blocks false promises | ✅ Implemented and tested |
| Quick-reply router: greetings and thanks answered instantly without the LLM | ✅ Implemented and tested |
| Evaluation suite: 34 cases with automatic checks, response time per answer | ✅ Implemented — 34/34 on the latest run |
| WhatsApp channel | 🗓️ Planned — architecture is ready, not built yet |
| Public hosting | 🗓️ Planned — currently runs locally |

## Architecture

```mermaid
flowchart LR
    C[Customer] --> W[React website<br/>Vite]
    W -->|/api/chat| WC[n8n 03<br/>Web Chat Channel]
    WA[n8n 04 WhatsApp<br/>planned]:::planned -.-> CA
    WC --> CA[n8n 02 Core Agent<br/>detect language → quick-reply router → AI agent → guardrail]
    CA --> LLM[OpenAI gpt-4.1-mini]
    CA --> P[(products<br/>exact SQL)]
    CA --> KB[(kb_documents<br/>pgvector RAG)]
    CA --> M[(chat memory)]
    F[knowledge-base/*.md] --> I[n8n 01 Ingest<br/>split + embed] --> KB
    classDef planned stroke-dasharray: 5 5
```

**Key design decisions**

- **Exact data → SQL, free text → RAG.** Prices and stock come from a database query, so the bot can't mix up products. Policies are searched by meaning, so customers can ask in their own words.
- **One brain, many channels.** All intelligence lives in the Core Agent workflow. The website is just one "channel" workflow; WhatsApp can be added as another without rebuilding.
- **Three layers of protection.** (1) SQL hides exact stock and flags `exact_match`; (2) the system prompt sets rules with concrete examples; (3) a code guardrail checks every reply before it's sent.
- **Language is decided in code, not by the model.** A tested rule detects English, Urdu script or Roman Urdu for each message.

## Tech stack

| Tool | Role |
|---|---|
| **n8n** (self-hosted in Docker) | Workflows: ingestion, web channel, AI agent |
| **OpenAI** `gpt-4.1-mini` | Understands questions, chooses tools, writes answers |
| **OpenAI** `text-embedding-3-small` | Embeddings for meaning-based search |
| **Supabase** (Postgres + pgvector) | Products, knowledge base, chat memory |
| **React 19 + Vite** | Chat website; Vite proxy keeps the n8n address out of the browser |
| **Node.js scripts** | Knowledge-base ingestion and conversation tests |

## Project structure

```
NexaFlow-AI/
├── database/            SQL: schema (tables, search function, RLS) and sample products
├── knowledge-base/      Store policies and FAQs (Markdown) — the source for RAG
├── n8n/
│   ├── workflows/       01 Ingest · 02 Core Agent · 03 Web Chat Channel (import into n8n)
│   ├── prompts/         System prompt of the assistant
│   ├── code/            Code-node logic: language detection, reply guardrail
│   └── sql/             Product search query used by the agent
├── frontend/            React + Vite chat website
├── scripts/             ingest-knowledge-base.mjs · test-chat.mjs · eval.mjs
├── tests/               Free unit tests for the code nodes (no API calls)
├── eval/                Evaluation set (34 cases) and latest report
└── docs/                Progress log and presentation
```

## How one message flows

1. The customer types *"Do you have white trousers in size M?"* on the website.
2. The **Web Chat Channel** checks the input and calls the **Core Agent** with `channel = "web"`.
3. **Detect language** → English.
4. The agent calls `search_products("white trousers")`. The closest match is Cotton Straight Trousers (Black/Beige, out of stock, `exact_match = false`).
5. It searches again and finds a real white alternative: the Embroidered Cotton Kurta (in stock).
6. The **guardrail** removes any vague promise and returns `{ reply, handover }`.
7. The customer sees: *"Sorry, we don't have white trousers… Our Cotton Straight Trousers come in Black and Beige, but they are out of stock right now. We have an Embroidered Cotton Kurta in white."*

## Evaluation and testing

**Evaluation** — 34 questions with expected facts taken from the product data and policies, checked automatically (no AI judging AI): products, catalogue questions, memory, policies, English / Urdu / Roman Urdu, honesty, handover and small talk. Full report: [eval/REPORT.md](eval/REPORT.md).

| Metric (latest run, Dec 2026) | Result |
|---|---|
| **Accuracy** | **34/34 (100%)** |
| Response time — AI agent | median **4.3 s** · 90% of answers within 5.3 s |
| Response time — quick-reply router | median **0.46 s** |
| OpenAI cost per AI answer | **≈ $0.001** (measured from account balance; ≈ $1 per 1,000 answers) |

Response times are full round trips on a local laptop (website → n8n → OpenAI / Supabase → reply). LLM output varies slightly between runs, so the evaluation is re-run after every change.

| Test | Command | Result |
|---|---|---|
| Evaluation suite (34 cases) | `node scripts/eval.mjs` | 34/34 |
| 12 demo conversations | `node scripts/test-chat.mjs` | 12/12 |
| Language detection unit tests | `node tests/detect-language.test.mjs` | 9/9 |
| Reply guardrail unit tests | `node tests/format-reply.test.mjs` | 11/11 |
| Quick-reply router unit tests | `node tests/quick-reply-router.test.mjs` | 17/17 |

**Problems found by testing and fixed:** Roman Urdu answered in English; old language kept after the customer switched; vague offers of products that don't exist; false "connecting you" messages; catalogue questions ("cheapest item", "all products") returning no products; a damaged-item complaint answered without handover.

## Setup

**Requirements:** Docker Desktop, Node.js 20+, a free Supabase project, an OpenAI API key.

1. **Database** — in the Supabase SQL Editor, run `database/01_schema.sql`, then `database/02_seed_products.sql`.
2. **n8n** — run n8n in Docker. Create three credentials, named exactly:
   - `OpenAI – NexaFlow` (API key)
   - `Supabase – NexaFlow` (project URL, without `/rest`, + service role key)
   - `Postgres – NexaFlow` (Supabase **Session pooler** host, port 5432, user `postgres.<project-ref>`, SSL require)
3. **Workflows** — import the three files from `n8n/workflows/`. In *03 Web Chat Channel*, point **Run core agent** to *02 Core Agent*. Publish 01, 02 and 03.
4. **Knowledge base** — `node scripts/ingest-knowledge-base.mjs` (8 chunks expected).
5. **Test the backend** — `node scripts/test-chat.mjs`.
6. **Website**
   ```bash
   cd frontend
   npm install
   npm run dev        # open http://localhost:5173
   ```
   If n8n isn't on `http://localhost:5555`, copy `.env.example` to `.env` and set `N8N_URL`.

**Updating policies:** edit a file in `knowledge-base/`, then run `node scripts/ingest-knowledge-base.mjs` again. Old chunks of that file are replaced, so there are no duplicates.

## Security

- API keys live only in n8n's encrypted credentials; nothing secret is in this repository or the website.
- Row Level Security is enabled on all NexaFlow tables.
- Input is validated in both the website and n8n (message length, session ID format).
- The assistant never asks for card numbers, PINs or OTPs.

## Cost

Measured: about **$0.001 per AI answer** with `gpt-4.1-mini` ($0.40 / $1.60 per million input / output tokens, December 2026) — roughly **$1 per 1,000 customer messages**. Small talk handled by the router costs nothing. Embedding the whole knowledge base costs well under one cent. n8n is self-hosted and Supabase runs on the free plan.

## Limitations and roadmap

- **No live human transfer yet:** handover gives the support email and hours. Planned: notify staff by email or WhatsApp.
- **WhatsApp channel:** planned as workflow 04, reusing the same Core Agent.
- **Hosting:** runs locally; production needs hosted n8n and a public HTTPS address.
- **Roman Urdu detection** uses a word list: very short messages with only one Roman Urdu word are treated as English.
- **Order status** is not checked; that requires access to the store's order system.
- **Next improvements:** product cards with links in the chat, LLM observability (e.g. Langfuse), caching for FAQ answers, an ML intent classifier, and a Shopify integration.

## Documentation

| Document | Contents |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, design decisions, data model, API contract, security |
| [WORKFLOW_DIAGRAM.md](docs/WORKFLOW_DIAGRAM.md) | Every workflow and the journey of one message (diagrams) |
| [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Setup, daily use, production plan, troubleshooting |

## Author

**Syeda Faiza** — AI automation and AI engineering, Karachi, Pakistan.
