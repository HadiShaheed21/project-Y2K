import 'server-only';

/** Supabase is the only CMS source in this independent project. */
export function isSupabaseStorefrontEnabled(): boolean {
  return true;
}
