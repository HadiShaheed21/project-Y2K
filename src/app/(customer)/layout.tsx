import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies, headers } from 'next/headers';
import { I18nProvider } from '@/lib/i18n';
import { Navbar } from '@/ui/common/Navbar';
import { Footer } from '@/ui/common/Footer';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { StorefrontDataProvider } from '@/context/StorefrontDataContext';
import { createSeedStore } from '@/lib/admin-repository';
import { mapCmsSnapshotToLocalShape } from '@/lib/supabase/cms/mappers';
import { readPublicCmsSnapshot } from '@/lib/supabase/cms/repository';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createDevelopmentCatalog } from '@/lib/development-catalog';

export const instant = false;

export const metadata: Metadata = {
  title: 'PROJECT Y2K — Vintage Finds. Future Vibes.',
  description: 'Y2K watches, accessories and selected streetwear in South Beach, Calicut.',
};

export default async function CustomerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const requestHeaders = await headers();
  const headerLocale = requestHeaders.get('x-storefront-locale');
  const locale = (headerLocale === 'en' || headerLocale === 'ar'
    ? headerLocale
    : cookieStore.get('locale')?.value) as 'en' | 'ar' | undefined || 'en';
  // A configured project is the only catalog source. The empty seed merely
  // keeps the unconfigured starter screen renderable before setup.
  let initialStore = createSeedStore();
  if (getSupabasePublicConfig()) initialStore = mapCmsSnapshotToLocalShape(await readPublicCmsSnapshot());
  else if (process.env.NODE_ENV === 'development') initialStore = createDevelopmentCatalog();

  return (
    <CartProvider>
      <WishlistProvider>
        <StorefrontDataProvider initialStore={initialStore}>
        <I18nProvider locale={locale}>
          <div className="customer-shell min-h-screen flex flex-col bg-white text-slate-900">
            <Navbar />
            {process.env.NODE_ENV === 'development' && !getSupabasePublicConfig() && <div className="preview-notice">DEVELOPMENT PREVIEW · Illustrative products and prices · No orders accepted</div>}
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </I18nProvider>
        </StorefrontDataProvider>
      </WishlistProvider>
    </CartProvider>
  );
}
