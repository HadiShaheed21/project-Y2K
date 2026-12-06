'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { createSeedStore, type AdminStoreData } from '@/lib/admin-repository';

const StorefrontDataContext = createContext<AdminStoreData | null>(null);

export function StorefrontDataProvider({ children, initialStore }: { children: ReactNode; initialStore?: AdminStoreData }) {
  const [store] = useState<AdminStoreData>(() => initialStore ?? createSeedStore());
  return <StorefrontDataContext.Provider value={store}>{children}</StorefrontDataContext.Provider>;
}

export function useStorefrontData(): AdminStoreData {
  const store = useContext(StorefrontDataContext);
  if (!store) throw new Error('useStorefrontData must be used within StorefrontDataProvider');
  return store;
}
