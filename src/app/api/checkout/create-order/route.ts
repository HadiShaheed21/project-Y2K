import { createHash, randomBytes } from 'node:crypto';
import { readPublicCmsSnapshot } from '@/lib/supabase/cms/repository';
import { mapCmsSnapshotToLocalShape } from '@/lib/supabase/cms/mappers';
import { validateOrderCatalog } from '@/lib/validate-order-catalog';
import { toInrPaise } from '@/lib/currency';
import { createClient } from '@/lib/supabase/server';
import { basicAuth, getPaymentConfig, getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';
import type { CartItem } from '@/lib/cart';

function sha256(value: string) { return createHash('sha256').update(value).digest('hex'); }
function cleanDetails(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const details = value as Record<string, unknown>;
  const fields = ['recipient_name', 'phone', 'address_line_1', 'address_line_2', 'city', 'state', 'postal_code'];
  const requiredFields = fields.filter(field => field !== 'address_line_2');
  if (requiredFields.some(field => typeof details[field] !== 'string' || String(details[field]).trim().length === 0 || String(details[field]).length > 300)) return null;
  if (details.address_line_2 !== undefined && (typeof details.address_line_2 !== 'string' || String(details.address_line_2).length > 300)) return null;
  return Object.fromEntries(fields.map(field => [field, typeof details[field] === 'string' ? String(details[field]).trim() : '']));
}

export async function POST(request: Request) {
  try {
    const serverClient = await createClient();
    const { data: { user }, error: authError } = await serverClient.auth.getUser();
    if (authError || !user || user.is_anonymous) return Response.json({ error: 'login_required' }, { status: 401 });
    const customerId = user.id;
    const config = getPaymentConfig();
    const body = await request.json() as { items?: CartItem[]; delivery?: unknown; idempotencyKey?: unknown };
    const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : '';
    if (!/^[A-Za-z0-9._:-]{16,128}$/.test(idempotencyKey) || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) return Response.json({ error: 'invalid_request' }, { status: 400 });
    const delivery = cleanDetails(body.delivery);
    if (!delivery) return Response.json({ error: 'invalid_delivery_details' }, { status: 400 });

    const snapshot = await readPublicCmsSnapshot();
    const store = mapCmsSnapshotToLocalShape(snapshot);
    const validated = validateOrderCatalog(body.items, store.products, new Set());
    if (!validated) return Response.json({ error: 'catalog_changed' }, { status: 409 });
    const subtotalPaise = toInrPaise(validated.reduce((sum, item) => sum + item.price * item.quantity, 0));
    const configuredDelivery = Number(process.env.CHECKOUT_SHIPPING_PAISE || 0);
    const deliveryPaise = Number.isSafeInteger(configuredDelivery) && configuredDelivery >= 0 ? configuredDelivery : 0;
    const totalPaise = subtotalPaise + deliveryPaise;
    const guestToken = randomBytes(32).toString('base64url');
    const lines = validated.map(item => {
      const product = store.products.find(candidate => candidate.id === item.productId || candidate.remoteId === item.productId);
      const variant = product?.variants?.find(candidate => candidate.id === item.variantId || candidate.remoteId === item.variantId);
      if (!product?.remoteId || (item.variantId && !variant?.remoteId)) throw new Error('catalog_changed');
      return { product_id: product.remoteId, variant_id: variant?.remoteId || null, product_name: item.name, unit_price_paise: toInrPaise(item.price), quantity: item.quantity };
    });
    const reference = 'PY2K-' + Date.now().toString(36).toUpperCase() + '-' + randomBytes(4).toString('hex').toUpperCase();
    const service = getPaymentServiceClient();
    const { data: created, error: createError } = await service.rpc('create_checkout_order_transactional', {
      p_reference: reference, p_customer_id: customerId, p_guest_access_token_hash: sha256(guestToken), p_idempotency_key_hash: sha256(customerId + ':' + idempotencyKey), p_delivery_details: delivery, p_lines: lines, p_subtotal_paise: subtotalPaise, p_delivery_paise: deliveryPaise, p_discount_paise: 0, p_tax_paise: 0, p_total_paise: totalPaise, p_reservation_expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });
    if (createError || !Array.isArray(created) || !created[0]?.order_id) return Response.json({ error: 'order_unavailable' }, { status: 503 });
    const orderId = created[0].order_id as string;
    const orderReference = created[0].order_reference as string;
    const { data: existingAttempt } = await service.from('payment_attempts').select('provider_order_id,status').eq('order_id', orderId).maybeSingle();
    if (existingAttempt?.provider_order_id) return Response.json({ keyId: config.keyId, orderId: existingAttempt.provider_order_id, reference: orderReference, amount: totalPaise, currency: 'INR' });
    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: basicAuth(config.keyId, config.keySecret), 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: totalPaise, currency: 'INR', receipt: orderReference, notes: { project: 'project-y2k', order_reference: orderReference } }), cache: 'no-store' });
    if (!razorpayResponse.ok) {
      await service.from('checkout_orders').update({ payment_status: 'failed', fulfilment_status: 'cancelled' }).eq('id', orderId);
      const { data: orderItems } = await service.from('checkout_order_items').select('id').eq('order_id', orderId);
      await service.from('inventory_reservations').update({ status: 'released' }).in('order_item_id', orderItems?.map(item => item.id) || []);
      return Response.json({ error: 'payment_provider_unavailable' }, { status: 502 });
    }
    const razorpayOrder = await razorpayResponse.json() as { id?: string; amount?: number; currency?: string };
    if (!razorpayOrder.id || razorpayOrder.amount !== totalPaise || razorpayOrder.currency !== 'INR') return Response.json({ error: 'payment_provider_invalid' }, { status: 502 });
    const { error: attemptError } = await service.from('payment_attempts').insert({ order_id: orderId, provider_order_id: razorpayOrder.id, status: 'pending' });
    if (attemptError) {
      // A concurrent retry may have created the attempt between our read and insert.
      const { data: concurrentAttempt } = await service.from('payment_attempts').select('provider_order_id').eq('order_id', orderId).maybeSingle();
      if (concurrentAttempt?.provider_order_id) return Response.json({ keyId: config.keyId, orderId: concurrentAttempt.provider_order_id, reference: orderReference, amount: totalPaise, currency: 'INR' });
      return Response.json({ error: 'payment_attempt_unavailable' }, { status: 503 });
    }
    return Response.json({ keyId: config.keyId, orderId: razorpayOrder.id, reference: orderReference, amount: totalPaise, currency: 'INR' });
  } catch (error) {
    if (error instanceof PaymentConfigurationError) return Response.json({ error: 'test_payment_not_configured' }, { status: 503 });
    if (error instanceof Error && error.message === 'catalog_changed') return Response.json({ error: 'catalog_changed' }, { status: 409 });
    return Response.json({ error: 'order_unavailable' }, { status: 503 });
  }
}
