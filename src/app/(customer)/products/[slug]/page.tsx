
import type { Metadata } from 'next';

import { getProductBySlug } from '@/services/products-extended';
import CmsProductDetail from './CmsProductDetail';
import { isSupabaseStorefrontEnabled } from '@/lib/storefront-data-source';
import { readPublicCmsSnapshot } from '@/lib/supabase/cms/repository';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createClient } from '@supabase/supabase-js';

export const instant = false;

interface ProductDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    variant?: string | string[];
  }>;
}

export async function generateMetadata({
  params,
}: Pick<ProductDetailPageProps, 'params'>): Promise<Metadata> {
  const { slug } = await params;

  const product = getProductBySlug(slug);

  return {
    title: product
      ? `${product.nameEn} — PROJECT Y2K`
      : 'Product — PROJECT Y2K',
    description:
      product?.descriptionEn ||
      'Shop products at PROJECT Y2K.',
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const { variant } = await searchParams;

  const initialVariantId = Array.isArray(variant)
    ? variant[0]
    : variant;

  let variantAvailability: 'local' | 'available' | 'unavailable' = 'local';
  if (isSupabaseStorefrontEnabled() && (process.env.NODE_ENV !== 'development' || getSupabasePublicConfig())) {
    variantAvailability = 'unavailable';
    try {
      const snapshot = await readPublicCmsSnapshot();
      const product = snapshot.products.find((item) => item.slug === slug || item.id === slug || item.legacy_id === slug);
      if (product) {
        const productVariants = snapshot.variants.filter((item) => item.product_id === product.id);
        let hasVariants = productVariants.length > 0;
        // Public RLS intentionally hides disabled variants. When the
        // server-only key is configured, use it only to distinguish a true
        // no-variant product from a product whose variants are all disabled;
        // it is never required for ordinary no-variant purchases.
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (!hasVariants && serviceRoleKey && !serviceRoleKey.includes('<') && !serviceRoleKey.includes('>')) {
          const serviceClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || '', serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
          const { count } = await serviceClient.from('product_variants').select('id', { count: 'exact', head: true }).eq('product_id', product.id);
          hasVariants = (count ?? 0) > 0;
        }
        const hasPurchasableVariant = productVariants.some((item) => item.enabled && item.stock > 0);
        // The public snapshot is authoritative for published products. A
        // product with no variants uses its own stock; variant products use
        // the stock of at least one enabled variant. No service-role key is
        // needed to decide whether the customer may open the purchase flow.
        if ((!hasVariants && product.stock > 0) || (hasVariants && hasPurchasableVariant)) {
          variantAvailability = 'available';
        }
      }
    } catch {
      // Fail closed if the public catalog or availability cannot be checked.
    }
  }

  return (
    <CmsProductDetail
      slug={slug}
      initialVariantId={initialVariantId}
      variantAvailability={variantAvailability}
    />
  );
}
