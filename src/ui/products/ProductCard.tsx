'use client';
import Link from 'next/link';
import { Heart, Plus } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { formatKwd } from '@/lib/currency';
import { ManagedImage } from '@/ui/media/ManagedImage';
interface Props { image:string; name:string; nameAr?:string; productId?:string; originalPrice:number; price:number; discountPercent:number; isBestseller?:boolean; isNew?:boolean; badgeLabel?:string; onWishlist?:()=>void; onAddToCart?:()=>void; className?:string; href?:string }
export function ProductCard({image,name,productId,price,isNew,href,className='',onWishlist}:Props) { const {locale}=useI18n(); const wishlist=useWishlist(); const {products}=useStorefrontData(); const product=products.find(p=>p.id===productId); const link=href ? `/${locale}${href}` : `/${locale}/products/${product?.slug || productId}`; const sold=product ? (product.variants?.length ? !product.variants.some(v=>v.active&&v.stock>0) : product.stock<=0) : false; return <article className={`product-tile ${className}`}><div className="product-photo"><Link href={link} aria-label={`View ${name}`}><ManagedImage src={image} alt={name} fill sizes="(max-width: 767px) 50vw, 20vw" className="object-cover"/></Link><div className="product-flags">{sold?'SOLD OUT':product?.flashSale?'LIMITED DROP':isNew?'NEW IN':''}</div><button className="product-heart" aria-label={`Save ${name}`} aria-pressed={productId ? wishlist.isIn(productId):false} onClick={()=>onWishlist ? onWishlist() : productId && wishlist.toggle(productId)}><Heart size={17} fill={productId && wishlist.isIn(productId)?'currentColor':'none'}/></button><Link className="product-quick" href={link} aria-label={`View ${name} options`}><Plus size={18}/></Link></div><Link href={link} className="product-name">{name}</Link><p className="product-price">{formatKwd(price)}</p></article>; }
