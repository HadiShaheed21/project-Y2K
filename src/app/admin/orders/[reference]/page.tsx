import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';
import { formatInr } from '@/lib/currency';
import { updateOrderFulfilment } from '../actions';

type Props = { params: Promise<{ reference: string }> };
type DeliveryDetails = Record<string, unknown>;

function text(value: unknown, fallback = 'Not provided') {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

async function loadOrder(reference: string) {
  const service = getPaymentServiceClient();
  const { data: order, error } = await service.from('checkout_orders').select('*').eq('reference', reference).maybeSingle();
  if (error) throw new Error('Order data is temporarily unavailable.');
  if (!order) return null;

  const [{ data: items, error: itemError }, { data: attempt, error: attemptError }, { data: profile, error: profileError }] = await Promise.all([
    service.from('checkout_order_items').select('id,product_id,variant_id,product_name,unit_price_paise,quantity').eq('order_id', order.id),
    service.from('payment_attempts').select('provider_order_id,provider_payment_id,status,created_at').eq('order_id', order.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    order.customer_id ? service.from('customer_profiles').select('display_name,phone').eq('user_id', order.customer_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  if (itemError || attemptError || profileError) throw new Error('Order details are temporarily unavailable.');

  const itemRows = items || [];
  const productIds = itemRows.map((item) => item.product_id).filter(Boolean);
  const variantIds = itemRows.map((item) => item.variant_id).filter(Boolean);
  const [{ data: variants, error: variantsError }, { data: mediaLinks, error: mediaError }] = await Promise.all([
    variantIds.length ? service.from('product_variants').select('id,name_en,name_ar,attributes').in('id', variantIds) : Promise.resolve({ data: [], error: null }),
    productIds.length ? service.from('product_media').select('product_id,media_asset_id,display_order,is_primary').in('product_id', productIds).order('display_order', { ascending: true }) : Promise.resolve({ data: [], error: null }),
  ]);
  if (variantsError || mediaError) throw new Error('Product details are temporarily unavailable.');

  const assetIds = (mediaLinks || []).map((media) => media.media_asset_id);
  const { data: assets, error: assetsError } = assetIds.length
    ? await service.from('media_assets').select('id,storage_bucket,storage_path,alt_text').in('id', assetIds)
    : { data: [], error: null };
  if (assetsError) throw new Error('Product media is temporarily unavailable.');
  const imageByProduct = new Map<string, string>();
  for (const link of mediaLinks || []) {
    if (imageByProduct.has(link.product_id)) continue;
    const asset = (assets || []).find((candidate) => candidate.id === link.media_asset_id);
    if (!asset) continue;
    const signed = await service.storage.from(asset.storage_bucket).createSignedUrl(asset.storage_path, 3600);
    if (!signed.error && signed.data?.signedUrl) imageByProduct.set(link.product_id, signed.data.signedUrl);
  }

  let customerEmail = 'Not provided';
  let customerName = profile?.display_name || '';
  if (order.customer_id) {
    const customer = await service.auth.admin.getUserById(order.customer_id);
    if (!customer.error && customer.data.user) {
      customerEmail = customer.data.user.email || customerEmail;
      customerName ||= typeof customer.data.user.user_metadata?.full_name === 'string' ? customer.data.user.user_metadata.full_name : '';
    }
  }
  return { order, items: itemRows, variants: variants || [], imageByProduct, attempt, profile, customerEmail, customerName };
}

export default async function AdminOrderDetailsPage({ params }: Props) {
  const { reference } = await params;
  let result;
  try { result = await loadOrder(reference); } catch (error) {
    if (error instanceof PaymentConfigurationError) return <main className="interior-page"><section className="brand-empty"><h1>Orders unavailable</h1><p>Order management needs the server-only Supabase configuration.</p></section></main>;
    return <main className="interior-page"><section className="brand-empty"><h1>Order unavailable</h1><p>We could not load this order right now.</p></section></main>;
  }
  if (!result) notFound();
  const { order, items, variants, imageByProduct, customerEmail, customerName } = result;
  const delivery = (order.delivery_details || {}) as DeliveryDetails;
  const shipment = (delivery.shipment && typeof delivery.shipment === 'object' ? delivery.shipment : {}) as DeliveryDetails;
  const address = [delivery.address_line_1, delivery.address_line_2, delivery.city, delivery.state, delivery.postal_code].map((value) => typeof value === 'string' ? value.trim() : '').filter(Boolean).join(', ');
  return <main className="interior-page"><header className="interior-heading"><div><Link href="/admin/orders">← All orders</Link><p>PROJECT Y2K / ORDER DETAILS</p><h1>{order.reference}</h1><small>{new Date(order.created_at).toLocaleString('en-IN')}</small></div></header><div className="admin-order-detail-grid"><section className="bag-summary"><h2>Customer</h2><dl className="admin-order-meta"><div><dt>Name</dt><dd>{text(customerName)}</dd></div><div><dt>Email</dt><dd>{customerEmail}</dd></div><div><dt>Phone</dt><dd>{text(delivery.phone, text(result.profile?.phone))}</dd></div><div><dt>Shipping address</dt><dd>{address || 'Address not saved on this order.'}</dd></div></dl></section><section className="bag-summary"><h2>Payment</h2><dl className="admin-order-meta"><div><dt>Status</dt><dd>{order.payment_status}</dd></div><div><dt>Razorpay order ID</dt><dd>{text(result.attempt?.provider_order_id)}</dd></div><div><dt>Razorpay payment ID</dt><dd>{text(result.attempt?.provider_payment_id)}</dd></div><div><dt>Currency</dt><dd>{order.currency}</dd></div></dl></section><section className="bag-summary"><h2>Fulfilment</h2><form action={updateOrderFulfilment} className="admin-order-form"><input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="reference" value={order.reference} /><label>Status<select name="fulfilmentStatus" defaultValue={order.fulfilment_status}>{['pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status}>{status}</option>)}</select></label><label>Carrier<input name="shippingCarrier" defaultValue={order.shipping_carrier || shipment.carrier || ''} placeholder="e.g. Delhivery" /></label><label>Tracking number<input name="trackingNumber" defaultValue={order.tracking_number || shipment.tracking_number || ''} placeholder="Shipment reference" /></label><button type="submit">Save fulfilment</button></form></section><section className="bag-summary admin-order-items"><h2>Products</h2>{items.map((item) => { const variant = variants.find((candidate) => candidate.id === item.variant_id); const image = imageByProduct.get(item.product_id); return <article key={item.id} className="admin-order-item">{image ? <Image src={image} unoptimized width={58} height={72} alt={item.product_name} /> : <div className="admin-order-image-fallback" aria-hidden="true" />}<div><strong>{item.product_name}</strong>{variant && <small>{variant.name_en || JSON.stringify(variant.attributes)}</small>}<small>{item.quantity} × {formatInr(Number(item.unit_price_paise) / 100)}</small></div><b>{formatInr(Number(item.unit_price_paise) * item.quantity / 100)}</b></article>})}<div className="admin-order-totals"><span>Subtotal <b>{formatInr(Number(order.subtotal_paise) / 100)}</b></span><span>Shipping <b>{formatInr(Number(order.delivery_paise) / 100)}</b></span><span>Total <b>{formatInr(Number(order.total_paise) / 100)}</b></span></div></section></div></main>;
}
