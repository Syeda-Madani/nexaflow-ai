-- Product search used by the AI agent's "search_products" tool.
-- $1 = keywords chosen by the agent, e.g. 'white trousers' ('' = list all products)
with kw as (                                   -- split keywords; ignore tiny words like "m", "of"
  select distinct w
  from unnest(string_to_array(lower(trim($1)), ' ')) as w
  where length(w) >= 3
),
scored as (                                    -- count how many keywords each product matches
  select p.*,
         (select count(*) from kw
           where lower(p.name || ' ' || p.category || ' ' || p.description || ' ' || array_to_string(p.colors, ' '))
                 like '%' || kw.w || '%') as matched,
         (select count(*) from kw) as total
  from products p
  where p.is_active
),
best as (select coalesce(max(matched), 0) as top from scored)   -- best match count of any product
select sku, name, category, description, price_pkr, sizes, colors,
       case when stock_quantity = 0 then 'out_of_stock'
            when stock_quantity < 5 then 'low_stock'
            else 'in_stock' end as availability,      -- agent never sees exact stock
       (total = 0 or matched = total) as exact_match   -- false = closest product, NOT what was asked
from scored, best
where total = 0            -- no keywords: list everything
   or matched > 0          -- partial matches are returned too
   or best.top = 0         -- NOTHING matched (e.g. "all products", "cheapest item"): return the whole
                           -- catalogue marked exact_match = false, so the agent can still answer honestly
order by matched desc, name
limit 10;
