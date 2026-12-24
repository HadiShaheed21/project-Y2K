-- Atomic checkout foundation for Project Y2K.
-- This function is callable only by the server service role. It validates
-- published products, prices, variants and available stock while creating
-- the order, items and reservations in one transaction.

create or replace function public.create_checkout_order_transactional(
  p_reference text,
  p_customer_id uuid,
  p_guest_access_token_hash text,
  p_idempotency_key_hash text,
  p_delivery_details jsonb,
  p_lines jsonb,
  p_subtotal_paise bigint,
  p_delivery_paise bigint,
  p_discount_paise bigint,
  p_tax_paise bigint,
  p_total_paise bigint,
  p_reservation_expires_at timestamptz
) returns table(order_id uuid, order_reference text)
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_order public.checkout_orders%rowtype;
  line jsonb;
  product_row public.products%rowtype;
  variant_row public.product_variants%rowtype;
  line_product_id uuid;
  line_variant_id uuid;
  line_quantity integer;
  line_price_paise bigint;
  available_stock integer;
  active_reserved integer;
  calculated_subtotal bigint := 0;
  inserted_item_id uuid;
begin
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'checkout_lines_required' using errcode = '22023';
  end if;
  if p_idempotency_key_hash is null or length(p_idempotency_key_hash) <> 64 then
    raise exception 'invalid_idempotency_key' using errcode = '22023';
  end if;

  select * into existing_order
    from public.checkout_orders
   where idempotency_key_hash = p_idempotency_key_hash
   for update;
  if found then
    return query select existing_order.id, existing_order.reference;
    return;
  end if;

  for line in select value from jsonb_array_elements(p_lines) as elements(value) loop
    line_product_id := nullif(line->>'product_id', '')::uuid;
    line_variant_id := nullif(line->>'variant_id', '')::uuid;
    line_quantity := (line->>'quantity')::integer;
    line_price_paise := (line->>'unit_price_paise')::bigint;
    if line_product_id is null or line_quantity is null or line_quantity < 1 or line_quantity > 10000 then
      raise exception 'invalid_checkout_line' using errcode = '22023';
    end if;

    select * into product_row from public.products where id = line_product_id and status = 'published' for update;
    if not found then raise exception 'product_unavailable' using errcode = 'P0001'; end if;

    if line_variant_id is not null then
      select * into variant_row from public.product_variants
       where id = line_variant_id and product_id = line_product_id and enabled = true for update;
      if not found then raise exception 'variant_unavailable' using errcode = 'P0001'; end if;
      select greatest(0, variant_row.stock - coalesce(sum(ir.quantity) filter (where ir.status = 'reserved' and ir.expires_at > now()), 0)::integer)
        into available_stock
        from public.inventory_reservations ir
        join public.checkout_order_items oi on oi.id = ir.order_item_id
       where oi.variant_id = line_variant_id;
      if line_price_paise <> round((product_row.price + variant_row.price_adjustment) * 100)::bigint then
        raise exception 'price_changed' using errcode = 'P0001';
      end if;
    else
      if exists (select 1 from public.product_variants where product_id = line_product_id) then
        raise exception 'variant_required' using errcode = 'P0001';
      end if;
      select greatest(0, product_row.stock - coalesce(sum(ir.quantity) filter (where ir.status = 'reserved' and ir.expires_at > now()), 0)::integer)
        into available_stock
        from public.inventory_reservations ir
        join public.checkout_order_items oi on oi.id = ir.order_item_id
       where oi.product_id = line_product_id and oi.variant_id is null;
      if line_price_paise <> round(product_row.price * 100)::bigint then
        raise exception 'price_changed' using errcode = 'P0001';
      end if;
    end if;
    if line_quantity > coalesce(available_stock, 0) then
      raise exception 'insufficient_stock' using errcode = 'P0001';
    end if;
    calculated_subtotal := calculated_subtotal + line_price_paise * line_quantity;
  end loop;

  if calculated_subtotal <> p_subtotal_paise
     or p_delivery_paise < 0 or p_discount_paise < 0 or p_tax_paise < 0
     or p_total_paise <> p_subtotal_paise + p_delivery_paise + p_tax_paise - p_discount_paise
     or p_total_paise <= 0 then
    raise exception 'total_changed' using errcode = 'P0001';
  end if;

  insert into public.checkout_orders(reference, customer_id, guest_access_token_hash, idempotency_key_hash, delivery_details, subtotal_paise, delivery_paise, discount_paise, tax_paise, total_paise)
  values (p_reference, p_customer_id, p_guest_access_token_hash, p_idempotency_key_hash, p_delivery_details, p_subtotal_paise, p_delivery_paise, p_discount_paise, p_tax_paise, p_total_paise)
  returning id into order_id;
  order_reference := p_reference;

  for line in select value from jsonb_array_elements(p_lines) as elements(value) loop
    line_product_id := (line->>'product_id')::uuid;
    line_variant_id := nullif(line->>'variant_id', '')::uuid;
    line_quantity := (line->>'quantity')::integer;
    line_price_paise := (line->>'unit_price_paise')::bigint;
    insert into public.checkout_order_items(order_id, product_id, variant_id, product_name, unit_price_paise, quantity)
    values (order_id, line_product_id, line_variant_id, coalesce(nullif(line->>'product_name', ''), line_product_id::text), line_price_paise, line_quantity)
    returning id into inserted_item_id;
    insert into public.inventory_reservations(order_item_id, quantity, expires_at)
    values (inserted_item_id, line_quantity, p_reservation_expires_at);
  end loop;
  return next;
end;
$$;

revoke all on function public.create_checkout_order_transactional(text, uuid, text, text, jsonb, jsonb, bigint, bigint, bigint, bigint, bigint, timestamptz) from public, anon, authenticated;
grant execute on function public.create_checkout_order_transactional(text, uuid, text, text, jsonb, jsonb, bigint, bigint, bigint, bigint, bigint, timestamptz) to service_role;
