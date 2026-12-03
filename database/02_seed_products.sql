-- =====================================================================
-- NexaFlow AI — Sample products for the demo store "Noor & Thread"
-- (fictional brand). Safe to re-run: existing SKUs are skipped.
-- =====================================================================
insert into products (sku, name, category, description, price_pkr, sizes, colors, stock_quantity)
values
  ('NT-KUR-001', 'Lawn Printed Kurta', 'Kurta',
   'Soft summer lawn kurta with floral print. Machine washable.',
   3500, '{S,M,L,XL}', '{Sky Blue,Peach}', 25),
  ('NT-KUR-002', 'Embroidered Cotton Kurta', 'Kurta',
   'Cotton kurta with neckline embroidery, suitable for daily and office wear.',
   4800, '{S,M,L}', '{White,Maroon}', 8),
  ('NT-SK-001', '3-Piece Khaddar Suit', 'Shalwar Kameez',
   'Winter khaddar kameez, shalwar and printed shawl.',
   6900, '{M,L,XL}', '{Mustard,Bottle Green}', 12),
  ('NT-SK-002', 'Chiffon Formal Suit', 'Shalwar Kameez',
   'Formal chiffon suit with embroidered front, for weddings and events.',
   12500, '{S,M,L}', '{Black,Rose Gold}', 3),
  ('NT-DUP-001', 'Silk Dupatta', 'Dupatta',
   'Lightweight silk dupatta with tassel border.',
   1800, '{Free Size}', '{Red,Ivory,Teal}', 40),
  ('NT-TRS-001', 'Cotton Straight Trousers', 'Trousers',
   'Straight-cut cotton trousers with side pockets.',
   2200, '{S,M,L,XL}', '{Black,Beige}', 0)   -- 0 = out of stock (tests "not available")
on conflict (sku) do nothing;

-- Check: should list 6 products
select sku, name, price_pkr, stock_quantity from products order by id;
