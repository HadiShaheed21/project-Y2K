/** Do not acknowledge payment until server-side order and capture verification are available. */
export async function POST() {
  return Response.json({ error: 'Payment verification is not configured.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
