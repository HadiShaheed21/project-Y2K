'use client';

import Link from 'next/link';

export function OrderDetailActions({ address }: { address: string }) {
  const copy = async () => {
    if (!address || address === 'Address not saved on this order.') return;
    await navigator.clipboard.writeText(address);
  };
  return <div className="admin-order-actions"><button type="button" onClick={() => void copy()}>Copy address</button><button type="button" onClick={() => window.print()}>Print order</button><button type="button" onClick={() => window.location.reload()}>Retry</button><Link href="/admin/orders">Back to orders</Link></div>;
}
