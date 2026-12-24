import { readPublicCmsSnapshot } from '@/lib/supabase/cms/repository';
import { mapCmsSnapshotToLocalShape } from '@/lib/supabase/cms/mappers';
import { validateOrderCatalog } from '@/lib/validate-order-catalog';
import { toInrPaise } from '@/lib/currency';
import type { CartItem } from '@/lib/cart';

export async function POST(request: Request) {
  try {
    const body = await request.json() as { items?: CartItem[] };
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
      return Response.json({ error: 'invalid_cart' }, { status: 400 });
    }
    const store = mapCmsSnapshotToLocalShape(await readPublicCmsSnapshot());
    const validated = validateOrderCatalog(body.items, store.products, new Set());
    if (!validated) return Response.json({ error: 'catalog_changed' }, { status: 409 });
    const subtotalPaise = toInrPaise(validated.reduce((sum, item) => sum + item.price * item.quantity, 0));
    return Response.json({
      currency: 'INR',
      items: validated,
      subtotalPaise,
      deliveryPaise: 0,
      discountPaise: 0,
      totalPaise: subtotalPaise,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'catalog_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
