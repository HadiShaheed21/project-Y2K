'use client';

import { useEffect, useState } from 'react';
import type { AdminStoreData } from '@/lib/admin-repository';
import { getRemoteCmsMode, loadRemoteAdminStore } from '@/app/admin/cms-actions';

/** Load one explicit data source; a failed remote load never falls back silently. */
export function useAdminWebsiteStore() {
  const [store, setStore] = useState<AdminStoreData | null>(null);
  const [mode, setMode] = useState<'loading' | 'local' | 'remote' | 'error'>('loading');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const remote = await getRemoteCmsMode();
        if (!remote) throw new Error('Configure the independent Project Y2K Supabase connection before using the CMS.');
        const data = await loadRemoteAdminStore();
        if (active) { setStore(data); setMode('remote'); }
      } catch (reason) {
        if (active) { setError(reason instanceof Error ? reason.message : 'Could not load CMS data.'); setMode('error'); }
      }
    })();
    return () => { active = false; };
  }, []);
  const refresh = async () => { setStore(await loadRemoteAdminStore()); };
  return { store, mode, error, refresh };
}
