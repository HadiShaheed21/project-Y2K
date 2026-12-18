-- Private media is delivered only by server code with the Supabase service-role
-- credential. The signer needs metadata lookup access; browser roles retain the
-- existing RLS-only public relationship checks and Storage remains private.
grant usage on schema public to service_role;
grant select on table public.media_assets to service_role;
