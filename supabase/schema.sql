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
  image_url text not null,
  active boolean not null default true,
  deleted boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.menu_items add column if not exists base_price numeric(8,2) not null default 0;
update public.menu_items set base_price = price where base_price = 0;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint not null,
  order_code text not null unique,
  tracking_token uuid not null default gen_random_uuid() unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  total numeric(8,2) not null check (total >= 0),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','new','preparing','ready','completed','cancelled')),
  ziina_payment_intent_id text unique,
  tap_charge_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders add column if not exists order_number bigint;
alter table public.orders add column if not exists ziina_payment_intent_id text;
update public.orders set order_number = nextval('public.awna_order_number_seq') where order_number is null;
alter table public.orders alter column order_number set not null;
create unique index if not exists orders_order_number_idx on public.orders(order_number);
create unique index if not exists orders_ziina_payment_intent_idx on public.orders(ziina_payment_intent_id) where ziina_payment_intent_id is not null;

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
('m-original','أوريجنال رول','sushi',35,35,'6 قطع في الصحن','m-original.png',1),
('m-classic','كلاسيك رول','sushi',35,35,'6 قطع في الصحن','m-classic.png',2),
('m-dragon','دراقون رول','sushi',43,43,'6 قطع في الصحن','m-dragon.png',3),
('m-ramen','رامن','ramen',43,43,'','m-ramen.png',4),
('m-omelette','أومليت رامن','ramen',43,43,'','m-omelette.png',5),
('m-crab','سلطة كراب','salad',38,38,'','m-crab.png',6),
('m-dynamite','ديناميت','sides',48,48,'روبيان 48 AED · دجاج 36 AED','m-dynamite.png',7),
('m-fries','بطاطس','sides',12,12,'بدون جبن 12 AED · بالجبن 15 AED','m-fries.png',8),
('m-corndog','كورن دوغ','sides',27,27,'','m-corndog.png',9),
('m-pepsi','ببسي','drink',7,7,'','m-pepsi.png',10),
('m-cola','كولا','drink',7,7,'','m-cola.png',11),
('m-dew','ديو','drink',7,7,'','m-dew.png',12),
('m-fanta','فانتا برتقال','drink',7,7,'','m-fanta.png',13),
('m-water','ماي','drink',3,3,'','m-water.png',14)
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
