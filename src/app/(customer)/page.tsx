'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { ProductCard } from '@/ui/products/ProductCard';

export default function HomePage() {
  const { locale } = useI18n();
  const { products: catalog, categories } = useStorefrontData();
  // The homepage intentionally has one catalog surface. Keep only published
  // products and de-duplicate defensive snapshots by their stable id.
  const products = Array.from(
    new Map(catalog.filter(product => product.active).map(product => [product.id, product])).values(),
  );
  const collections = categories
    .filter(category => category.active && category.showOnHomepage && products.some(product => product.categoryId === category.id));

  const section = (items: typeof products) => {
    if (!items.length) return null;
    return (
      <section className="shop-section studio-collection" key="all-products">
        <div className="shop-heading collection-heading">
          <div>
            <h2 className="all-products-title">Featured Products</h2>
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

  const collectionDiscovery = collections.length ? (
    <section className="shop-section collection-discovery" aria-labelledby="collection-discovery-title">
      <div className="collection-discovery-heading">
        <h2 id="collection-discovery-title">THE COLLECTION</h2>
      </div>
      <div className="collection-discovery-grid">
        {collections.map((category, index) => (
          <Link className="collection-discovery-card" key={category.id} href={`/${locale}/search?category=${encodeURIComponent(category.id)}`}>
            <div className="collection-discovery-image">
              {category.image ? <Image src={category.image} alt={`${category.titleEn} collection`} fill sizes="(max-width: 767px) 50vw, (max-width: 1100px) 50vw, 33vw" className="object-cover" style={{ objectPosition: category.imagePosition ?? 'center' }} /> : <div className="category-cover-placeholder">No cover image</div>}
              <span>{String(index + 1).padStart(2, '0')}</span>
            </div>
            <div className="collection-discovery-meta">
              <h3>{category.titleEn}</h3>
              <span>Explore Collection ↗</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  ) : null;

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
      {collectionDiscovery}
    </div>
  );
}
