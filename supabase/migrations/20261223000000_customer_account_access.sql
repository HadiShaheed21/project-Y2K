-- Customer data is readable and writable only by its owner.
alter table public.customer_profiles add column if not exists phone text not null default '';

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  address_line_1 text not null,
  address_line_2 text not null default '',
  city text not null,
  state text not null,
  postal_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists customer_addresses_user_idx on public.customer_addresses(user_id);
alter table public.customer_addresses enable row level security;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select, insert, update on public.customer_profiles to authenticated;
grant select, insert, delete on public.customer_wishlists to authenticated;
create policy "customers select own addresses" on public.customer_addresses for select to authenticated using (user_id = auth.uid());
create policy "customers insert own addresses" on public.customer_addresses for insert to authenticated with check (user_id = auth.uid());
create policy "customers update own addresses" on public.customer_addresses for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "customers delete own addresses" on public.customer_addresses for delete to authenticated using (user_id = auth.uid());

-- Payment creation remains server-only. Install customer reads when the
-- separately reviewed payment foundation is eventually activated.
do $$
begin
  if to_regclass('public.checkout_orders') is not null then
    grant select on public.checkout_orders to authenticated;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'checkout_orders' and policyname = 'customers read own orders') then
      create policy "customers read own orders" on public.checkout_orders
        for select to authenticated using (customer_id = auth.uid());
    end if;
  end if;
end $$;
