-- One provider order may be created for each checkout order. This closes the
-- race where two browser retries pass the pre-insert lookup concurrently.
create unique index if not exists payment_attempts_one_per_order_idx
  on public.payment_attempts(order_id);
