import Link from 'next/link';

export default async function CheckoutConfirmationPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const { reference } = await searchParams;
  return (
    <main className="interior-page">
      <section className="brand-empty">
        <p className="account-kicker">PROJECT Y2K / ORDER CONFIRMATION</p>
        <h1>{reference ? 'Payment received.' : 'Order status'}</h1>
        <p>{reference ? 'Reference ' + reference + '. Your payment is being reconciled and your order status will update shortly.' : 'Open this page from your payment return link to view the order reference.'}</p>
        <Link className="interior-link" href="/en/account">View your account ↗</Link>
      </section>
    </main>
  );
}
