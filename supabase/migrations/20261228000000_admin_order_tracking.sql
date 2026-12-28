-- Admin fulfilment metadata. Customer checkout and payment records are unchanged.
alter table public.checkout_orders
  add column if not exists shipping_carrier text,
  add column if not exists tracking_number text;

comment on column public.checkout_orders.shipping_carrier is 'Carrier selected by an authenticated administrator.';
comment on column public.checkout_orders.tracking_number is 'Carrier tracking reference entered by an authenticated administrator.';

-- The protected admin detail view needs only the product/media relationships;
-- no client role receives these grants.
grant usage on schema public to service_role;
grant select on table public.product_media to service_role;
grant select on table public.customer_profiles to service_role;
