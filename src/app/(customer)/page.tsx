'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { ProductCard } from '@/ui/products/ProductCard';

export default function HomePage() {
  const { locale } = useI18n();
  const { products: catalog } = useStorefrontData();
  const products = catalog.filter(product => product.active);

  const section = (title: string, items: typeof products, href: string) => {
    if (!items.length) return null;
    return (
      <section className="shop-section studio-collection" key={title}>
        <div className="shop-heading">
          <div>
            <p className="collection-number">PROJECT Y2K / COLLECTION</p>
            <h2>{title}</h2>
            <p>Objects worth keeping.</p>
          </div>
          <Link href={`/${locale}${href}`}>View all ↗</Link>
        </div>
        <div className="shop-grid">
          {items.slice(0, 6).map(product => (
            <ProductCard
              key={product.id}
              image={product.image}
              name={product.nameEn}
              productId={product.id}
              originalPrice={product.originalPrice}
              price={product.price}
              discountPercent={product.discountPercent}
              isNew={product.isNew}
              href={`/products/${product.slug}`}
            />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="shop-home">
      <section className="landing-hero" aria-label="Project Y2K storefront">
        <picture>
          <source media="(max-width: 767px)" srcSet="/images/landing/project-y2k-storefront-mobile.jpg" />
          <Image
            src="/images/landing/project-y2k-storefront-desktop.jpg"
            alt="Project Y2K store in South Beach, Calicut"
            width={2048}
            height={1152}
            sizes="100vw"
            priority
          />
        </picture>
      </section>
      {section('All Products', products, '/products')}
      {section('Watch Archive', products.filter(product => product.categoryId === 'watches'), '/search?category=watches')}
      {section('New Arrivals', products.filter(product => product.isNew), '/search?sort=newest')}
      {section('Limited Drops', products.filter(product => product.flashSale), '/search?collection=limited-drop')}
      {section('Accessories Edit', products.filter(product => product.categoryId === 'accessories'), '/search?category=accessories')}
      {section('Selected Streetwear', products.filter(product => product.categoryId === 'streetwear'), '/search?category=streetwear')}
    </div>
  );
}
