'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bookmark, Minus, Plus } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { formatKwd } from '@/lib/currency';
import { ManagedImage } from '@/ui/media/ManagedImage';
import { ProductCard } from '@/ui/products/ProductCard';
import type { DemoProduct } from '@/services/products-extended';

type ProductWithRemoteId = DemoProduct & { remoteId?: string };
type VariantWithRemoteId = { id: string; remoteId?: string; active: boolean; attributes: Record<string, string>; priceAdjustment: number; stock: number; nameEn?: string };

export default function ProductDetailClient({ product, initialVariantId, variantAvailability }: { product: DemoProduct; initialVariantId?: string; variantAvailability: 'local' | 'available' | 'unavailable' }) {
  const { locale } = useI18n();
  const router = useRouter();
  const store = useStorefrontData();
  const cart = useCart();
  const wishlist = useWishlist();
  const current = store.products.find((item) => item.id === product.id);
  const [variantId, setVariantId] = useState(initialVariantId || '');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [message, setMessage] = useState('');

  if (!current) return null;

  const currentWithRemote = current as ProductWithRemoteId;
  const variants = (current.variants || []).filter((variant): variant is VariantWithRemoteId => variant.active);
  const effectiveVariantId = variantId || (variants.length === 1 ? variants[0].id : '');
  const selected = variants.find((variant) => variant.id === effectiveVariantId || variant.remoteId === effectiveVariantId);
  const images = current.mediaIds?.length ? current.mediaIds : [current.image];
  const stock = selected?.stock ?? current.stock;
  const productIds = new Set([current.id, currentWithRemote.remoteId, product.remoteId].filter((id): id is string => Boolean(id)));
  const variantIds = new Set([selected?.id, selected?.remoteId].filter((id): id is string => Boolean(id)));
  const existing = cart.items.filter((item) => productIds.has(item.productId) && (!selected ? !item.variantId : variantIds.has(item.variantId || ''))).reduce((sum, item) => sum + item.quantity, 0);
  const hasVariants = (current.variants?.length ?? 0) > 0;
  const hasSelectableVariants = variants.length > 0;
  const inventoryAvailable = stock > 0;
  const blocked = variantAvailability === 'unavailable' || !current.active || (hasVariants && !hasSelectableVariants) || (hasSelectableVariants && !selected) || !inventoryAvailable || stock <= existing;
  const purchaseExplanation = variantAvailability === 'unavailable' ? 'This item is currently unavailable.' : !current.active ? 'This item is no longer available.' : hasVariants && !hasSelectableVariants ? 'No purchase options are currently in stock.' : hasSelectableVariants && !selected ? 'Choose an available option to continue.' : !inventoryAvailable ? 'Sold out.' : stock <= existing ? 'You already have the available stock in your bag.' : '';
  const related = store.products.filter((item) => item.active && item.categoryId === current.categoryId && item.id !== current.id).slice(0, 6);

  const add = (checkout = false) => {
    if (blocked || quantity > stock - existing || (!selected && hasSelectableVariants)) return;
    cart.add({ productId: current.id, variantId: selected?.id, name: current.nameEn, nameAr: current.nameAr, price: current.price + (selected?.priceAdjustment ?? 0), quantity, image: current.image, attributes: selected?.attributes });
    setMessage('Added to your bag.');
    if (checkout) router.push(`/${locale}/checkout`);
  };

  return (
    <div className="detail-page">
      <nav className="detail-breadcrumb"><Link href={`/${locale}/products`}>Collection</Link> / {current.nameEn}</nav>
      <div className="detail-layout">
        <div>
          <div className="detail-gallery" onScroll={(event) => { if (window.innerWidth < 768) setActiveImage(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth)); }}>
            {images.map((src, index) => <div className="detail-image" key={`${src}-${index}`}><ManagedImage src={src} alt={`${current.nameEn} image ${index + 1}`} fill sizes="(max-width:767px) 100vw, 34vw" className="object-contain" /></div>)}
          </div>
          {images.length > 1 && <div className="detail-dots">{images.map((_, index) => <button key={index} aria-label={`View image ${index + 1}`} aria-current={activeImage === index} onClick={() => { setActiveImage(index); document.querySelector('.detail-gallery')?.scrollTo({ left: index * (document.querySelector('.detail-gallery')?.clientWidth || 0), behavior: 'smooth' }); }} />)}</div>}
        </div>
        <section className="detail-info">
          <p className="detail-label">PROJECT Y2K / {current.categoryId.toUpperCase()}</p>
          <div className="detail-title"><h1>{current.nameEn}</h1><button aria-label="Toggle wishlist" aria-pressed={wishlist.isIn(current.id)} onClick={() => wishlist.toggle(current.id)}><Bookmark fill={wishlist.isIn(current.id) ? 'currentColor' : 'none'} size={20} /></button></div>
          <p className="detail-price">{formatKwd(current.price + (selected?.priceAdjustment ?? 0))}</p>
          <p className="detail-stock">{blocked ? purchaseExplanation : 'Available'}</p>
          {variants.length > 0 && <fieldset className="detail-variants"><legend>Choose an option</legend>{variants.map((variant) => <button key={variant.id} disabled={variant.stock <= 0} aria-pressed={selected?.id === variant.id} onClick={() => { setVariantId(variant.id); setQuantity(1); }}>{Object.values(variant.attributes).join(' / ') || variant.nameEn || 'Option'}</button>)}</fieldset>}
          <div className="detail-quantity"><span>Quantity</span><button aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={14} /></button><span>{quantity}</span><button aria-label="Increase quantity" disabled={quantity >= stock - existing} onClick={() => setQuantity(quantity + 1)}><Plus size={14} /></button></div>
          <button className="detail-add" disabled={blocked || quantity > stock - existing} onClick={() => add()}>{blocked ? purchaseExplanation.toUpperCase() : 'ADD TO BAG'}</button>
          <button className="detail-buy" disabled={blocked || quantity > stock - existing} onClick={() => add(true)}>BUY NOW</button>
          {message && <p role="status" className="detail-feedback">{message} <Link href={`/${locale}/cart`}>View bag ↗</Link></p>}
          <section className="detail-description"><h2>Description</h2><p>{current.descriptionEn || 'Details will be added when available.'}</p></section>
          {process.env.NODE_ENV === 'development' && current.id.startsWith('preview-') && <p className="detail-preview">Development preview · illustrative product, not available for purchase.</p>}
        </section>
      </div>
      {related.length > 0 && <section className="detail-related"><div className="interior-heading"><div><p>THE COLLECTION</p><h2>You may also like</h2></div></div><div className="collection-grid">{related.map((item) => <ProductCard key={item.id} productId={item.id} image={item.image} name={item.nameEn} price={item.price} originalPrice={item.originalPrice} discountPercent={item.discountPercent} href={`/products/${item.slug}`} />)}</div></section>}
    </div>
  );
}
