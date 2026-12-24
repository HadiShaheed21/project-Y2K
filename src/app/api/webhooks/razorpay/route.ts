import { verifyWebhookSignature } from '@/lib/payments/razorpay';
import { getPaymentConfig, getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';

export async function POST(request: Request) {
  try {
    const config = getPaymentConfig();
    const rawBody = Buffer.from(await request.arrayBuffer());
    const signature = request.headers.get('x-razorpay-signature') || '';
    const eventId = request.headers.get('x-razorpay-event-id') || '';
    if (!eventId || !verifyWebhookSignature(rawBody, signature, config.webhookSecret)) return Response.json({ error: 'invalid_webhook' }, { status: 400 });
    const body = JSON.parse(rawBody.toString('utf8')) as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string } }; order?: { entity?: { id?: string } } } };
    const service = getPaymentServiceClient();
    const { error: eventError } = await service.from('payment_webhook_events').insert({ event_id: eventId, event_type: body.event || 'unknown' });
    if (eventError) {
      const { data: existing } = await service.from('payment_webhook_events').select('event_id').eq('event_id', eventId).maybeSingle();
      if (existing) return Response.json({ received: true, duplicate: true });
      return Response.json({ error: 'webhook_storage_unavailable' }, { status: 503 });
    }
    const payment = body.payload?.payment?.entity;
    const providerOrderId = payment?.order_id || body.payload?.order?.entity?.id;
    if (!providerOrderId) {
      await service.from('payment_webhook_events').update({ processed_at: new Date().toISOString() }).eq('event_id', eventId);
      return Response.json({ received: true });
    }
    const { data: attempt } = await service.from('payment_attempts').select('id,order_id').eq('provider_order_id', providerOrderId).maybeSingle();
    if (!attempt) return Response.json({ received: true });
    const { data: order } = await service.from('checkout_orders').select('id,total_paise,reference').eq('id', attempt.order_id).maybeSingle();
    if (!order) return Response.json({ received: true });
    if (body.event === 'payment.captured' || body.event === 'order.paid') {
      if (!payment?.id || payment.status !== 'captured' || payment.amount !== Number(order.total_paise)) return Response.json({ error: 'payment_mismatch' }, { status: 400 });
      await service.from('payment_attempts').update({ provider_payment_id: payment.id, status: 'captured' }).eq('id', attempt.id);
      await service.from('checkout_orders').update({ payment_status: 'paid', fulfilment_status: 'processing' }).eq('id', order.id);
      const { data: orderItems } = await service.from('checkout_order_items').select('id').eq('order_id', order.id);
      await service.from('inventory_reservations').update({ status: 'allocated' }).in('order_item_id', orderItems?.map(item => item.id) || []);
    } else if (body.event === 'payment.failed') {
      await service.from('payment_attempts').update({ provider_payment_id: payment?.id || null, status: 'failed' }).eq('id', attempt.id);
      await service.from('checkout_orders').update({ payment_status: 'failed', fulfilment_status: 'cancelled' }).eq('id', order.id);
      const { data: orderItems } = await service.from('checkout_order_items').select('id').eq('order_id', order.id);
      await service.from('inventory_reservations').update({ status: 'released' }).in('order_item_id', orderItems?.map(item => item.id) || []);
    }
    await service.from('payment_webhook_events').update({ processed_at: new Date().toISOString() }).eq('event_id', eventId);
    return Response.json({ received: true });
  } catch (error) {
    if (error instanceof PaymentConfigurationError) return Response.json({ error: 'test_payment_not_configured' }, { status: 503 });
    return Response.json({ error: 'webhook_unavailable' }, { status: 503 });
  }
}
