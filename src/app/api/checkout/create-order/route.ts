/** Checkout is intentionally unavailable until trusted order and inventory storage is reviewed. */
export async function POST() {
  return Response.json({ error: 'Payment checkout is not configured.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
