import 'server-only';

import { createClient } from '@supabase/supabase-js';

export class PaymentConfigurationError extends Error {}

export type RazorpayMode = 'test' | 'live';

export interface PaymentConfig {
  mode: RazorpayMode;
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export function getPaymentServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || /[<>\s]/.test(url) || /[<>\s]/.test(key)) {
    throw new PaymentConfigurationError('Server payment storage is not configured.');
  }
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}

export function getPaymentConfig() {
  const { RAZORPAY_MODE, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env;
  const mode = RAZORPAY_MODE === 'live' || RAZORPAY_MODE === 'test' ? RAZORPAY_MODE : null;
  const expectedPrefix = mode ? `rzp_${mode}_` : '';
  if (!mode || !RAZORPAY_KEY_ID?.startsWith(expectedPrefix) || !RAZORPAY_KEY_SECRET || !RAZORPAY_WEBHOOK_SECRET) {
    throw new PaymentConfigurationError('Razorpay credentials are not configured for the selected payment mode.');
  }
  if ([RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET].some(value => /[<>\s]/.test(value))) {
    throw new PaymentConfigurationError('Razorpay credentials are invalid.');
  }
  return { mode, keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET } satisfies PaymentConfig;
}

export function basicAuth(keyId: string, keySecret: string) {
  return 'Basic ' + Buffer.from(keyId + ':' + keySecret).toString('base64');
}
