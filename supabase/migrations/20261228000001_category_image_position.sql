-- Category cover focal point for editorial cards. Additive and reversible.
alter table public.categories
  add column if not exists image_position text not null default 'center';

alter table public.categories
  drop constraint if exists categories_image_position_check;

alter table public.categories
  add constraint categories_image_position_check
  check (image_position in ('top', 'center', 'bottom'));
