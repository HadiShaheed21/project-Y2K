'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { formatInr } from '@/lib/currency';
import { validateOrderCatalog } from '@/lib/validate-order-catalog';
import { ManagedImage } from '@/ui/media/ManagedImage';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

export default function CheckoutPage() {
  const { items, total } = useCart();
  const { products } = useStorefrontData();
  const { locale } = useI18n();
  const [notice, setNotice] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [details, setDetails] = useState({ name: '', email: '', phone: '', address: '' });
  const [addresses, setAddresses] = useState<{ id: string; label: string; recipient_name: string; phone: string; address_line_1: string; address_line_2: string; city: string; state: string; postal_code: string }[]>([]);
  const variants = new Set(products.filter(product => product.variants?.length).map(product => product.id));
  const valid = validateOrderCatalog(items, products, variants);
  useEffect(() => {
    if (!getSupabasePublicConfig()) return;
    const client = createClient(); let active = true;
    async function load() {
      const { data: { user } } = await client.auth.getUser();
      if (!active || !user) return;
      const [profile, saved] = await Promise.all([
        client.from('customer_profiles').select('display_name,phone').eq('user_id', user.id).maybeSingle(),
        client.from('customer_addresses').select('id,label,recipient_name,phone,address_line_1,address_line_2,city,state,postal_code').eq('user_id', user.id).order('is_default', { ascending: false }).order('created_at', { ascending: false }),
      ]);
      if (!active) return;
      setSignedIn(true);
      setAddresses(saved.data || []);
      const first = saved.data?.[0];
      setDetails({ name: profile.data?.display_name || String(user.user_metadata?.display_name || ''), email: user.email || '', phone: profile.data?.phone || first?.phone || '', address: first ? `${first.address_line_1}${first.address_line_2 ? `, ${first.address_line_2}` : ''}, ${first.city}, ${first.state} ${first.postal_code}` : '' });
    }
    void load(); return () => { active = false; };
  }, []);
  return <div className="interior-page"><header className="interior-heading"><div><p>PROJECT Y2K / CHECKOUT</p><h1>Checkout preview</h1></div></header>{!items.length ? <section className="brand-empty"><h2>YOUR BAG IS EMPTY.</h2><p>Find something worth keeping.</p><Link href={`/${locale}/products`}>Explore the collection ↗</Link></section> : <div className="checkout-layout"><form onSubmit={event => { event.preventDefault(); setNotice('Preview only — no order was submitted and no payment was processed.'); }}><p className="checkout-notice">This is a non-transactional preview. No orders or payments are accepted.</p>{!signedIn && <p>Have an account? <Link className="interior-link" href={`/${locale}/account/login?next=/${locale}/checkout`}>Sign in to use saved details ↗</Link></p>}<h2>Customer information</h2>{signedIn && addresses.length > 1 && <label>Saved address<select defaultValue="" onChange={event => { const selected = addresses.find(item => item.id === event.target.value); if (selected) setDetails({ ...details, name: selected.recipient_name, phone: selected.phone, address: `${selected.address_line_1}${selected.address_line_2 ? `, ${selected.address_line_2}` : ''}, ${selected.city}, ${selected.state} ${selected.postal_code}` }); }}><option value="">Choose an address</option>{addresses.map(item => <option key={item.id} value={item.id}>{item.label} · {item.city}</option>)}</select></label>}<label>Name<input required autoComplete="name" value={details.name} onChange={event => setDetails({ ...details, name: event.target.value })} /></label><label>Email<input required type="email" autoComplete="email" value={details.email} onChange={event => setDetails({ ...details, email: event.target.value })} /></label><label>Phone<input required type="tel" autoComplete="tel" value={details.phone} onChange={event => setDetails({ ...details, phone: event.target.value })} /></label><label>Delivery address<textarea required autoComplete="street-address" rows={3} value={details.address} onChange={event => setDetails({ ...details, address: event.target.value })} /></label><button className="interior-button" disabled={!valid}>Review preview</button>{notice && <p role="status">{notice}</p>}</form><aside className="bag-summary"><h2>Your selection</h2>{items.map(item => <div key={`${item.productId}:${item.variantId || ''}`}><span className="checkout-item"><span className="checkout-thumb"><ManagedImage src={item.image} alt={item.name} fill sizes="48px" className="object-contain" /></span><span>{item.name} × {item.quantity}{item.attributes && <small>{Object.values(item.attributes).join(' / ')}</small>}</span></span><strong>{formatInr(item.price * item.quantity)}</strong></div>)}<div><span>Subtotal</span><strong>{formatInr(total)}</strong></div>{!valid && <p role="alert">Your bag contains unavailable or changed items. Review your bag before continuing.</p>}<Link href={`/${locale}/cart`} className="interior-link">Edit bag ↗</Link></aside></div>}</div>;
}
