'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/lib/i18n';
import { useStorefrontData } from '@/context/StorefrontDataContext';
const entries=[{name:'Watches',slug:'watches',image:'/images/y2k/watch-alt.jpg'},{name:'Accessories',slug:'accessories',image:'/images/y2k/rings.jpg'},{name:'Streetwear',slug:'streetwear',image:'/images/y2k/streetwear.jpg'}];
export default function CategoriesPage(){const {locale}=useI18n();const {categories}=useStorefrontData();return <div className="interior-page"><header className="interior-heading"><div><p>PROJECT Y2K / EXPLORE</p><h1>Collections</h1></div></header><div className="editorial-categories">{entries.map(e=><Link key={e.slug} href={`/${locale}/search?category=${e.slug}`}><div><Image src={e.image} alt={`Editorial ${e.name.toLowerCase()} photograph`} fill sizes="(max-width: 767px) 50vw, 33vw" className="object-cover"/></div><h2>{e.name}</h2><span>Explore collection ↗</span></Link>)}{categories.filter(c=>c.active&&!entries.some(e=>e.slug===c.id)).map(c=><Link key={c.id} className="extra-category" href={`/${locale}/categories/${c.id}`}><h2>{locale==='ar'?c.titleAr:c.titleEn}</h2><span>Explore collection ↗</span></Link>)}</div><p className="editorial-credit">Editorial photography · images are illustrative and not store inventory</p></div>}
