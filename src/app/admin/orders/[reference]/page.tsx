import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';
import { formatInr } from '@/lib/currency';
import { updateOrderFulfilment } from '../actions';
import { OrderDetailActions } from './OrderDetailActions';

type Props = { params: Promise<{ reference: string }> };
type DeliveryDetails = Record<string, unknown>;
const text = (value: unknown, fallback = 'Not provided') => typeof value === 'string' && value.trim() ? value : fallback;
const logFailure = (table: string, error: { code?: string; hint?: string } | null) => { if (error) console.error(`[admin-order-details] ${table} query failed`, { code: error.code, hint: error.hint }); };

async function loadOrder(reference: string) {
  const service = getPaymentServiceClient();
  const primary = await service.from('checkout_orders').select('*').eq('reference', reference).maybeSingle();
  if (primary.error) { logFailure('checkout_orders', primary.error); throw new Error('Order data is temporarily unavailable.'); }
  if (!primary.data) return null;
  const order = primary.data;
  const itemResult = await service.from('checkout_order_items').select('id,product_id,variant_id,product_name,unit_price_paise,quantity').eq('order_id', order.id); logFailure('checkout_order_items', itemResult.error);
  const attemptResult = await service.from('payment_attempts').select('provider_order_id,provider_payment_id,status,created_at').eq('order_id', order.id).order('created_at', { ascending: false }).limit(1).maybeSingle(); logFailure('payment_attempts', attemptResult.error);
  const profileResult = order.customer_id ? await service.from('customer_profiles').select('display_name,phone').eq('user_id', order.customer_id).maybeSingle() : { data: null, error: null }; logFailure('customer_profiles', profileResult.error);
  const items = itemResult.data || [];
  const productIds = items.map((item) => item.product_id).filter(Boolean);
  const variantIds = items.map((item) => item.variant_id).filter(Boolean);
  const variantsResult = variantIds.length ? await service.from('product_variants').select('id,name_en,name_ar,attributes').in('id', variantIds) : { data: [], error: null }; logFailure('product_variants', variantsResult.error);
  const mediaResult = productIds.length ? await service.from('product_media').select('product_id,media_asset_id,display_order,is_primary').in('product_id', productIds).order('display_order', { ascending: true }) : { data: [], error: null }; logFailure('product_media', mediaResult.error);
  const mediaLinks = mediaResult.data || [];
  const assetIds = mediaLinks.map((media) => media.media_asset_id);
  const assetsResult = assetIds.length ? await service.from('media_assets').select('id,storage_bucket,storage_path,alt_text').in('id', assetIds) : { data: [], error: null }; logFailure('media_assets', assetsResult.error);
  const imageByProduct = new Map<string, string>();
  for (const link of mediaLinks) {
    if (imageByProduct.has(link.product_id)) continue;
    const asset = (assetsResult.data || []).find((candidate) => candidate.id === link.media_asset_id);
    if (!asset) continue;
    try { const signed = await service.storage.from(asset.storage_bucket).createSignedUrl(asset.storage_path, 3600); if (!signed.error && signed.data?.signedUrl) imageByProduct.set(link.product_id, signed.data.signedUrl); } catch (error) { console.error('[admin-order-details] media signing failed', { message: error instanceof Error ? error.message : 'unknown' }); }
  }
  let customerEmail = 'Not provided'; let customerName = profileResult.data?.display_name || '';
  if (order.customer_id) { try { const customer = await service.auth.admin.getUserById(order.customer_id); if (!customer.error && customer.data.user) { customerEmail = customer.data.user.email || customerEmail; customerName ||= typeof customer.data.user.user_metadata?.full_name === 'string' ? customer.data.user.user_metadata.full_name : ''; } else logFailure('auth user', customer.error); } catch (error) { console.error('[admin-order-details] auth user lookup failed', { message: error instanceof Error ? error.message : 'unknown' }); } }
  return { order, items, variants: variantsResult.data || [], imageByProduct, attempt: attemptResult.data, profile: profileResult.data, customerEmail, customerName };
}

export default async function AdminOrderDetailsPage({ params }: Props) {
  const { reference } = await params; let result;
  try { result = await loadOrder(reference); } catch (error) { if (error instanceof PaymentConfigurationError) return <main className="interior-page"><section className="brand-empty"><h1>Orders unavailable</h1><p>Order management needs the server-only Supabase configuration.</p></section></main>; return <main className="interior-page"><section className="brand-empty"><h1>Order unavailable</h1><p>We could not load this order right now.</p><Link href="/admin/orders">Back to orders</Link></section></main>; }
  if (!result) notFound();
  const { order, items, variants, imageByProduct, customerEmail, customerName } = result;
  const delivery = (order.delivery_details || {}) as DeliveryDetails;
  const shipment = (delivery.shipment && typeof delivery.shipment === 'object' ? delivery.shipment : {}) as DeliveryDetails;
  const address = [delivery.address_line_1, delivery.address_line_2, delivery.landmark, delivery.city, delivery.district, delivery.state, delivery.postal_code].map((value) => typeof value === 'string' ? value.trim() : '').filter(Boolean).join(', ');
  const displayAddress = address || 'Address not saved on this order.';
  return <main className="interior-page"><header className="interior-heading"><div><Link href="/admin/orders">← All orders</Link><p>PROJECT Y2K / ORDER DETAILS</p><h1>{order.reference}</h1><small>{new Date(order.created_at).toLocaleString('en-IN')}</small></div><OrderDetailActions address={displayAddress} /></header><div className="admin-order-detail-grid"><section className="bag-summary"><h2>Customer</h2><dl className="admin-order-meta"><div><dt>Name</dt><dd>{text(customerName || delivery.recipient_name)}</dd></div><div><dt>Email</dt><dd>{customerEmail}</dd></div><div><dt>Phone</dt><dd>{text(delivery.phone, text(result.profile?.phone))}</dd></div><div><dt>Shipping address</dt><dd>{displayAddress}</dd></div></dl></section><section className="bag-summary"><h2>Payment</h2><dl className="admin-order-meta"><div><dt>Status</dt><dd>{order.payment_status}</dd></div><div><dt>Razorpay order ID</dt><dd>{text(result.attempt?.provider_order_id)}</dd></div><div><dt>Razorpay payment ID</dt><dd>{text(result.attempt?.provider_payment_id)}</dd></div><div><dt>Currency</dt><dd>{order.currency}</dd></div></dl></section><section className="bag-summary"><h2>Fulfilment</h2><form action={updateOrderFulfilment} className="admin-order-form"><input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="reference" value={order.reference} /><label>Status<select name="fulfilmentStatus" defaultValue={order.fulfilment_status}>{['pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status}>{status}</option>)}</select></label><label>Carrier<input name="shippingCarrier" defaultValue={order.shipping_carrier || shipment.carrier || ''} /></label><label>Tracking number<input name="trackingNumber" defaultValue={order.tracking_number || shipment.tracking_number || ''} /></label><button type="submit">Save fulfilment</button></form></section><section className="bag-summary admin-order-items"><h2>Products</h2>{items.length ? items.map((item) => { const variant = variants.find((candidate) => candidate.id === item.variant_id); const image = imageByProduct.get(item.product_id); return <article key={item.id} className="admin-order-item">{image ? <Image src={image} unoptimized width={58} height={72} alt={item.product_name} /> : <div className="admin-order-image-fallback" aria-hidden="true" />}<div><strong>{item.product_name}</strong>{variant && <small>{variant.name_en || JSON.stringify(variant.attributes)}</small>}<small>{item.quantity} × {formatInr(Number(item.unit_price_paise) / 100)}</small></div><b>{formatInr(Number(item.unit_price_paise) * item.quantity / 100)}</b></article>; }) : <p>No line items were returned for this order.</p>}<div className="admin-order-totals"><span>Subtotal <b>{formatInr(Number(order.subtotal_paise) / 100)}</b></span><span>Shipping <b>{formatInr(Number(order.delivery_paise) / 100)}</b></span><span>Total <b>{formatInr(Number(order.total_paise) / 100)}</b></span></div></section></div></main>;
}
