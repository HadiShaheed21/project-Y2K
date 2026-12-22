import { createHmac, timingSafeEqual } from 'node:crypto';
import { toInrPaise } from '@/lib/currency';

export interface RazorpayTestConfig { keyId: string; keySecret: string; webhookSecret: string }

/** Razorpay receives whole paise for INR amounts. Live payments remain disabled. */
export function toRazorpayPaise(amountInr: number): number { return toInrPaise(amountInr); }

/** Never permit live keys or implicit live-mode fallback. This function is server-only. */
export function getRazorpayTestConfig(env: NodeJS.ProcessEnv = process.env): RazorpayTestConfig | null {
  const { RAZORPAY_MODE, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = env;
  if ((RAZORPAY_MODE ?? 'test') !== 'test' || !RAZORPAY_KEY_ID?.startsWith('rzp_test_') || !RAZORPAY_KEY_SECRET || !RAZORPAY_WEBHOOK_SECRET) return null;
  if ([RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET].some(value => /[<>\s]/.test(value))) return null;
  return { keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET };
}

function verifyHmac(payload: string | Buffer, signature: string, secret: string): boolean {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(payload).digest();
  const received = Buffer.from(signature, 'hex');
  return received.length === expected.length && timingSafeEqual(expected, received);
}

/** trustedOrderId must be read from the server's order record, not the browser. */
export function verifyCheckoutSignature(trustedOrderId: string, paymentId: string, signature: string, secret: string): boolean {
  if (!/^order_[A-Za-z0-9]+$/.test(trustedOrderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) return false;
  return verifyHmac(`${trustedOrderId}|${paymentId}`, signature, secret);
}

/** Verify the exact bytes received, before attempting JSON parsing. */
export function verifyWebhookSignature(rawBody: Buffer, signature: string, secret: string): boolean {
  return verifyHmac(rawBody, signature, secret);
}
