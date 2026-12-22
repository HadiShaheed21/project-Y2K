'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { ManagedImage } from '@/ui/media/ManagedImage';
import { ProductCard } from '@/ui/products/ProductCard';

const photos = [
  { src: '/images/y2k/watch.jpg', alt: 'Silver wristwatch photographed against a dark background' },
  { src: '/images/y2k/watch-alt.jpg', alt: 'Silver watch styled with a dark outfit' },
  { src: '/images/y2k/rings.jpg', alt: 'Hands wearing silver statement rings' },
  { src: '/images/y2k/streetwear.jpg', alt: 'Black streetwear styled against a concrete wall' },
  { src: '/images/y2k/lifestyle.jpg', alt: 'Streetwear in an urban setting' },
];
export default function HomePage() {
  const { locale } = useI18n(); const store = useStorefrontData(); const [slide, setSlide] = useState(0);
  const products = store.products.filter(p => p.active);
  const banners = store.banners.filter(b => b.enabled).sort((a,b) => a.displayOrder-b.displayOrder);
  const banner = banners[slide % (banners.length || 1)];
  const collections = [
    {name:'All Products',slug:'',photo:photos[0],filter:()=>true},
    {name:'Y2K Watches',slug:'watches',photo:photos[1],filter:(p:typeof products[number])=>p.categoryId==='watches'},
    {name:'Accessories',slug:'accessories',photo:photos[2],filter:(p:typeof products[number])=>p.categoryId==='accessories'},
    {name:'Streetwear',slug:'streetwear',photo:photos[3],filter:(p:typeof products[number])=>p.categoryId==='streetwear'},
    {name:'New In',slug:'new-in',photo:photos[4],filter:(p:typeof products[number])=>p.isNew},
    {name:'Limited Drops',slug:'limited-drop',photo:photos[0],filter:(p:typeof products[number])=>p.flashSale},
  ];
  const section = (title:string, items:typeof products, href:string, photo:typeof photos[number]) => <section className="shop-section studio-collection"><div className="shop-heading"><div><p className="collection-number">PROJECT Y2K / ARCHIVE</p><h2>{title}</h2><p>Objects worth keeping.</p></div><Link href={`/${locale}${href}`}>View all ↗</Link></div>{items.length ? <div className="shop-grid">{items.slice(0,6).map(p=><ProductCard key={p.id} image={p.image} name={p.nameEn} productId={p.id} originalPrice={p.originalPrice} price={p.price} discountPercent={p.discountPercent} isNew={p.isNew} href={`/products/${p.slug}`}/>)}</div> : <div className="editorial-empty"><div className="editorial-empty-image"><Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 767px) 100vw, 60vw" className="object-cover"/></div><div><span>PROJECT Y2K / {title.toUpperCase()}</span><p>New finds<br/>are on their way.</p><Link href={`/${locale}${href}`}>Explore collection ↗</Link><small>Editorial photography · not available for purchase</small></div></div>}</section>;
  return <div className="shop-home"><section className="campaign">{banner ? <><div className="campaign-desktop"><ManagedImage src={banner.desktopImage} alt={banner.titleEn} fill sizes="100vw" className="object-cover"/></div><div className="campaign-mobile"><ManagedImage src={banner.mobileImage || banner.desktopImage} alt={banner.titleEn} fill sizes="100vw" className="object-cover"/></div><div className="campaign-caption"><small>PROJECT Y2K / DROP {String(slide + 1).padStart(3, '0')}</small><p>{banner.titleEn}</p><Link href={`/${locale}${banner.destination}`}>{banner.ctaLabelEn || 'SHOP NOW'} ↗</Link></div></> : <><Image src="/images/project-y2k-store.jpg" alt="Project Y2K storefront campaign with two people outside" fill priority sizes="100vw" className="object-cover object-center"/><div className="campaign-caption"><Link href={`/${locale}/products`}>EXPLORE THE COLLECTION ↗</Link></div></>}<div className="campaign-controls"><span>{String(banner ? slide+1 : 1).padStart(2,'0')} / {String(banners.length || 1).padStart(2,'0')}</span><button aria-label="Previous campaign" onClick={()=>setSlide((slide-1+banners.length)%banners.length)} disabled={banners.length<2}>←</button><button aria-label="Next campaign" onClick={()=>setSlide((slide+1)%banners.length)} disabled={banners.length<2}>→</button></div></section>
  <section className="shop-section"><div className="shop-heading"><div><h2>Shop by Category</h2><p>Discover our curated collections</p></div></div><div className="category-strip">{collections.map(c=>{const category=store.categories.find(x=>x.id===c.slug); const count=products.filter(c.filter).length; const href=c.slug==='new-in'?'/search?sort=newest':c.slug==='limited-drop'?'/search?collection=limited-drop':c.slug?`/search?category=${c.slug}`:'/products'; return <Link key={c.name} href={`/${locale}${href}`} className="collection-card">{category?.image && !category.image.endsWith('.svg') ? <ManagedImage src={category.image} alt={c.name} fill sizes="(max-width: 767px) 44vw, 17vw" className="object-cover"/> : <Image src={c.photo.src} alt={c.photo.alt} fill sizes="(max-width: 767px) 44vw, 17vw" className="object-cover"/>}<div className="collection-overlay"><div><strong>{c.name}</strong><small>{count} {count===1?'product':'products'}</small></div></div></Link>})}</div></section>
  <section className="studio-statement"><div className="studio-statement-meta"><span>PROJECT Y2K®</span><span>SOUTH BEACH / CALICUT</span></div><h2>THE PAST<br/><span>HAS A FUTURE.</span></h2><div className="studio-statement-bottom"><p>Vintage finds. Future vibes.</p><Link href={`/${locale}/products`}>EXPLORE THE COLLECTION <span>↗</span></Link></div></section>
  {section('Watch Archive',products.filter(p=>p.categoryId==='watches'),'/search?category=watches',photos[1])}{section('New Arrivals',products.filter(p=>p.isNew),'/search?sort=newest',photos[4])}{section('Limited Drops',products.filter(p=>p.flashSale),'/search?collection=limited-drop',photos[0])}{section('Accessories Edit',products.filter(p=>p.categoryId==='accessories'),'/search?category=accessories',photos[2])}{section('Selected Streetwear',products.filter(p=>p.categoryId==='streetwear'),'/search?category=streetwear',photos[3])}
  <section id="inside" className="shop-section inside"><div className="shop-heading"><div><h2>Inside Project Y2K</h2><p>Rare finds. Limited drops. A different point of view.</p></div></div><div className="inside-grid">{photos.slice(1).map(photo=><div key={photo.src} className="inside-photo"><Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 767px) 50vw, 25vw" className="object-cover"/></div>)}</div><p className="editorial-credit">Editorial photography · images are illustrative and not store inventory</p></section><section id="visit" className="visit"><div><p>COME FIND US</p><h2>Visit Our Store</h2><span>South Beach, Calicut, Kerala</span></div><div className="relative aspect-video w-full overflow-hidden bg-[#dfe2e8]"><Image src="/images/project-y2k-store.jpg" alt="Project Y2K storefront with two people outside" fill sizes="(max-width: 767px) 100vw, 50vw" className="object-cover"/></div></section></div>;
}
