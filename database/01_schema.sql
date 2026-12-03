-- =====================================================================
-- NexaFlow AI — Database schema (Supabase / PostgreSQL)
-- Safe to re-run: every statement uses "if not exists" / "or replace".
-- Does NOT touch the old tables: documents, n8n_chat_histories.
-- =====================================================================

-- pgvector adds the "vector" column type for embeddings
create extension if not exists vector;

-- ---------------------------------------------------------------------
-- 1) PRODUCTS — exact facts (price, sizes, stock). Queried directly,
--    never through vector search, so the bot cannot mix up prices.
-- ---------------------------------------------------------------------
create table if not exists products (
  id             bigint generated always as identity primary key,  -- auto number
  sku            text not null unique,              -- store's product code, e.g. NT-KUR-001
  name           text not null,
  category       text not null,                     -- kurta, shalwar kameez, dupatta...
  description    text not null default '',
  price_pkr      integer not null check (price_pkr > 0),   -- whole rupees
  sizes          text[] not null default '{}',      -- e.g. {S,M,L,XL}
  colors         text[] not null default '{}',      -- e.g. {Maroon,Black}
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active      boolean not null default true,     -- false = hidden from customers
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Keeps updated_at correct whenever a row changes
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger products_set_updated_at
  before update on products
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- 2) KB_DOCUMENTS — policies, delivery, returns, FAQs (free text).
--    Same shape n8n's "Supabase Vector Store" node expects.
-- ---------------------------------------------------------------------
create table if not exists kb_documents (
  id        bigint generated always as identity primary key,
  content   text not null,            -- one chunk of text
  metadata  jsonb not null default '{}'::jsonb,  -- e.g. {"source":"return-policy"}
  embedding vector(1536)              -- 1536 = size of text-embedding-3-small
);

-- Search function n8n calls: returns the chunks closest in meaning
-- to the question. Named differently from the old match_documents.
create or replace function match_kb_documents (
  query_embedding vector(1536),
  match_count     int   default null,
  filter          jsonb default '{}'
)
returns table (id bigint, content text, metadata jsonb, similarity float)
language plpgsql as $$
#variable_conflict use_column
begin
  return query
  select
    id, content, metadata,
    1 - (kb_documents.embedding <=> query_embedding) as similarity  -- <=> = cosine distance
  from kb_documents
  where metadata @> filter                                         -- optional metadata filter
  order by kb_documents.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- ---------------------------------------------------------------------
-- 3) SECURITY — Row Level Security ON with no public policies.
--    Result: nobody can read/write these tables with the public "anon" key.
--    n8n uses the service_role key / DB connection, which is allowed.
-- ---------------------------------------------------------------------
alter table products     enable row level security;
alter table kb_documents enable row level security;

-- NOTE: nexaflow_chat_histories is NOT created here on purpose.
-- n8n's "Postgres Chat Memory" node creates it automatically with the
-- exact columns it needs, so we avoid a schema mismatch.
