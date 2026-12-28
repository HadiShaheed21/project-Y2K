import { getPaymentServiceClient, PaymentConfigurationError } from '@/lib/payments/server';
import { formatInr } from '@/lib/currency';
import Link from 'next/link';

type OrderRow = { reference: string; created_at: string; payment_status: string; fulfilment_status: string; total_paise: number; currency: string };

async function loadOrders(): Promise<{ orders?: OrderRow[]; error?: string }> {
  try {
    const service = getPaymentServiceClient();
    const { data, error } = await service.from('checkout_orders').select('reference,created_at,payment_status,fulfilment_status,total_paise,currency').order('created_at', { ascending: false }).limit(100);
    if (error) return { error: 'Order data is temporarily unavailable.' };
    return { orders: (data || []) as OrderRow[] };
  } catch (error) {
    return { error: error instanceof PaymentConfigurationError ? 'Order management needs the server-only Supabase service-role key.' : 'Order data is temporarily unavailable.' };
  }
}

export default async function AdminOrdersPage() {
  const result = await loadOrders();
  if (result.error) return <main className="interior-page"><section className="brand-empty"><h1>Orders unavailable</h1><p>{result.error}</p></section></main>;
  return <main className="interior-page"><header className="interior-heading"><div><p>PROJECT Y2K / ADMIN</p><h1>Orders</h1></div></header><section className="bag-summary"><div className="order-admin-head"><strong>Reference</strong><strong>Payment</strong><strong>Fulfilment</strong><strong>Total</strong></div>{result.orders?.length ? result.orders.map(order => <Link className="order-admin-row" key={order.reference} href={`/admin/orders/${encodeURIComponent(order.reference)}`}><span>{order.reference}<small>{new Date(order.created_at).toLocaleString('en-IN')}</small></span><span>{order.payment_status}</span><span>{order.fulfilment_status}</span><strong>{formatInr(Number(order.total_paise) / 100)}</strong></Link>) : <p>No orders yet.</p>}</section></main>;
}
