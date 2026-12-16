/** Order lookup must not expose guest data without a reviewed access-token boundary. */
export async function GET() {
  return Response.json({ error: 'Order status is not configured.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
