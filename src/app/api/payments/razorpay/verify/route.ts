import { createHash } from 'node:crypto';
import { verifyCheckoutSignature } from '@/lib/payments/razorpay';
import { basicAuth, getPaymentConfig, getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const config = getPaymentConfig();
    const body = await request.json() as { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string; guestAccessToken?: string };
    if (!body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) return Response.json({ error: 'invalid_payment_response' }, { status: 400 });
    const service = getPaymentServiceClient();
    const { data: attempt, error: attemptError } = await service.from('payment_attempts').select('id,order_id,provider_payment_id,status').eq('provider_order_id', body.razorpay_order_id).maybeSingle();
    if (attemptError || !attempt) return Response.json({ error: 'order_not_found' }, { status: 404 });
    const { data: order, error: orderError } = await service.from('checkout_orders').select('id,customer_id,guest_access_token_hash,total_paise,payment_status,reference').eq('id', attempt.order_id).maybeSingle();
    if (orderError || !order) return Response.json({ error: 'order_not_found' }, { status: 404 });
    if (order.customer_id) {
      const client = await createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user || user.id !== order.customer_id) return Response.json({ error: 'forbidden' }, { status: 403 });
    } else if (!body.guestAccessToken || createHash('sha256').update(body.guestAccessToken).digest('hex') !== order.guest_access_token_hash) {
      return Response.json({ error: 'forbidden' }, { status: 403 });
    }
    if (!verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature, config.keySecret)) return Response.json({ error: 'invalid_signature' }, { status: 400 });
    if (order.payment_status === 'paid' && attempt.provider_payment_id === body.razorpay_payment_id) return Response.json({ reference: order.reference, status: 'paid' });
    const providerResponse = await fetch('https://api.razorpay.com/v1/payments/' + encodeURIComponent(body.razorpay_payment_id), { headers: { Authorization: basicAuth(config.keyId, config.keySecret) }, cache: 'no-store' });
    if (!providerResponse.ok) return Response.json({ error: 'payment_status_unavailable' }, { status: 502 });
    const payment = await providerResponse.json() as { order_id?: string; amount?: number; currency?: string; status?: string };
    if (payment.order_id !== body.razorpay_order_id || payment.amount !== Number(order.total_paise) || payment.currency !== 'INR') return Response.json({ error: 'payment_mismatch' }, { status: 400 });
    if (payment.status !== 'captured') {
      if (payment.status === 'failed') {
        const { error } = await service.rpc('finalize_payment_transactional', { p_attempt_id: attempt.id, p_order_id: order.id, p_payment_id: body.razorpay_payment_id, p_outcome: 'failed', p_amount_paise: payment.amount, p_currency: payment.currency });
        if (error) return Response.json({ error: 'payment_reconciliation_unavailable' }, { status: 503 });
      }
      return Response.json({ error: payment.status === 'failed' ? 'payment_failed' : 'payment_not_captured' }, { status: 409 });
    }
    const { error: reconciliationError } = await service.rpc('finalize_payment_transactional', { p_attempt_id: attempt.id, p_order_id: order.id, p_payment_id: body.razorpay_payment_id, p_outcome: 'captured', p_amount_paise: payment.amount, p_currency: payment.currency });
    if (reconciliationError) return Response.json({ error: 'payment_reconciliation_unavailable' }, { status: 503 });
    return Response.json({ reference: order.reference, status: 'paid' });
  } catch (error) {
    if (error instanceof PaymentConfigurationError) return Response.json({ error: 'test_payment_not_configured' }, { status: 503 });
    return Response.json({ error: 'payment_verification_unavailable' }, { status: 503 });
  }
}
