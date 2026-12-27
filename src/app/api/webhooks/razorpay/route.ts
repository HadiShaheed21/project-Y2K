import { verifyWebhookSignature } from '@/lib/payments/razorpay';
import { getPaymentConfig, getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';

type WebhookBody = {
  event?: string;
  payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } }; order?: { entity?: { id?: string } } };
};

export async function POST(request: Request) {
  try {
    const config = getPaymentConfig();
    const rawBody = Buffer.from(await request.arrayBuffer());
    const signature = request.headers.get('x-razorpay-signature') || '';
    const eventId = request.headers.get('x-razorpay-event-id') || '';
    if (!eventId || !verifyWebhookSignature(rawBody, signature, config.webhookSecret)) return Response.json({ error: 'invalid_webhook' }, { status: 400 });
    const body = JSON.parse(rawBody.toString('utf8')) as WebhookBody;
    const service = getPaymentServiceClient();
    const { data: shouldProcess, error: claimError } = await service.rpc('claim_payment_webhook_event', { p_event_id: eventId, p_event_type: body.event || 'unknown' });
    if (claimError) return Response.json({ error: 'webhook_storage_unavailable' }, { status: 503 });
    if (shouldProcess !== true) return Response.json({ received: true, duplicate: true });

    const markProcessed = async () => {
      const { error } = await service.from('payment_webhook_events').update({ processed_at: new Date().toISOString() }).eq('event_id', eventId);
      if (error) throw new Error('webhook_mark_processed_failed');
    };
    const payment = body.payload?.payment?.entity;
    const providerOrderId = payment?.order_id || body.payload?.order?.entity?.id;
    if (!providerOrderId) { await markProcessed(); return Response.json({ received: true }); }
    const { data: attempt, error: attemptError } = await service.from('payment_attempts').select('id,order_id').eq('provider_order_id', providerOrderId).maybeSingle();
    if (attemptError) return Response.json({ error: 'webhook_storage_unavailable' }, { status: 503 });
    if (!attempt) { await markProcessed(); return Response.json({ received: true }); }
    const { data: order, error: orderError } = await service.from('checkout_orders').select('id,total_paise,currency').eq('id', attempt.order_id).maybeSingle();
    if (orderError) return Response.json({ error: 'webhook_storage_unavailable' }, { status: 503 });
    if (!order) { await markProcessed(); return Response.json({ received: true }); }

    if (body.event === 'payment.captured' || body.event === 'order.paid') {
      if (!payment?.id || payment.status !== 'captured' || payment.amount !== Number(order.total_paise) || payment.currency !== order.currency) {
        await markProcessed();
        return Response.json({ error: 'payment_mismatch' }, { status: 400 });
      }
      const { error } = await service.rpc('finalize_payment_transactional', { p_attempt_id: attempt.id, p_order_id: attempt.order_id, p_payment_id: payment.id, p_outcome: 'captured', p_amount_paise: payment.amount, p_currency: payment.currency });
      if (error) return Response.json({ error: 'webhook_reconciliation_unavailable' }, { status: 503 });
    } else if (body.event === 'payment.failed') {
      const { error } = await service.rpc('finalize_payment_transactional', { p_attempt_id: attempt.id, p_order_id: attempt.order_id, p_payment_id: payment?.id || `failed_${eventId}`, p_outcome: 'failed', p_amount_paise: Number(order.total_paise), p_currency: order.currency });
      if (error) return Response.json({ error: 'webhook_reconciliation_unavailable' }, { status: 503 });
    }
    await markProcessed();
    return Response.json({ received: true });
  } catch (error) {
    if (error instanceof PaymentConfigurationError) return Response.json({ error: 'test_payment_not_configured' }, { status: 503 });
    return Response.json({ error: 'webhook_unavailable' }, { status: 503 });
  }
}
