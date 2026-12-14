create table if not exists public.users (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null,
  email      text not null,
  phone      text not null default '',
  address    text not null default '',
  city       text not null default '',
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id   bigint generated always as identity primary key,
  name text not null unique
);

create table if not exists public.products (
  id          bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id),
  name        text not null unique,
  description text not null default '',
  price       numeric(12, 2) not null check (price >= 0),
  old_price   numeric(12, 2) not null default 0 check (old_price >= 0),
  rating      numeric(2, 1) not null default 0 check (rating >= 0 and rating <= 5),
  image_url   text not null default '',
  color       text not null default '#F3F4F6',
  sizes       text not null default 'Free',   -- comma separated, e.g. 'S,M,L,XL'
  created_at  timestamptz not null default now()
);

create table if not exists public.orders (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references public.users (id) on delete cascade,
  subtotal       numeric(12, 2) not null,
  delivery_fee   numeric(12, 2) not null,
  total          numeric(12, 2) not null,
  status         text not null default 'Processing',
  address        text not null,
  city           text not null,
  phone          text not null,
  payment_method text not null,   -- masked only, e.g. 'Card **** 4242' (no card data is stored)
  payment_ref    text not null,
  created_at     timestamptz not null default now()
);

create table if not exists public.order_details (
  id           bigint generated always as identity primary key,
  order_id     bigint not null references public.orders (id) on delete cascade,
  product_id   bigint references public.products (id) on delete set null,
  product_name text not null,
  size         text not null,
  quantity     integer not null check (quantity between 1 and 10),
  unit_price   numeric(12, 2) not null
);

create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists order_details_order_idx on public.order_details (order_id);
create index if not exists products_category_idx on public.products (category_id);


create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, email, phone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


alter table public.users         enable row level security;
alter table public.categories    enable row level security;
alter table public.products      enable row level security;
alter table public.orders        enable row level security;
alter table public.order_details enable row level security;

-- helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select u.is_admin from public.users u where u.id = auth.uid()), false);
$$;

-- users: read/update own row only. (is_admin can not be changed from the app - see column grants below)
drop policy if exists "users read own" on public.users;
create policy "users read own" on public.users
  for select to authenticated using (id = auth.uid());

drop policy if exists "users update own" on public.users;
create policy "users update own" on public.users
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

revoke update on public.users from authenticated, anon;
grant update (name, phone, address, city) on public.users to authenticated;

-- categories: everybody can read, only admins can change
drop policy if exists "categories read" on public.categories;
create policy "categories read" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- products: everybody can read, only admins can add / edit / delete
drop policy if exists "products read" on public.products;
create policy "products read" on public.products
  for select to anon, authenticated using (true);

drop policy if exists "products admin insert" on public.products;
create policy "products admin insert" on public.products
  for insert to authenticated with check (public.is_admin());

drop policy if exists "products admin update" on public.products;
create policy "products admin update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products admin delete" on public.products;
create policy "products admin delete" on public.products
  for delete to authenticated using (public.is_admin());

-- orders: a user sees own orders and can cancel (delete) an order that is still 'Processing'.
-- Orders are created only through place_order() below.
drop policy if exists "orders read own" on public.orders;
create policy "orders read own" on public.orders
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "orders cancel own" on public.orders;
create policy "orders cancel own" on public.orders
  for delete to authenticated using (user_id = auth.uid() and status = 'Processing');

drop policy if exists "order_details read own" on public.order_details;
create policy "order_details read own" on public.order_details
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- ---------- 4. FUNCTIONS (called from the app with supabase.rpc) ---------

-- place_order: creates the order + order_details in ONE transaction.
-- Prices are read from the products table (the app can not fake them).
-- p_items example: [{"product_id": 1, "size": "M", "quantity": 2}]
create or replace function public.place_order(
  p_address        text,
  p_city           text,
  p_phone          text,
  p_payment_method text,
  p_payment_ref    text,
  p_items          jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_subtotal numeric(12, 2);
  v_fee      numeric(12, 2);
  v_total    numeric(12, 2);
  v_order_id bigint;
  v_expected integer;
  v_found    integer;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  v_expected := jsonb_array_length(p_items);

  select count(*), coalesce(sum(p.price * (i ->> 'quantity')::int), 0)
    into v_found, v_subtotal
    from jsonb_array_elements(p_items) i
    join public.products p on p.id = (i ->> 'product_id')::bigint
   where (i ->> 'quantity')::int between 1 and 10;

  if v_found <> v_expected then
    raise exception 'One or more items are invalid or no longer available';
  end if;

  -- same rule as the app: free delivery for LKR 15,000 and above, otherwise LKR 450
  if v_subtotal >= 15000 then v_fee := 0; else v_fee := 450; end if;
  v_total := v_subtotal + v_fee;

  insert into public.orders (user_id, subtotal, delivery_fee, total, status, address, city, phone, payment_method, payment_ref)
  values (v_uid, v_subtotal, v_fee, v_total, 'Processing', p_address, p_city, p_phone, p_payment_method, p_payment_ref)
  returning id into v_order_id;

  insert into public.order_details (order_id, product_id, product_name, size, quantity, unit_price)
  select v_order_id, p.id, p.name, coalesce(nullif(i ->> 'size', ''), 'Free'), (i ->> 'quantity')::int, p.price
    from jsonb_array_elements(p_items) i
    join public.products p on p.id = (i ->> 'product_id')::bigint;

  return jsonb_build_object('order_id', v_order_id, 'total', v_total);
end;
$$;

-- delete_my_account: removes the auth user; profile, orders and order details are removed by cascade
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, jsonb) from public, anon;
grant execute on function public.place_order(text, text, text, text, text, jsonb) to authenticated;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;


insert into public.categories (name) values
  ('Men''s Shirts'),
  ('Women''s Dresses'),
  ('Tops'),
  ('Men''s Shoes'),
  ('Women''s Shoes'),
  ('Bags'),
  ('Sunglasses')
on conflict (name) do nothing;

insert into public.products (category_id, name, description, price, old_price, rating, image_url, color, sizes)
select c.id, v.name, v.description, v.price, v.old_price, v.rating, v.image_url, v.color, v.sizes
from (values
  ('Men''s Shirts', 'Blue & Black Check Shirt', 'A classic blue and black check shirt in soft breathable cotton. Perfect for office days and weekends alike.', 4500::numeric, 5200::numeric, 4.6::numeric, 'https://cdn.dummyjson.com/product-images/mens-shirts/blue-%26-black-check-shirt/1.webp', '#E0E7FF', 'S,M,L,XL'),
  ('Men''s Shirts', 'Man Plaid Shirt', 'Relaxed-fit plaid shirt with a durable weave and a comfortable collar.', 4200::numeric, 0::numeric, 4.4::numeric, 'https://cdn.dummyjson.com/product-images/mens-shirts/man-plaid-shirt/1.webp', '#FEE2E2', 'S,M,L,XL'),
  ('Men''s Shirts', 'Man Short Sleeve Shirt', 'Lightweight short sleeve shirt that keeps you cool in Colombo''s heat.', 3500::numeric, 3900::numeric, 4.3::numeric, 'https://cdn.dummyjson.com/product-images/mens-shirts/man-short-sleeve-shirt/1.webp', '#DBEAFE', 'S,M,L,XL'),
  ('Men''s Shirts', 'Men Check Shirt', 'Smart-casual check shirt with a regular fit and easy-care fabric.', 3800::numeric, 0::numeric, 4.2::numeric, 'https://cdn.dummyjson.com/product-images/mens-shirts/men-check-shirt/1.webp', '#FEF3C7', 'S,M,L,XL'),
  ('Women''s Dresses', 'Black Women''s Gown', 'An elegant black evening gown with a flattering silhouette for special occasions.', 12900::numeric, 14500::numeric, 4.8::numeric, 'https://cdn.dummyjson.com/product-images/womens-dresses/black-womens-gown/1.webp', '#E5E7EB', 'S,M,L,XL'),
  ('Women''s Dresses', 'Corset Leather With Skirt', 'Statement corset top in faux leather paired with a flowing skirt.', 9800::numeric, 0::numeric, 4.5::numeric, 'https://cdn.dummyjson.com/product-images/womens-dresses/corset-leather-with-skirt/1.webp', '#FCE7F3', 'S,M,L,XL'),
  ('Women''s Dresses', 'Corset With Black Skirt', 'Fitted corset with a classic black skirt, ideal for parties and dinners.', 8900::numeric, 9900::numeric, 4.4::numeric, 'https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/1.webp', '#F3E8FF', 'S,M,L,XL'),
  ('Women''s Dresses', 'Marni Red & Black Suit', 'A bold red and black two-piece suit that makes a confident statement.', 15900::numeric, 0::numeric, 4.7::numeric, 'https://cdn.dummyjson.com/product-images/womens-dresses/marni-red-%26-black-suit/1.webp', '#FFE4E6', 'S,M,L,XL'),
  ('Tops', 'Blue Frock', 'Breezy blue frock with a comfortable cut for everyday wear.', 4900::numeric, 5600::numeric, 4.3::numeric, 'https://cdn.dummyjson.com/product-images/tops/blue-frock/1.webp', '#DBEAFE', 'S,M,L,XL'),
  ('Tops', 'Girl Summer Dress', 'Light and colourful summer dress made from soft cotton blend.', 3900::numeric, 0::numeric, 4.5::numeric, 'https://cdn.dummyjson.com/product-images/tops/girl-summer-dress/1.webp', '#FEF9C3', 'S,M,L,XL'),
  ('Tops', 'Gray Dress', 'Minimal gray dress that pairs easily with sneakers or heels.', 5200::numeric, 0::numeric, 4.1::numeric, 'https://cdn.dummyjson.com/product-images/tops/gray-dress/1.webp', '#F3F4F6', 'S,M,L,XL'),
  ('Tops', 'Short Frock', 'Playful short frock with a relaxed fit.', 4400::numeric, 4900::numeric, 4.2::numeric, 'https://cdn.dummyjson.com/product-images/tops/short-frock/1.webp', '#FCE7F3', 'S,M,L,XL'),
  ('Tops', 'Tartan Dress', 'Timeless tartan pattern dress with a flattering waistline.', 6200::numeric, 0::numeric, 4.6::numeric, 'https://cdn.dummyjson.com/product-images/tops/tartan-dress/1.webp', '#FEE2E2', 'S,M,L,XL'),
  ('Men''s Shoes', 'Nike Air Jordan 1 Red And Black', 'Iconic high-top sneakers in red and black with cushioned comfort and street style.', 24900::numeric, 27900::numeric, 4.9::numeric, 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-air-jordan-1-red-and-black/1.webp', '#FEE2E2', '40,41,42,43,44'),
  ('Men''s Shoes', 'Nike Baseball Cleats', 'Grippy baseball cleats built for speed and stability on the field.', 14900::numeric, 0::numeric, 4.3::numeric, 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-baseball-cleats/1.webp', '#E5E7EB', '40,41,42,43,44'),
  ('Men''s Shoes', 'Puma Future Rider Trainers', 'Retro-inspired trainers with a lightweight sole for all-day comfort.', 17900::numeric, 19900::numeric, 4.6::numeric, 'https://cdn.dummyjson.com/product-images/mens-shoes/puma-future-rider-trainers/1.webp', '#DBEAFE', '40,41,42,43,44'),
  ('Men''s Shoes', 'Sports Sneakers Off White & Red', 'Off-white sneakers with red accents, great for gym and casual outfits.', 11900::numeric, 0::numeric, 4.4::numeric, 'https://cdn.dummyjson.com/product-images/mens-shoes/sports-sneakers-off-white-%26-red/1.webp', '#FFE4E6', '40,41,42,43,44'),
  ('Women''s Shoes', 'Black & Brown Slipper', 'Soft everyday slippers in black and brown with a cushioned footbed.', 2900::numeric, 0::numeric, 4::numeric, 'https://cdn.dummyjson.com/product-images/womens-shoes/black-%26-brown-slipper/1.webp', '#F5F5F4', '36,37,38,39,40'),
  ('Women''s Shoes', 'Calvin Klein Heel Shoes', 'Elegant heels with a secure fit, designed for long evenings.', 13900::numeric, 15900::numeric, 4.7::numeric, 'https://cdn.dummyjson.com/product-images/womens-shoes/calvin-klein-heel-shoes/1.webp', '#FCE7F3', '36,37,38,39,40'),
  ('Women''s Shoes', 'Golden Shoes Woman', 'Golden party shoes that add sparkle to any outfit.', 8900::numeric, 0::numeric, 4.3::numeric, 'https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/1.webp', '#FEF3C7', '36,37,38,39,40'),
  ('Women''s Shoes', 'Pampi Shoes', 'Comfortable flat shoes for work and daily errands.', 5900::numeric, 6500::numeric, 4.1::numeric, 'https://cdn.dummyjson.com/product-images/womens-shoes/pampi-shoes/1.webp', '#E0E7FF', '36,37,38,39,40'),
  ('Women''s Shoes', 'Red Shoes', 'Bright red shoes with a stylish profile and a cushioned sole.', 6900::numeric, 0::numeric, 4.4::numeric, 'https://cdn.dummyjson.com/product-images/womens-shoes/red-shoes/1.webp', '#FEE2E2', '36,37,38,39,40'),
  ('Bags', 'Blue Women''s Handbag', 'Spacious blue handbag with sturdy handles and inner pockets.', 9900::numeric, 10900::numeric, 4.5::numeric, 'https://cdn.dummyjson.com/product-images/womens-bags/blue-womens-handbag/1.webp', '#DBEAFE', 'Free'),
  ('Bags', 'Heshe Women''s Leather Bag', 'Premium leather shoulder bag with a timeless look.', 14900::numeric, 0::numeric, 4.6::numeric, 'https://cdn.dummyjson.com/product-images/womens-bags/heshe-womens-leather-bag/1.webp', '#FEF3C7', 'Free'),
  ('Bags', 'Prada Women Bag', 'Luxury designer bag with refined finishing and generous space.', 29900::numeric, 34900::numeric, 4.8::numeric, 'https://cdn.dummyjson.com/product-images/womens-bags/prada-women-bag/1.webp', '#E5E7EB', 'Free'),
  ('Bags', 'White Faux Leather Backpack', 'Clean white faux leather backpack, practical and stylish.', 7900::numeric, 0::numeric, 4.3::numeric, 'https://cdn.dummyjson.com/product-images/womens-bags/white-faux-leather-backpack/1.webp', '#F3F4F6', 'Free'),
  ('Sunglasses', 'Black Sun Glasses', 'Classic black sunglasses with UV protection.', 3200::numeric, 0::numeric, 4.2::numeric, 'https://cdn.dummyjson.com/product-images/sunglasses/black-sun-glasses/1.webp', '#E5E7EB', 'Free'),
  ('Sunglasses', 'Classic Sun Glasses', 'Timeless frame design that suits every face shape.', 3800::numeric, 4300::numeric, 4.4::numeric, 'https://cdn.dummyjson.com/product-images/sunglasses/classic-sun-glasses/1.webp', '#FEF3C7', 'Free'),
  ('Sunglasses', 'Green and Black Glasses', 'Sporty green and black frames with tinted lenses.', 4100::numeric, 0::numeric, 4.1::numeric, 'https://cdn.dummyjson.com/product-images/sunglasses/green-and-black-glasses/1.webp', '#DCFCE7', 'Free'),
  ('Sunglasses', 'Party Glasses', 'Fun party glasses to complete your night-out look.', 2600::numeric, 0::numeric, 4::numeric, 'https://cdn.dummyjson.com/product-images/sunglasses/party-glasses/1.webp', '#FCE7F3', 'Free')
) as v(category, name, description, price, old_price, rating, image_url, color, sizes)
join public.categories c on c.name = v.category
on conflict (name) do update set
  price = excluded.price, old_price = excluded.old_price, description = excluded.description,
  rating = excluded.rating, image_url = excluded.image_url;
