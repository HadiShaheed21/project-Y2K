'use client';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { ProductCard } from '@/ui/products/ProductCard';
export default function WishlistPage(){const {locale}=useI18n();const {ids,remove}=useWishlist();const {products}=useStorefrontData();const saved=ids.map(id=>products.find(p=>p.id===id&&p.active)).filter(p=>p!==undefined);const missing=ids.filter(id=>!products.some(p=>p.id===id&&p.active));return <div className="interior-page"><header className="interior-heading"><div><p>PROJECT Y2K / YOUR FINDS</p><h1>Wishlist</h1></div><span>{saved.length} saved</span></header>{!ids.length?<section className="brand-empty"><Bookmark size={26} strokeWidth={1.3}/><h2>SAVE SOMETHING GOOD.</h2><p>Keep your favourite finds in one place.</p><Link href={`/${locale}/products`}>Explore the collection ↗</Link></section>:<><div className="collection-grid">{saved.map(p=><ProductCard key={p.id} productId={p.id} image={p.image} name={p.nameEn} price={p.price} originalPrice={p.originalPrice} discountPercent={p.discountPercent} isNew={p.isNew} href={`/products/${p.slug}`}/>)}</div>{missing.map(id=><div className="unavailable-saved" key={id}><span>A saved item is currently unavailable.</span><button onClick={()=>remove(id)}>Remove</button></div>)}</>}</div>}
