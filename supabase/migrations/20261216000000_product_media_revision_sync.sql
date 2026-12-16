-- Keep the optimistic CMS revision in sync when product image relationships change.
-- The existing helper safely touches both the old and new product IDs.
create trigger product_media_cms_revision
after insert or update or delete on public.product_media
for each row execute function public.touch_product_cms_revision();
