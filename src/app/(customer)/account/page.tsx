'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { formatInr } from '@/lib/currency';

type Address = { id: string; label: string; recipient_name: string; phone: string; address_line_1: string; address_line_2: string; city: string; state: string; postal_code: string; is_default: boolean };
type Order = { id: string; reference: string; created_at: string; payment_status: string; fulfilment_status: string; total_paise: number; currency: string };
const emptyAddress = { label: 'Home', recipient_name: '', phone: '', address_line_1: '', address_line_2: '', city: '', state: '', postal_code: '' };

export default function AccountPage() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [address, setAddress] = useState(emptyAddress);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const configured = !!getSupabasePublicConfig();

  useEffect(() => {
    if (!configured) return;
    const client = createClient();
    let active = true;
    async function load() {
      const { data: { user }, error: authError } = await client.auth.getUser();
      if (!active) return;
      if (authError || !user) { setLoading(false); return; }
      setUserId(user.id); setEmail(user.email || '');
      const [profile, savedAddresses, savedOrders] = await Promise.all([
        client.from('customer_profiles').select('display_name,phone').eq('user_id', user.id).maybeSingle(),
        client.from('customer_addresses').select('id,label,recipient_name,phone,address_line_1,address_line_2,city,state,postal_code,is_default').eq('user_id', user.id).order('created_at', { ascending: false }),
        client.from('checkout_orders').select('id,reference,created_at,payment_status,fulfilment_status,total_paise,currency').eq('customer_id', user.id).order('created_at', { ascending: false }),
      ]);
      if (!active) return;
      setName(profile.data?.display_name || String(user.user_metadata?.display_name || ''));
      setPhone(profile.data?.phone || '');
      setAddresses(savedAddresses.data || []); setOrders(savedOrders.data || []);
      if (profile.error || savedAddresses.error || (savedOrders.error && savedOrders.error.code !== 'PGRST205')) setMessage('Some account details could not be loaded. Please try refreshing.');
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [configured]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault(); if (busy || !userId) return; setBusy(true); setMessage('');
    const { error } = await createClient().from('customer_profiles').upsert({ user_id: userId, display_name: name.trim(), phone: phone.trim() }, { onConflict: 'user_id' });
    setMessage(error ? 'Could not save your information. Please try again.' : 'Personal information saved.'); setBusy(false);
  }
  async function addAddress(event: FormEvent) {
    event.preventDefault(); if (busy || !userId) return; setBusy(true); setMessage('');
    const client = createClient();
    const { data, error } = await client.from('customer_addresses').insert({ ...address, user_id: userId, is_default: addresses.length === 0 }).select('id,label,recipient_name,phone,address_line_1,address_line_2,city,state,postal_code,is_default').single();
    if (error) setMessage('Could not save the address. Check the details and try again.');
    else { setAddresses([data, ...addresses]); setAddress(emptyAddress); setMessage('Address saved.'); }
    setBusy(false);
  }
  async function removeAddress(id: string) {
    if (busy) return; setBusy(true);
    const { error } = await createClient().from('customer_addresses').delete().eq('id', id).eq('user_id', userId);
    if (error) setMessage('Could not remove this address.'); else setAddresses(addresses.filter(item => item.id !== id));
    setBusy(false);
  }
  async function signOut() {
    if (busy) return; setBusy(true);
    const { error } = await createClient().auth.signOut();
    if (error) { setMessage('Could not sign out. Please try again.'); setBusy(false); return; }
    setUserId(''); setEmail(''); setAddresses([]); setOrders([]); router.replace('/en/account/login'); router.refresh();
  }

  return <main className="account-dashboard"><header className="interior-heading"><div><p>PROJECT Y2K / ACCOUNT</p><h1>Your account</h1></div></header>
    {loading ? <p role="status">Loading your account…</p> : !configured ? <p>Customer accounts are temporarily unavailable.</p> : !userId ? <section className="brand-empty"><h2>YOUR ACCOUNT AWAITS.</h2><p>Sign in to view your details and saved pieces.</p><Link className="account-button" href="/en/account/login">Sign in</Link></section> : <div className="account-dashboard-grid"><div className="account-dashboard-main"><section className="account-panel"><p className="account-kicker">01 / PERSONAL INFORMATION</p><h2>Your details</h2><form onSubmit={saveProfile}><label>Full name<input required value={name} onChange={event => setName(event.target.value)} autoComplete="name" /></label><label>Email<input value={email} readOnly type="email" /></label><label>Phone<input value={phone} onChange={event => setPhone(event.target.value)} type="tel" autoComplete="tel" /></label><button className="account-button" disabled={busy}>Save details</button></form></section>
      <section className="account-panel"><p className="account-kicker">02 / DELIVERY</p><h2>Saved addresses</h2>{addresses.length ? <div className="account-addresses">{addresses.map(item => <article key={item.id}><strong>{item.label}{item.is_default ? ' · Default' : ''}</strong><p>{item.recipient_name} · {item.phone}<br />{item.address_line_1}{item.address_line_2 ? `, ${item.address_line_2}` : ''}<br />{item.city}, {item.state} {item.postal_code}</p><button type="button" disabled={busy} onClick={() => void removeAddress(item.id)}>Remove</button></article>)}</div> : <p>No saved addresses yet.</p>}<form onSubmit={addAddress}><h3>Add an address</h3><label>Label<input required value={address.label} onChange={event => setAddress({ ...address, label: event.target.value })} /></label><label>Recipient<input required value={address.recipient_name} onChange={event => setAddress({ ...address, recipient_name: event.target.value })} /></label><label>Phone<input required type="tel" value={address.phone} onChange={event => setAddress({ ...address, phone: event.target.value })} /></label><label>Address line 1<input required value={address.address_line_1} onChange={event => setAddress({ ...address, address_line_1: event.target.value })} /></label><label>Address line 2<input value={address.address_line_2} onChange={event => setAddress({ ...address, address_line_2: event.target.value })} /></label><div className="account-form-row"><label>City<input required value={address.city} onChange={event => setAddress({ ...address, city: event.target.value })} /></label><label>State<input required value={address.state} onChange={event => setAddress({ ...address, state: event.target.value })} /></label><label>PIN code<input required inputMode="numeric" pattern="[0-9]{6}" value={address.postal_code} onChange={event => setAddress({ ...address, postal_code: event.target.value })} /></label></div><button className="account-button" disabled={busy}>Save address</button></form></section>
      <section className="account-panel"><p className="account-kicker">03 / ORDERS</p><h2>Order history</h2>{orders.length ? orders.map(order => <Link href={`/en/account/orders/${encodeURIComponent(order.reference)}`} className="account-order" key={order.id}><div><strong>#{order.reference}</strong><small>{new Date(order.created_at).toLocaleDateString('en-IN')}</small></div><div><span>Order: {order.fulfilment_status}</span><span>Payment: {order.payment_status}</span><strong>{formatInr(order.total_paise / 100)}</strong></div><span aria-hidden="true">↗</span></Link>) : <p>No orders have been placed with this account.</p>}</section></div>
      <aside className="account-panel account-actions"><p className="account-kicker">04 / YOUR SELECTION</p><h2>Account settings</h2><Link href="/en/wishlist">Saved wishlist ↗</Link><Link href="/en/checkout">Shopping bag and checkout ↗</Link><Link href="/en/account/reset-password">Change password ↗</Link><p>Signed in as {email}</p><button type="button" onClick={() => void signOut()} disabled={busy}>Sign out ↗</button></aside></div>}
    {message && <p className="account-message" role="status">{message}</p>}
  </main>;
}
