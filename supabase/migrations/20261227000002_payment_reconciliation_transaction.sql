-- Atomic payment reconciliation and retry-safe webhook claiming.
-- No client roles receive access; RLS remains unchanged.

alter table public.payment_webhook_events
  add column if not exists processing_started_at timestamptz;

create or replace function public.claim_payment_webhook_event(
  p_event_id text,
  p_event_type text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  event_row public.payment_webhook_events%rowtype;
begin
  if p_event_id is null or length(trim(p_event_id)) = 0 then
    raise exception 'webhook_event_id_required' using errcode = '22023';
  end if;

  insert into public.payment_webhook_events(event_id, event_type, received_at)
  values (p_event_id, coalesce(nullif(trim(p_event_type), ''), 'unknown'), now())
  on conflict (event_id) do nothing;

  if found then
    update public.payment_webhook_events
       set processing_started_at = now()
     where event_id = p_event_id;
    return true;
  end if;

  select * into event_row
    from public.payment_webhook_events
   where event_id = p_event_id
   for update;

  if event_row.processed_at is not null then
    return false;
  end if;

  -- A crashed worker can be reclaimed after five minutes. A concurrent
  -- delivery during the lease is acknowledged and will not double-process.
  if event_row.processing_started_at is null
     or event_row.processing_started_at < now() - interval '5 minutes' then
    update public.payment_webhook_events
       set processing_started_at = now(),
           event_type = coalesce(nullif(trim(p_event_type), ''), event_type)
     where event_id = p_event_id;
    return true;
  end if;
  return false;
end;
$$;

create or replace function public.finalize_payment_transactional(
  p_attempt_id uuid,
  p_order_id uuid,
  p_payment_id text,
  p_outcome text,
  p_amount_paise bigint,
  p_currency text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  attempt_row public.payment_attempts%rowtype;
  order_row public.checkout_orders%rowtype;
begin
  if p_outcome not in ('captured', 'failed') then
    raise exception 'invalid_payment_outcome' using errcode = '22023';
  end if;
  if p_payment_id is null or length(trim(p_payment_id)) = 0 then
    raise exception 'payment_id_required' using errcode = '22023';
  end if;

  select * into attempt_row
    from public.payment_attempts
   where id = p_attempt_id and order_id = p_order_id
   for update;
  if not found then
    raise exception 'payment_attempt_not_found' using errcode = 'P0001';
  end if;

  select * into order_row
    from public.checkout_orders
   where id = p_order_id
   for update;
  if not found then
    raise exception 'checkout_order_not_found' using errcode = 'P0001';
  end if;
  if order_row.currency <> 'INR' or order_row.total_paise <> p_amount_paise
     or p_currency <> 'INR' then
    raise exception 'payment_mismatch' using errcode = 'P0001';
  end if;

  if p_outcome = 'captured' then
    if order_row.payment_status = 'paid' then
      if attempt_row.provider_payment_id is distinct from p_payment_id then
        raise exception 'payment_conflict' using errcode = 'P0001';
      end if;
      return;
    end if;
    update public.payment_attempts
       set provider_payment_id = p_payment_id, status = 'captured'
     where id = p_attempt_id;
    update public.checkout_orders
       set payment_status = 'paid', fulfilment_status = 'processing'
     where id = p_order_id;
    update public.inventory_reservations ir
       set status = 'allocated'
      from public.checkout_order_items oi
     where oi.id = ir.order_item_id and oi.order_id = p_order_id
       and ir.status = 'reserved';
  else
    -- A delayed failure must never regress a captured/paid order.
    if order_row.payment_status = 'paid' or attempt_row.status = 'captured' then
      return;
    end if;
    update public.payment_attempts
       set provider_payment_id = coalesce(p_payment_id, provider_payment_id), status = 'failed'
     where id = p_attempt_id;
    update public.checkout_orders
       set payment_status = 'failed', fulfilment_status = 'cancelled'
     where id = p_order_id and payment_status <> 'paid';
    update public.inventory_reservations ir
       set status = 'released'
      from public.checkout_order_items oi
     where oi.id = ir.order_item_id and oi.order_id = p_order_id
       and ir.status = 'reserved';
  end if;
end;
$$;

revoke all on function public.claim_payment_webhook_event(text, text) from public, anon, authenticated;
revoke all on function public.finalize_payment_transactional(uuid, uuid, text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.claim_payment_webhook_event(text, text) to service_role;
grant execute on function public.finalize_payment_transactional(uuid, uuid, text, text, bigint, text) to service_role;
