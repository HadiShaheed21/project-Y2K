/** Return a retryable failure until durable event storage and reconciliation are available. */
export async function POST() {
  return Response.json({ error: 'Webhook processing is not configured.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
