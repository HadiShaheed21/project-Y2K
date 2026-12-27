'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useCart } from '@/context/CartContext';
import { useStorefrontData } from '@/context/StorefrontDataContext';
import { useI18n } from '@/lib/i18n';
import { formatInr } from '@/lib/currency';
import { validateOrderCatalog } from '@/lib/validate-order-catalog';
import { ManagedImage } from '@/ui/media/ManagedImage';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

type SavedAddress = {
  id: string; label: string; recipient_name: string; phone: string;
  address_line_1: string; address_line_2: string; city: string;
  state: string; postal_code: string; is_default?: boolean;
};
type AddressForm = Omit<SavedAddress, 'id' | 'is_default'>;
const emptyAddress: AddressForm = { label: 'Home', recipient_name: '', phone: '', address_line_1: '', address_line_2: '', city: '', state: '', postal_code: '' };
type RazorpayOptions = { key: string; amount: number; currency: string; name: string; description: string; order_id: string; prefill: { name: string; email: string; contact: string }; handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => void };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void; on: (event: string, handler: () => void) => void } } }

export default function CheckoutPage() {
  const { items } = useCart();
  const { products } = useStorefrontData();
  const { locale } = useI18n();
  const router = useRouter();
  const [notice, setNotice] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [saveAddress, setSaveAddress] = useState(false);
  const [address, setAddress] = useState<AddressForm>(emptyAddress);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const productIdsWithVariants = useMemo(() => new Set(products.filter(product => product.variants?.length).map(product => product.id)), [products]);
  const validatedItems = useMemo(() => validateOrderCatalog(items, products, productIdsWithVariants), [items, products, productIdsWithVariants]);
  const subtotal = validatedItems?.reduce((sum, item) => sum + item.price * item.quantity, 0) ?? 0;

  useEffect(() => {
    if (!getSupabasePublicConfig()) return;
    const client = createClient();
    let active = true;
    async function loadCustomer() {
      const { data: { user } } = await client.auth.getUser();
      if (!active || !user) return;
      const [profile, saved] = await Promise.all([
        client.from('customer_profiles').select('display_name,phone').eq('user_id', user.id).maybeSingle(),
        client.from('customer_addresses').select('id,label,recipient_name,phone,address_line_1,address_line_2,city,state,postal_code,is_default').eq('user_id', user.id).order('is_default', { ascending: false }).order('created_at', { ascending: false }),
      ]);
      if (!active) return;
      const savedAddresses = saved.data || [];
      const first = savedAddresses[0];
      setSignedIn(true); setAddresses(savedAddresses); setEmail(user.email || '');
      if (first) {
        setSelectedAddressId(first.id);
        setAddress({ label: first.label, recipient_name: first.recipient_name, phone: profile.data?.phone || first.phone, address_line_1: first.address_line_1, address_line_2: first.address_line_2, city: first.city, state: first.state, postal_code: first.postal_code });
      } else {
        setAddress(current => ({ ...current, recipient_name: String(profile.data?.display_name || user.user_metadata?.display_name || ''), phone: profile.data?.phone || '' }));
      }
    }
    void loadCustomer();
    return () => { active = false; };
  }, []);

  function chooseAddress(id: string) {
    setSelectedAddressId(id);
    const selected = addresses.find(item => item.id === id);
    if (selected) setAddress({ label: selected.label, recipient_name: selected.recipient_name, phone: selected.phone, address_line_1: selected.address_line_1, address_line_2: selected.address_line_2, city: selected.city, state: selected.state, postal_code: selected.postal_code });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signedIn) {
      router.replace(`/${locale}/account/login?next=/${locale}/checkout`);
      return;
    }
    if (!validatedItems || busy) return;
    setBusy(true); setNotice('');
    const validation = await fetch('/api/checkout/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
    if (!validation.ok) {
      setNotice(validation.status === 409
        ? 'Your bag changed while you were shopping. Return to your bag and review the current selection.'
        : 'The catalog could not be verified right now. Please try again.');
      setBusy(false);
      return;
    }
    if (signedIn && saveAddress) {
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (user) {
        const { error } = await client.from('customer_addresses').insert({ ...address, user_id: user.id, is_default: addresses.length === 0 });
        if (error) { setNotice('We could not save this address. Review the details and try again.'); setBusy(false); return; }
      }
    }
    const createOrder = await fetch('/api/checkout/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        idempotencyKey: crypto.randomUUID(),
        delivery: { ...address, email },
      }),
    });
    const orderData = await createOrder.json() as { error?: string; keyId?: string; orderId?: string; reference?: string; amount?: number; currency?: string };
    if (!createOrder.ok || !orderData.keyId || !orderData.orderId || !orderData.amount) {
      setNotice(orderData.error === 'test_payment_not_configured'
        ? 'Test payments are not configured yet. Add the approved Razorpay test credentials on the server.'
        : orderData.error === 'payment_provider_unavailable' || orderData.error === 'payment_provider_invalid'
          ? 'Razorpay rejected the test configuration. No payment was started.'
          : 'We could not create the order. Your bag was not charged.');
      setBusy(false);
      return;
    }
    if (!window.Razorpay) await new Promise<void>((resolve, reject) => {
      const existingScript = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout]');
      if (existingScript) {
        existingScript.addEventListener('load', () => resolve(), { once: true });
        existingScript.addEventListener('error', () => reject(new Error('payment_script_unavailable')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.dataset.razorpayCheckout = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('payment_script_unavailable'));
      document.body.appendChild(script);
    }).catch(() => undefined);
    if (!window.Razorpay) { setNotice('Razorpay Checkout could not load. No payment was started.'); setBusy(false); return; }
    let checkout: InstanceType<NonNullable<Window['Razorpay']>>;
    try {
      checkout = new window.Razorpay({
      key: orderData.keyId, amount: orderData.amount, currency: orderData.currency || 'INR',
      name: 'PROJECT Y2K', description: 'Project Y2K order ' + orderData.reference, order_id: orderData.orderId,
      prefill: { name: address.recipient_name, email, contact: address.phone },
      handler: async response => {
        const verify = await fetch('/api/payments/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(response) });
        const result = await verify.json() as { reference?: string };
        window.location.href = result.reference ? '/' + locale + '/checkout/confirmation?reference=' + encodeURIComponent(result.reference) : '/' + locale + '/checkout';
      },
      });
      checkout.on('payment.failed', () => { setNotice('Payment failed or was cancelled. Your reserved stock will be released.'); setBusy(false); });
      checkout.open();
    } catch {
      setNotice('Razorpay Checkout could not be initialized. No payment was started.');
      setBusy(false);
    }
  }

  return (
    <div className="interior-page checkout-page">
      <header className="interior-heading"><div><p>PROJECT Y2K / CHECKOUT</p><h1>Complete your order</h1></div></header>
      {!items.length ? <section className="brand-empty"><h2>YOUR BAG IS EMPTY.</h2><p>Find something worth keeping.</p><Link href={'/' + locale + '/products'}>Explore the collection ↗</Link></section> : <div className="checkout-layout">
        <form onSubmit={submit}>
          <p className="checkout-notice">Razorpay test checkout is available when approved server credentials are configured. Live payments remain disabled. <Link className="interior-link" href={'/' + locale + '/returns'}>View Returns &amp; Exchanges policy ↗</Link></p>
          {!signedIn && <p role="status">Sign in is required before checkout. <Link className="interior-link" href={'/' + locale + '/account/login?next=/' + locale + '/checkout'}>Sign in to continue ↗</Link></p>}
          <h2>Delivery details</h2>
          {signedIn && addresses.length > 0 && <label>Saved address<select value={selectedAddressId} onChange={event => chooseAddress(event.target.value)}><option value="">Enter a new address</option>{addresses.map(item => <option key={item.id} value={item.id}>{item.label} · {item.city}</option>)}</select></label>}
          <label>Full name<input required autoComplete="name" value={address.recipient_name} onChange={event => setAddress({ ...address, recipient_name: event.target.value })} /></label>
          <label>Email address<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
          <label>Mobile number<input required type="tel" inputMode="tel" autoComplete="tel" value={address.phone} onChange={event => setAddress({ ...address, phone: event.target.value })} /></label>
          <label>House name and street address<input required autoComplete="street-address" value={address.address_line_1} onChange={event => setAddress({ ...address, address_line_1: event.target.value })} /></label>
          <label>Landmark <span className="checkout-optional">Optional</span><input autoComplete="address-line2" value={address.address_line_2} onChange={event => setAddress({ ...address, address_line_2: event.target.value })} /></label>
          <div className="checkout-form-row"><label>City<input required autoComplete="address-level2" value={address.city} onChange={event => setAddress({ ...address, city: event.target.value })} /></label><label>State<input required autoComplete="address-level1" value={address.state} onChange={event => setAddress({ ...address, state: event.target.value })} /></label><label>PIN code<input required pattern="[0-9]{6}" inputMode="numeric" autoComplete="postal-code" value={address.postal_code} onChange={event => setAddress({ ...address, postal_code: event.target.value })} /></label></div>
          {signedIn && <label className="checkout-check"><input type="checkbox" checked={saveAddress} onChange={event => setSaveAddress(event.target.checked)} /> Save this address for next time</label>}
          <button className="interior-button" disabled={!validatedItems || busy || !signedIn}>{busy ? 'Preparing secure checkout…' : signedIn ? 'Continue to Razorpay test checkout' : 'Sign in to checkout'}</button>
          {notice && <p role="status" className="checkout-feedback">{notice}</p>}
        </form>
        <aside className="bag-summary checkout-summary"><h2>Your selection</h2>{validatedItems?.map(item => <div key={item.productId + ':' + (item.variantId || '')}><span className="checkout-item"><span className="checkout-thumb"><ManagedImage src={item.image} alt={item.name} fill sizes="56px" className="object-contain" /></span><span>{item.name} × {item.quantity}{item.attributes && <small>{Object.values(item.attributes).join(' / ')}</small>}</span></span><strong>{formatInr(item.price * item.quantity)}</strong></div>)}<div><span>Subtotal</span><strong>{formatInr(subtotal)}</strong></div><div><span>Shipping</span><strong>Calculated at confirmation</strong></div><div className="checkout-total"><span>Total</span><strong>{formatInr(subtotal)}</strong></div>{!validatedItems && <p role="alert">One or more items changed or are unavailable. Return to your bag to refresh the selection.</p>}<Link href={'/' + locale + '/cart'} className="interior-link">Edit bag ↗</Link></aside>
      </div>}
    </div>
  );
}
