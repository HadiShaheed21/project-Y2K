import Link from 'next/link';
import Image from 'next/image';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { formatInr } from '@/lib/currency';
import { OrderRefresh } from '@/ui/account/OrderRefresh';

type Details = Record<string, unknown>;
const text = (value: unknown, fallback = 'Not provided') => typeof value === 'string' && value.trim() ? value.trim() : fallback;
const dateText = (value: string) => new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const statuses = ['confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
const labels: Record<string, string> = { confirmed: 'Order Confirmed', processing: 'Processing', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for Delivery', delivered: 'Delivered' };
const statusRank = (status: string) => status === 'pending' ? 0 : Math.max(statuses.indexOf(status), 0);
const trackingUrl = (carrier: string, number: string) => {
  const encoded = encodeURIComponent(number);
  const key = carrier.toLowerCase();
  if (key.includes('delhivery')) return `https://www.delhivery.com/track/package/${encoded}`;
  if (key.includes('blue dart') || key.includes('bluedart')) return `https://www.bluedart.com/tracking?trackno=${encoded}`;
  if (key.includes('dtdc')) return `https://www.dtdc.in/tracking/tracking_results.asp?Ttype=awb_no&strCnno=${encoded}`;
  if (key.includes('india post')) return `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx?articleid=${encoded}`;
  return null;
};

async function loadOrder(reference: string) {
  const client = await createClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) redirect(`/en/account/login?next=${encodeURIComponent(`/en/account/orders/${reference}`)}`);
  const { data: order, error } = await client.from('checkout_orders').select('*').eq('reference', reference).eq('customer_id', user.id).maybeSingle();
  if (error || !order) return null;
  const [itemsResult, attemptsResult] = await Promise.all([
    client.from('checkout_order_items').select('id,product_id,variant_id,product_name,unit_price_paise,quantity').eq('order_id', order.id),
    client.from('payment_attempts').select('status').eq('order_id', order.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const items = itemsResult.data ?? [];
  const productIds = items.map(item => item.product_id).filter(Boolean);
  const variantIds = items.map(item => item.variant_id).filter(Boolean);
  const [mediaResult, variantsResult] = await Promise.all([
    productIds.length ? client.from('product_media').select('product_id,media_asset_id,is_primary,display_order').in('product_id', productIds).order('is_primary', { ascending: false }).order('display_order', { ascending: true }) : Promise.resolve({ data: [], error: null }),
    variantIds.length ? client.from('product_variants').select('id,name_en,attributes').in('id', variantIds) : Promise.resolve({ data: [], error: null }),
  ]);
  const mediaByProduct = new Map<string, string>();
  for (const media of mediaResult.data ?? []) if (!mediaByProduct.has(media.product_id)) mediaByProduct.set(media.product_id, `/api/media/product/${media.product_id}/${media.media_asset_id}`);
  return { order, items, mediaByProduct, variants: variantsResult.data ?? [], paymentAttempt: attemptsResult.data };
}

export default async function CustomerOrderDetailsPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const result = await loadOrder(reference);
  if (!result) notFound();
  const { order, items, mediaByProduct, variants, paymentAttempt } = result;
  const delivery = (order.delivery_details && typeof order.delivery_details === 'object' ? order.delivery_details : {}) as Details;
  const carrier = text(order.shipping_carrier || (delivery.shipment as Details | undefined)?.carrier, '');
  const tracking = text(order.tracking_number || (delivery.shipment as Details | undefined)?.tracking_number, '');
  const current = String(order.fulfilment_status || 'pending').toLowerCase();
  const isException = current === 'cancelled' || current === 'returned';
  const address = [delivery.address_line_1, delivery.address_line_2, delivery.landmark, delivery.city, delivery.district, delivery.state, delivery.postal_code].map(value => typeof value === 'string' ? value.trim() : '').filter(Boolean).join(', ');
  const whatsapp = `https://wa.me/919074571274?text=${encodeURIComponent(`Hello Project Y2K, I need help with order ${order.reference}.`)}`;
  const shipmentLink = carrier && tracking ? trackingUrl(carrier, tracking) : null;
  return <OrderRefresh><main className="interior-page customer-order-page"><header className="interior-heading"><div><Link href="/en/account">← My Orders</Link><p>PROJECT Y2K / ORDER DETAILS</p><h1>#{order.reference}</h1><small>{dateText(order.created_at)}</small></div><Link className="account-button" href={whatsapp}>WhatsApp support ↗</Link></header>
    <div className="customer-order-summary"><div><span>Payment</span><strong>{order.payment_status}</strong></div><div><span>Fulfilment</span><strong>{current}</strong></div><div><span>Total paid</span><strong>{formatInr(Number(order.total_paise) / 100)}</strong></div><div><span>Estimated delivery</span><strong>3–5 business days</strong></div></div>
    <section className="bag-summary order-tracking"><p className="account-kicker">ORDER PROGRESS</p>{isException ? <div className="order-exception"><strong>{current === 'cancelled' ? 'Order cancelled' : 'Order returned'}</strong><span>Contact support if you need help with this order.</span></div> : <ol className="order-timeline">{statuses.map((status, index) => <li className={index <= statusRank(current) ? 'is-complete' : ''} key={status}><span aria-hidden="true">{index <= statusRank(current) ? '✓' : '○'}</span><strong>{labels[status]}</strong></li>)}</ol>}</section>
    <div className="customer-order-grid"><section className="bag-summary"><h2>Shipping & tracking</h2>{carrier && tracking ? <dl className="admin-order-meta"><div><dt>Courier partner</dt><dd>{carrier}</dd></div><div><dt>Tracking number</dt><dd className="tracking-value"><span>{tracking}</span><button type="button" onClick={() => navigator.clipboard?.writeText(tracking)}>Copy</button></dd></div></dl> : <p>Your order is being prepared. Tracking details will appear here once your order has been dispatched.</p>}{shipmentLink && <a className="account-button" href={shipmentLink} target="_blank" rel="noreferrer">Track shipment ↗</a>}</section><section className="bag-summary"><h2>Delivery address</h2><p><strong>{text(delivery.recipient_name)}</strong><br />{text(delivery.phone)}<br />{address || 'Address not saved on this order.'}</p></section></div>
    <section className="bag-summary admin-order-items"><h2>Items</h2>{items.map(item => { const variant = variants.find(candidate => candidate.id === item.variant_id); const image = mediaByProduct.get(item.product_id); return <article className="admin-order-item" key={item.id}><div className="admin-order-image-fallback">{image && <Image src={image} unoptimized width={58} height={72} alt="" />}</div><div><strong>{item.product_name}</strong>{variant && <small>{variant.name_en || JSON.stringify(variant.attributes)}</small>}<small>Qty {item.quantity} × {formatInr(Number(item.unit_price_paise) / 100)}</small></div><b>{formatInr(Number(item.unit_price_paise) * Number(item.quantity) / 100)}</b></article>})}<div className="admin-order-totals"><span>Subtotal <b>{formatInr(Number(order.subtotal_paise) / 100)}</b></span><span>Shipping <b>{formatInr(Number(order.delivery_paise) / 100)}</b></span><span>Discount <b>{formatInr(Number(order.discount_paise || 0) / 100)}</b></span><span>Total <b>{formatInr(Number(order.total_paise) / 100)}</b></span></div></section>
    <footer className="customer-order-links"><Link href={whatsapp} target="_blank">WhatsApp support ↗</Link><Link href="/en/shipping">Shipping policy ↗</Link><Link href="/en/returns">Returns &amp; Exchanges ↗</Link>{paymentAttempt && <span>Payment: {paymentAttempt.status}</span>}</footer>
  </main></OrderRefresh>;
}
