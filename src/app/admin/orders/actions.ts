'use server';

import { revalidatePath } from 'next/cache';
import { getAdminAuthorization } from '@/lib/supabase/admin-auth';
import { getPaymentServiceClient } from '@/lib/payments/server';

const fulfilmentStatuses = new Set(['pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled']);

export async function updateOrderFulfilment(formData: FormData) {
  const authorization = await getAdminAuthorization();
  if (authorization.status !== 'authorized') throw new Error('Administrator access is required.');

  const orderId = String(formData.get('orderId') || '');
  const reference = String(formData.get('reference') || '');
  const status = String(formData.get('fulfilmentStatus') || '');
  const carrier = String(formData.get('shippingCarrier') || '').trim().slice(0, 120);
  const tracking = String(formData.get('trackingNumber') || '').trim().slice(0, 160);
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !reference || !fulfilmentStatuses.has(status)) throw new Error('Invalid fulfilment update.');

  const service = getPaymentServiceClient();
  const { error } = await service
    .from('checkout_orders')
    .update({ fulfilment_status: status, shipping_carrier: carrier || null, tracking_number: tracking || null })
    .eq('id', orderId)
    .eq('reference', reference);
  if (error) {
    // Older deployments may not have the additive tracking columns yet. Keep
    // the update safe and reversible by storing the same metadata in the
    // existing order delivery JSON until the migration is applied.
    if (error.code !== '42703' && !/column .* does not exist/i.test(error.message)) throw new Error('Could not update the order fulfilment details.');
    const { data: existing, error: readError } = await service.from('checkout_orders').select('delivery_details').eq('id', orderId).eq('reference', reference).maybeSingle();
    if (readError || !existing) throw new Error('Could not update the order fulfilment details.');
    const details = existing.delivery_details && typeof existing.delivery_details === 'object' ? existing.delivery_details : {};
    const { error: fallbackError } = await service.from('checkout_orders').update({ delivery_details: { ...details, shipment: { carrier, tracking_number: tracking } } }).eq('id', orderId).eq('reference', reference);
    if (fallbackError) throw new Error('Could not update the order fulfilment details.');
  }
  revalidatePath('/admin/orders');
  revalidatePath(`/admin/orders/${encodeURIComponent(reference)}`);
}
