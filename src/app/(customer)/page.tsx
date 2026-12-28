'use client';

import Image from 'next/image';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { ProductCard } from '@/ui/products/ProductCard';

export default function HomePage() {
  const { products: catalog } = useStorefrontData();
  // The homepage intentionally has one catalog surface. Keep only published
  // products and de-duplicate defensive snapshots by their stable id.
  const products = Array.from(
    new Map(catalog.filter(product => product.active).map(product => [product.id, product])).values(),
  );

  const section = (items: typeof products) => {
    if (!items.length) return null;
    return (
      <section className="shop-section studio-collection" key="all-products">
        <div className="shop-heading collection-heading">
          <div>
            <h2 className="all-products-title">All Products</h2>
            <p className="collection-title">THE COLLECTION</p>
          </div>
        </div>
        <div className="shop-grid">
          {items.map(product => (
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
      {section(products)}
    </div>
  );
}
