'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/lib/i18n';
import { useStorefrontData } from '@/context/StorefrontDataContext';

export default function CategoriesPage() {
  const { locale } = useI18n();
  const { categories, products } = useStorefrontData();
  const collections = categories.filter((category) => category.active).filter((category) => products.some((product) => product.active && product.categoryId === category.id));
 return <div className="interior-page"><header className="interior-heading"><div><p>PROJECT Y2K / EXPLORE</p><h1>Collections</h1></div></header><div className="editorial-categories">{collections.map((category) => <Link key={category.id} href={`/${locale}/search?category=${encodeURIComponent(category.id)}`}><div className="category-cover-frame">{category.image ? <Image src={category.image} alt={`${category.titleEn} collection`} fill sizes="(max-width: 767px) 50vw, 33vw" className="object-cover" style={{ objectPosition: category.imagePosition ?? 'center' }} /> : <div className="category-cover-placeholder">No cover image</div>}</div><h2>{locale === 'ar' ? category.titleAr : category.titleEn}</h2><span>Explore Collection ↗</span></Link>)}</div></div>;
}
