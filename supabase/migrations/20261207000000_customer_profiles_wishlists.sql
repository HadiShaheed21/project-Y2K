-- Customer-owned data. Apply only to a new independent project after review.
create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.customer_wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.customer_profiles enable row level security;
alter table public.customer_wishlists enable row level security;
create policy "customers manage own profile" on public.customer_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "customers manage own wishlist" on public.customer_wishlists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
