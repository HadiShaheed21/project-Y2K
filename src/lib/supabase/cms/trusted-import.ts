import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { getAdminAuthorization } from '@/lib/supabase/admin-auth';

/** A service client is available only after verifying a staging owner session. */
export async function getTrustedStagingImportClient() {
  if (!legacyImportEnabled()) throw new Error('Legacy import is disabled pending an independent security review.');
  const auth = await getAdminAuthorization();
  if (auth.status !== 'authorized' || auth.role !== 'owner') throw new Error('An active owner session is required.');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || /[<>]/.test(key)) throw new Error('Trusted staging import is not configured.');
  const url = process.env.PROJECT_Y2K_TRUSTED_IMPORT_URL;
  if (!url) throw new Error('Trusted import URL is not configured.');
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { data: version, error } = await client.rpc('trusted_import_boundary_version');
  if (error || version !== 1) throw new Error('The trusted import security migration is not installed; no import writes were attempted.');
  return { ownerId: auth.userId, client };
}

function legacyImportEnabled(): boolean { return false; }
