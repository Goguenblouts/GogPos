-- ============================================================================
-- GogPos — Schema Multi-Tenant (PostgreSQL / Supabase) com RLS
-- ============================================================================
create extension if not exists "pgcrypto";

-- 1. Lojas (cada usuário/cliente do seu programa cadastra a sua vitrine)
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  whatsapp text not null default '',
  origin_zip text not null default '',
  primary_color text not null default '#2563eb',
  logo_url text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Categorias por loja
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  unique (store_id, name)
);

-- 3. Produtos por loja
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_name text not null default 'GERAL',
  subcategory text not null default '',
  name text not null,
  sku text not null default '',
  qty integer not null default 0,
  min_qty integer not null default 1,
  cost numeric(12,2) not null default 0,
  inbound_freight numeric(12,2) not null default 0,
  supplies numeric(12,2) not null default 0,
  outbound_freight numeric(12,2) not null default 0,
  sale_price numeric(12,2) not null default 0,
  image_url text not null default '',
  notes text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Movimentações de estoque
create table if not exists public.movements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  date date not null default current_date,
  type text not null check (type in ('Entrada', 'Saída', 'Ajuste')),
  qty integer not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- 5. Canais de precificação (Mercado Livre, Shopee, Loja, etc.)
create table if not exists public.pricing_channels (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  fee numeric(6,2) not null default 0,
  fixed numeric(12,2) not null default 0,
  shipping numeric(12,2) not null default 0,
  extra numeric(12,2) not null default 0,
  note text not null default ''
);

-- 6. Pedidos (Checkout pelo Site OU pelo WhatsApp)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_code text not null default upper(substr(md5(random()::text), 1, 8)),
  customer_name text not null,
  customer_whatsapp text not null,
  customer_zip text not null default '',
  customer_address text not null default '',
  checkout_channel text not null check (checkout_channel in ('site', 'whatsapp')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'cancelled')),
  payment_provider_id text default '',
  shipping_service text default '',
  shipping_cost numeric(12,2) not null default 0,
  tracking_code text default '',
  subtotal numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- View pública segura (não expõe custos internos nem dados financeiros)
-- ============================================================================
create or replace view public.public_vitrine_products as
select
  p.id,
  p.store_id,
  p.category_name,
  p.subcategory,
  p.name,
  p.sku,
  p.qty,
  p.sale_price,
  p.image_url,
  p.notes
from public.products p
join public.stores s on s.id = p.store_id
where p.active = true and s.active = true;

grant select on public.public_vitrine_products to anon, authenticated;

-- ============================================================================
-- Row-Level Security (RLS) — Isolamento total entre lojas
-- ============================================================================
alter table public.stores enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.movements enable row level security;
alter table public.pricing_channels enable row level security;
alter table public.orders enable row level security;

-- Lojas: leitura pública das lojas ativas; edição apenas pelo dono
create policy "Public read active stores" on public.stores
  for select using (active = true);
create policy "Owner manage own store" on public.stores
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Helper: verifica se o usuário autenticado é dono da loja
create or replace function public.is_store_owner(target_store_id uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from public.stores
    where id = target_store_id and owner_id = auth.uid()
  );
$$;

create policy "Public read categories" on public.categories
  for select using (true);
create policy "Owner manage categories" on public.categories
  for all using (public.is_store_owner(store_id)) with check (public.is_store_owner(store_id));

create policy "Owner manage products" on public.products
  for all using (public.is_store_owner(store_id)) with check (public.is_store_owner(store_id));

create policy "Owner manage movements" on public.movements
  for all using (public.is_store_owner(store_id)) with check (public.is_store_owner(store_id));

create policy "Owner manage pricing_channels" on public.pricing_channels
  for all using (public.is_store_owner(store_id)) with check (public.is_store_owner(store_id));

-- Pedidos: cliente pode criar pedido (checkout); apenas o dono lê e atualiza
create policy "Anyone can create order" on public.orders
  for insert with check (true);
create policy "Owner manage orders" on public.orders
  for select using (public.is_store_owner(store_id));
create policy "Owner update orders" on public.orders
  for update using (public.is_store_owner(store_id));
