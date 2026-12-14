create extension if not exists pgcrypto;
create sequence if not exists public.awna_order_number_seq start with 1;

create table if not exists public.staff_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_awna_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff_users where user_id = auth.uid());
$$;

create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('sushi','ramen','salad','sides','drink')),
  price numeric(8,2) not null check (price >= 0),
  base_price numeric(8,2) not null default 0 check (base_price >= 0),
  price_label text not null default '',
  variants jsonb not null default '[]'::jsonb check (jsonb_typeof(variants) = 'array'),
  image_url text not null,
  active boolean not null default true,
  deleted boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.menu_items add column if not exists base_price numeric(8,2) not null default 0;
alter table public.menu_items add column if not exists variants jsonb not null default '[]'::jsonb;
update public.menu_items set base_price = price where base_price = 0;
alter table public.menu_items drop constraint if exists menu_items_category_check;
alter table public.menu_items add constraint menu_items_category_check check (category in ('sushi','ramen','salad','sides','drink','dessert'));

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint not null,
  order_code text not null unique,
  tracking_token uuid not null default gen_random_uuid() unique,
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  total numeric(8,2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new','preparing','ready','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders add column if not exists order_number bigint;
update public.orders set order_number = nextval('public.awna_order_number_seq') where order_number is null;
alter table public.orders alter column order_number set not null;
create unique index if not exists orders_order_number_idx on public.orders(order_number);

create or replace function public.next_order_number()
returns bigint
language sql
volatile
security definer
set search_path = ''
as $$
  select nextval('public.awna_order_number_seq');
$$;
revoke all on function public.next_order_number() from public, anon, authenticated;
grant execute on function public.next_order_number() to service_role;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  unit_price numeric(8,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 30),
  note text not null default '' check (char_length(note) <= 300)
);

create table if not exists public.order_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists orders_status_created_idx on public.orders(status, created_at desc);
create index if not exists orders_phone_code_idx on public.orders(order_code, customer_phone);
create index if not exists order_items_order_id_idx on public.order_items(order_id);

alter table public.staff_users enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_reviews enable row level security;

create policy "Public reads available menu" on public.menu_items for select to anon, authenticated using (active and not deleted);
create policy "Staff reads all menu items" on public.menu_items for select to authenticated using (public.is_awna_staff());
create policy "Staff manages menu" on public.menu_items for all to authenticated using (public.is_awna_staff()) with check (public.is_awna_staff());
create policy "Staff reads orders" on public.orders for select to authenticated using (public.is_awna_staff());
create policy "Staff updates orders" on public.orders for update to authenticated using (public.is_awna_staff()) with check (public.is_awna_staff());
create policy "Staff reads order items" on public.order_items for select to authenticated using (public.is_awna_staff());
create policy "Staff reads reviews" on public.order_reviews for select to authenticated using (public.is_awna_staff());
create policy "Staff reads staff roster" on public.staff_users for select to authenticated using (user_id = auth.uid());

insert into public.menu_items (id,name,category,price,base_price,price_label,image_url,sort_order) values
('m-original','أوريجنال','sushi',35,35,'','m-original.png',1),
('m-classic','كلاسيك','sushi',35,35,'','m-classic.png',2),
('m-dragon','دراقون','sushi',35,35,'','m-dragon.png',3),
('m-ramen','رامن','ramen',35,35,'اختر الإضافة','m-ramen.png',4),
('m-omelette','أومليت رامن','ramen',43,43,'','m-omelette.png',5),
('m-crab','سلطة كراب','salad',25,25,'','m-crab.png',6),
('m-dynamite','ديناميت','sides',32,32,'اختر النوع','m-dynamite.png',7),
('m-fries-cheese','بطاطس حلزوني','sides',12,12,'اختر النوع','m-fries.png',8),
('m-fries-plain','بطاطس حلزوني بدون جبن','sides',12,12,'بدون جبن','m-fries.png',9),
('m-corndog','كورن دوغ','sides',25,25,'','m-corndog.png',10),
('m-pepsi','بيبسي','drink',4,4,'','m-pepsi.png',11),
('m-cola','كولا','drink',4,4,'','m-cola.png',12),
('m-fanta','فانتا','drink',4,4,'','m-fanta.png',13),
('m-dew','ديو','drink',4,4,'','m-dew.png',14),
('m-water','مياه','drink',2,2,'','m-water.png',15),
('m-boba','بوبا تي','drink',25,25,'اختر النوع','menu-new-item-placeholder.svg',16),
('m-kimbap','كيمباب','sushi',13,13,'','menu-kimbap-placeholder.svg',17),
('m-swiss-roll','سويس رول','dessert',10,10,'','menu-new-item-placeholder.svg',18),
('m-tiramisu','تراميسو','dessert',23,23,'','menu-new-item-placeholder.svg',19),
('m-cheesecake','تشيز كيك','dessert',23,23,'','menu-new-item-placeholder.svg',20),
('m-tbm-cake','كيكة TBM','dessert',20,20,'٤ قطع','menu-new-item-placeholder.svg',21)
on conflict (id) do nothing;

update public.menu_items as item set
  name = seed.name,
  category = seed.category,
  price = seed.price,
  base_price = seed.price,
  price_label = seed.price_label,
  sort_order = seed.sort_order,
  active = true,
  deleted = false,
  updated_at = now()
from (values
  ('m-original','أوريجنال','sushi',35::numeric,'',1),
  ('m-classic','كلاسيك','sushi',35::numeric,'',2),
  ('m-dragon','دراقون','sushi',35::numeric,'',3),
  ('m-ramen','رامن','ramen',35::numeric,'اختر الإضافة',4),
  ('m-crab','سلطة كراب','salad',25::numeric,'',6),
  ('m-dynamite','ديناميت','sides',32::numeric,'اختر النوع',7),
  ('m-fries-cheese','بطاطس حلزوني','sides',12::numeric,'اختر النوع',8),
  ('m-corndog','كورن دوغ','sides',25::numeric,'',10),
  ('m-pepsi','بيبسي','drink',4::numeric,'',11),
  ('m-cola','كولا','drink',4::numeric,'',12),
  ('m-fanta','فانتا','drink',4::numeric,'',13),
  ('m-dew','ديو','drink',4::numeric,'',14),
  ('m-water','مياه','drink',2::numeric,'',15),
  ('m-boba','بوبا تي','drink',25::numeric,'اختر النوع',16),
  ('m-kimbap','كيمباب','sushi',13::numeric,'',17),
  ('m-swiss-roll','سويس رول','dessert',10::numeric,'',18),
  ('m-tiramisu','تراميسو','dessert',23::numeric,'',19),
  ('m-cheesecake','تشيز كيك','dessert',23::numeric,'',20),
  ('m-tbm-cake','كيكة TBM','dessert',20::numeric,'٤ قطع',21)
) as seed(id,name,category,price,price_label,sort_order)
where item.id = seed.id;

update public.menu_items set image_url = 'menu-kimbap-placeholder.svg', updated_at = now() where id = 'm-kimbap';
update public.menu_items set variants = '[{"id":"cheetos","name":"شيتوس","price":35},{"id":"amwaj","name":"أمواج","price":35}]'::jsonb, updated_at = now() where id = 'm-ramen';
update public.menu_items set variants = '[{"id":"shrimp","name":"روبيان","price":35},{"id":"chicken","name":"دجاج","price":32}]'::jsonb, updated_at = now() where id = 'm-dynamite';
update public.menu_items set variants = '[{"id":"cheese","name":"بالجبن","price":15},{"id":"plain","name":"بدون جبن","price":12}]'::jsonb, updated_at = now() where id = 'm-fries-cheese';
update public.menu_items set variants = '[{"id":"original","name":"أوريجنال","price":25},{"id":"mocha","name":"موكا","price":25}]'::jsonb, updated_at = now() where id = 'm-boba';
update public.menu_items set active = false, deleted = true, updated_at = now() where id in ('m-omelette','m-fries','m-fries-plain');

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

create or replace function public.reset_order_number_when_empty()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.orders) then
    perform setval('public.awna_order_number_seq', 1, false);
  end if;
  return null;
end $$;
drop trigger if exists orders_reset_number on public.orders;
create trigger orders_reset_number after delete on public.orders for each statement execute function public.reset_order_number_when_empty();
select setval('public.awna_order_number_seq', coalesce((select max(order_number) from public.orders), 0) + 1, false);
