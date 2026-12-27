-- Project Y2K checkout service boundary.
--
-- The CMS hardening migration intentionally removed client-role privileges,
-- but the server payment client also needs explicit table privileges. RLS is
-- left enabled; these grants are limited to the server role and are not
-- exposed to anon or authenticated clients.

grant usage on schema public to service_role;

-- Variant availability is checked directly by server actions. The checkout
-- function reads products under SECURITY DEFINER ownership, so products does
-- not need a direct service-role table grant here.
grant select on table public.product_variants to service_role;

-- Server-side order creation, payment verification and webhook reconciliation.
grant select, update on table public.checkout_orders to service_role;
grant select on table public.checkout_order_items to service_role;
grant select, insert, update on table public.payment_attempts to service_role;
grant select, update on table public.inventory_reservations to service_role;
grant select, insert, update on table public.payment_webhook_events to service_role;

grant execute on function public.create_checkout_order_transactional(
  text, uuid, text, text, jsonb, jsonb, bigint, bigint, bigint, bigint, bigint, timestamptz
) to service_role;

-- Safe rollback policy:
-- PostgreSQL cannot tell whether an identical privilege pre-dated this
-- migration. Do not issue blanket REVOKE statements: they could remove an
-- existing service_role grant. Capture the ACL baseline before applying this
-- migration, then remove only entries proven to be newly added.
-- This migration intentionally has no automatic rollback SQL.
