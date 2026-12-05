# NexaFlow AI — Workflows and Data Flow

Each n8n workflow is a chain of **nodes** (steps). This document shows every workflow and the full journey of one message.
GitHub draws these diagrams automatically (Mermaid).

## Workflow 01 — Ingest Knowledge Base

Purpose: turn the policy files into searchable chunks with embeddings.

```mermaid
flowchart LR
    S[scripts/ingest-knowledge-base.mjs<br/>one POST per .md file] --> WH[Webhook: ingest<br/>POST /webhook/nexaflow-ingest]
    WH --> V[Validate input<br/>source name + 20–50,000 chars]
    V --> D["Delete old chunks<br/>WHERE metadata->>'source' = $1"]
    D --> VS[Save to kb_documents<br/>Supabase Vector Store: insert]
    DL[Document loader<br/>adds metadata.source] -.-> VS
    SP[Split into chunks<br/>800 chars, 100 overlap] -.-> DL
    EM[Embeddings<br/>text-embedding-3-small] -.-> VS
    VS --> R[Respond: ok, source, chunks]
```

Result (tested): 5 files → 8 chunks; re-running keeps 8 (no duplicates).

## Workflow 03 — Web Chat Channel

Purpose: the website's "door" into the brain.

```mermaid
flowchart LR
    WH[Webhook: chat<br/>POST /webhook/nexaflow-chat] --> V[Validate input<br/>sessionId + message]
    V --> IF{Is valid?}
    IF -- yes --> RA[Run core agent<br/>Execute workflow 02]
    IF -- no --> B400[Respond 400<br/>error message]
    RA -- success --> R200[Respond 200<br/>reply + handover]
    RA -- error --> R503[Respond 503<br/>friendly error]
```

## Workflow 02 — Core Agent

Purpose: the brain, shared by all channels.

```mermaid
flowchart LR
    T[When called by a channel<br/>message, sessionId, channel] --> DL[Detect language<br/>English / Urdu / Roman Urdu]
    DL --> QR[Quick reply router<br/>greeting / salam / thanks / bye?]
    QR --> IF{Is small talk?}
    IF -- yes --> QK[Quick reply<br/>fixed answer, no LLM]
    IF -- no --> AG[Noor – AI Agent<br/>system prompt + reply language]
    LLM[OpenAI gpt-4.1-mini<br/>temperature 0.2, max 500 tokens] -.-> AG
    MEM[Chat memory<br/>key channel:sessionId, last 10] -.-> AG
    T1[search_products<br/>Postgres tool, SQL] -.-> AG
    T2[store_policies<br/>Supabase vector store, top 4] -.-> AG
    EMB[Embeddings] -.-> T2
    AG --> FR[Format reply<br/>guardrail + handover contact]
```

Dotted lines are **sub-nodes**: things the agent *uses* (model, memory, tools), not steps in the chain.

## The journey of one message

```mermaid
sequenceDiagram
    actor Customer
    participant Web as React website
    participant Ch as n8n 03 Web Channel
    participant Core as n8n 02 Core Agent
    participant AI as OpenAI
    participant DB as Supabase

    Customer->>Web: "Do you have white trousers in size M?"
    Web->>Ch: POST {sessionId, message} (via Vite proxy)
    Ch->>Ch: validate input
    Ch->>Core: {message, sessionId, channel: "web"}
    Core->>Core: Detect language → English
    Core->>DB: load memory (web:sessionId)
    Core->>AI: prompt + question + tool list
    AI-->>Core: call search_products("white trousers")
    Core->>DB: SQL search
    DB-->>Core: Cotton Straight Trousers · Black/Beige · out_of_stock · exact_match=false
    AI-->>Core: call search_products("white")
    DB-->>Core: Embroidered Cotton Kurta · White · in_stock
    AI-->>Core: final answer text
    Core->>DB: save messages to memory
    Core->>Core: Format reply (guardrail)
    Core-->>Ch: {reply, handover: false}
    Ch-->>Web: 200 {reply, handover}
    Web-->>Customer: shows the answer
```

## How a policy question differs

For *"How long does delivery take to Lahore?"* the agent calls **store_policies** instead:
the question is turned into an embedding → `match_kb_documents` returns the 4 closest chunks (the delivery policy) → the model writes the answer only from those chunks.

## Planned: Workflow 04 — WhatsApp Channel (not built)

```mermaid
flowchart LR
    WT[WhatsApp Trigger<br/>Meta Cloud API] --> X[Extract text + phone]
    X --> RA[Run core agent<br/>sessionId = phone, channel = whatsapp]
    RA --> SEND[WhatsApp: send reply]
```
Needs: Meta WhatsApp Cloud API setup and a public HTTPS address for n8n.
