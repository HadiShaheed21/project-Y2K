-- REVIEW ONLY. Additive payment records; do not enable checkout until reservation,
-- reconciliation, access-token and transaction procedures are implemented and tested.
-- Amounts are integer paise. This migration deliberately grants no client access.
create table public.checkout_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references auth.users(id) on delete set null,
  guest_access_token_hash text not null,
  idempotency_key_hash text not null unique,
  payment_status text not null default 'pending' check (payment_status in ('pending','verification_pending','paid','failed','refund_pending','refunded')),
  fulfilment_status text not null default 'pending' check (fulfilment_status in ('pending','processing','packed','shipped','delivered','cancelled')),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise >= 0),
  delivery_paise bigint not null check (delivery_paise >= 0),
  discount_paise bigint not null check (discount_paise >= 0),
  tax_paise bigint not null check (tax_paise >= 0),
  total_paise bigint not null check (total_paise > 0 and total_paise = subtotal_paise + delivery_paise + tax_paise - discount_paise),
  delivery_details jsonb not null,
  created_at timestamptz not null default now(),
  check (payment_status = 'paid' or fulfilment_status in ('pending','cancelled'))
);
create table public.checkout_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.checkout_orders(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid references public.product_variants(id) on delete restrict,
  product_name text not null,
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity > 0)
);
create table public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.checkout_orders(id) on delete restrict,
  provider_order_id text unique,
  provider_payment_id text unique,
  status text not null default 'pending' check (status in ('pending','authorized','captured','failed','reconciliation_required')),
  created_at timestamptz not null default now()
);
create table public.payment_webhook_events (
  event_id text primary key,
  event_type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create table public.inventory_reservations (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.checkout_order_items(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  status text not null default 'reserved' check (status in ('reserved','allocated','released','reconciliation_required')),
  expires_at timestamptz not null
);
create table public.payment_refunds (
  id uuid primary key default gen_random_uuid(),
  payment_attempt_id uuid not null references public.payment_attempts(id) on delete restrict,
  provider_refund_id text unique,
  amount_paise bigint not null check (amount_paise > 0),
  status text not null check (status in ('pending','processed','failed')),
  created_at timestamptz not null default now()
);
create index checkout_order_items_order_idx on public.checkout_order_items(order_id);
create index payment_attempts_order_idx on public.payment_attempts(order_id);
create index inventory_reservations_expiry_idx on public.inventory_reservations(expires_at) where status = 'reserved';
alter table public.checkout_orders enable row level security;
alter table public.checkout_order_items enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.inventory_reservations enable row level security;
alter table public.payment_refunds enable row level security;
revoke all on public.checkout_orders, public.checkout_order_items, public.payment_attempts, public.payment_webhook_events, public.inventory_reservations, public.payment_refunds from public, anon, authenticated;
-- Customers can see their own order summary. All order and payment writes remain server-only.
grant select on public.checkout_orders to authenticated;
create policy "customers read own orders" on public.checkout_orders for select to authenticated using (customer_id = auth.uid());
