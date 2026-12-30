import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Image from 'next/image';

export const instant = false;
const whatsappUrl = 'https://wa.me/919074571274?text=Hello%20Project%20Y2K%2C%20I%20need%20assistance%20with%20my%20order.';
const pages: Record<string, { title: string; eyebrow: string; body: string; draft?: boolean }> = {
  about: { title: 'THE PAST HAS A FUTURE.', eyebrow: 'ABOUT THE PROJECT', body: 'Project Y2K brings together vintage watches, streetwear and accessories through a shared appreciation for individuality and nostalgic design.' },
  contact: { title: 'FIND US IN CALICUT.', eyebrow: 'CONTACT / LOCATION', body: 'South Beach, Calicut, Kerala, India. Contact details and opening hours will be shared when confirmed.' },
  updates: { title: 'WHAT COMES NEXT.', eyebrow: 'UPDATES / THE PROJECT', body: 'New finds and project updates will appear here when available.' },
  privacy: { title: 'PRIVACY POLICY', eyebrow: 'INFORMATION / DRAFT', body: 'This policy is a draft and has not yet been approved. Contact details and data practices will be published when confirmed.', draft: true },
  terms: { title: 'TERMS & CONDITIONS', eyebrow: 'INFORMATION / DRAFT', body: 'These terms are a draft and have not yet been approved. Final terms will be published when confirmed.', draft: true },
  shipping: { title: 'SHIPPING', eyebrow: 'CUSTOMER CARE / DELIVERY', body: 'From our collection to your doorstep.' },
};

export async function generateMetadata({ params }: { params: Promise<{ info: string }> }): Promise<Metadata> {
  const { info } = await params;
  if (info === 'returns') return { title: 'Returns & Exchanges — PROJECT Y2K', description: 'Project Y2K return, refund and exchange policy for orders in India.' };
  return { title: pages[info]?.title ? `${pages[info].title} — PROJECT Y2K` : 'PROJECT Y2K' };
}

function PolicySection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="policy-section"><p className="policy-number">{number}</p><div><h2>{title}</h2>{children}</div></section>;
}

function ReturnsPolicy() {
  return <main className="policy-page">
    <header className="policy-header"><p>PROJECT Y2K / CUSTOMER CARE</p><h1>RETURN, REFUND<br />&amp; EXCHANGE POLICY</h1><p className="policy-updated">Last updated: 26 December 2026</p></header>
    <div className="policy-layout">
      <article className="policy-copy">
        <p className="policy-intro">At Project Y2K, we want you to be completely satisfied with your purchase. Our collection includes glass bracelets, purses, caps, socks and other accessories. As many of our products are delicate or handcrafted, please review these guidelines carefully.</p>
        <PolicySection number="01" title="Return & exchange window"><p>Customers may request a return or exchange within three (3) days of delivery. The return window begins on the date the order is marked as delivered. Please inspect your purchase immediately upon receipt.</p><p>Requests submitted after this period may be ineligible for a standard return or exchange, subject to applicable consumer protection laws.</p></PolicySection>
        <PolicySection number="02" title="Damaged or broken products"><p>We take every precaution to package products securely. Delicate items, particularly glass bracelets, may occasionally sustain damage during transit.</p><p>For damage claims, please:</p><ul><li>Record a single, continuous and unedited unboxing video.</li><li>Begin recording before opening the sealed parcel.</li><li>Clearly capture the shipping label, sealed packaging, opening process and product condition.</li><li>Submit the video through WhatsApp within three days of delivery.</li></ul><p>An uninterrupted unboxing video is required under our standard damage verification procedure. Where a video is unavailable, alternative evidence will be reviewed where required under applicable consumer protection laws. Verified damage claims may qualify for a replacement or refund.</p></PolicySection>
        <PolicySection number="03" title="Items not eligible for standard returns"><p>The following items are generally ineligible for standard returns or exchanges:</p><ul><li>Products damaged through misuse, improper handling or normal wear and tear.</li><li>Products returned without original packaging, tags or included accessories.</li><li>Used, washed, altered or modified products.</li><li>Socks and other hygiene-sensitive products once opened or worn, unless defective.</li><li>Requests submitted outside the standard three-day return window.</li><li>Damage claims without sufficient supporting evidence.</li></ul><p>These exclusions do not limit customers&apos; statutory rights.</p></PolicySection>
        <PolicySection number="04" title="How to request a return or exchange"><ol><li>Contact customer support through WhatsApp within three days of delivery.</li><li>Provide your order ID and a brief explanation of the issue.</li><li>Attach relevant photographs and the unboxing video for damaged or broken products.</li><li>Our support team will review your request and respond within 24–48 hours.</li><li>Once approved, we will provide pickup or return-shipping instructions.</li></ol><p>Please do not return products without receiving instructions from our support team.</p></PolicySection>
        <PolicySection number="05" title="Refund policy"><p>Approved refunds will be initiated within 5–7 business days after the returned product has been received and inspected, or after a damage claim has been verified.</p><p>Refunds will be issued to the original payment method unless an alternative arrangement, such as store credit or an exchange, has been agreed with the customer. The time taken for the refunded amount to appear may vary by bank or payment provider.</p></PolicySection>
        <PolicySection number="06" title="Exchange policy"><p>Approved exchanges will be dispatched within 3–5 business days of approval, subject to product availability. If the requested replacement is unavailable, customer support will discuss available alternatives or a refund.</p></PolicySection>
        <PolicySection number="08" title="Consumer rights"><p>Nothing in this policy is intended to exclude or restrict any rights or remedies available to customers under applicable Indian consumer protection laws.</p></PolicySection>
      </article>
      <aside className="policy-aside"><div className="policy-contact"><p className="policy-kicker">07 / CUSTOMER SUPPORT</p><h2>Need help with an order?</h2><p>For assistance with returns, exchanges, refunds or damaged products, contact Project Y2K Customer Support through WhatsApp.</p><a href={whatsappUrl} target="_blank" rel="noreferrer" className="policy-whatsapp">CONTACT US ON WHATSAPP ↗</a><p className="policy-phone">WhatsApp: +91 90745 71274</p></div><nav className="policy-nav" aria-label="Policy links"><p>INFORMATION</p><Link href="/en/shipping">Shipping</Link><Link href="/en/returns">Returns &amp; Exchanges</Link><Link href="/en/privacy">Privacy policy</Link><Link href="/en/terms">Terms &amp; conditions</Link></nav></aside>
    </div>
  </main>;
}

function ShippingPolicy() {
  const whatsapp = 'https://wa.me/919074571274?text=Hello%20Project%20Y2K%2C%20I%20need%20help%20with%20shipping.';
  const sections = [
    ['01', 'Delivery timeline', 'We aim to deliver your order within 3–5 business days from the date your order is confirmed. Delivery times may vary depending on your location, courier availability, public holidays and unforeseen circumstances. Remote locations may require additional delivery time.'],
    ['02', 'Order processing', 'Once your payment is confirmed, our team begins preparing your order for dispatch. Every item is carefully checked and packed before being handed over to our delivery partner.'],
    ['03', 'Shipping charges', 'Applicable shipping charges are calculated and displayed during checkout before you complete your payment.'],
    ['04', 'Track your order', 'Once your order has been dispatched, you can find your courier partner and tracking details in your account under My Orders, when available. Tracking information may take some time to become active after dispatch.'],
    ['05', 'Delivery address', 'Please ensure that your full name, mobile number, delivery address and PIN code are entered correctly during checkout. If you need to correct your delivery address, contact our support team as soon as possible. Address changes may no longer be possible after dispatch.'],
    ['06', 'Delayed deliveries', 'Although we aim to deliver every order within the estimated timeframe, delays may occasionally occur due to weather, transportation disruptions, public holidays or courier-related issues. If your order has not arrived within the expected delivery period, please contact our support team with your order ID.'],
    ['07', 'Damaged or incorrect items', 'Please inspect your package upon delivery. We recommend recording a continuous unboxing video before opening the parcel to help us investigate any damage during transit. Report damaged or incorrect items within 3 days of delivery through WhatsApp.'],
  ];
  return <main className="policy-page"><header className="policy-header"><p>PROJECT Y2K / CUSTOMER CARE</p><h1>SHIPPING</h1><p className="policy-intro">From our collection to your doorstep.</p></header><div className="policy-layout"><article className="policy-copy">{sections.map(([number, title, body]) => <PolicySection number={number} title={title} key={number}><p>{body}</p></PolicySection>)}<PolicySection number="08" title="Need help?"><p>For shipping enquiries, delivery updates or assistance with your order, contact us on WhatsApp.</p><a href={whatsapp} target="_blank" rel="noreferrer" className="policy-whatsapp">CONTACT US ON WHATSAPP ↗</a><p className="policy-phone">+91 90745 71274</p></PolicySection></article><aside className="policy-aside"><div className="policy-contact"><p className="policy-kicker">CUSTOMER SUPPORT</p><h2>Estimated delivery</h2><p>Most orders arrive within 3–5 business days after confirmation.</p><a href={whatsapp} target="_blank" rel="noreferrer" className="policy-whatsapp">CONTACT US ON WHATSAPP ↗</a></div><nav className="policy-nav" aria-label="Policy links"><p>INFORMATION</p><Link href="/en/returns">Returns &amp; Exchanges</Link><Link href="/en/privacy">Privacy policy</Link><Link href="/en/terms">Terms &amp; conditions</Link></nav></aside></div></main>;
}

export default async function InfoPage({ params }: { params: Promise<{ info: string }> }) {
  const { info } = await params;
  if (info === 'returns') return <ReturnsPolicy />;
  if (info === 'shipping') return <ShippingPolicy />;
  const page = pages[info];
  if (!page) notFound();
  return <main className="info-page"><div className="info-copy"><p>{page.eyebrow}</p><h1>{page.title}</h1><div className="info-rule" /><p className="info-body">{page.body}</p>{page.draft && <p className="info-draft">DRAFT · NOT A FINAL POLICY</p>}<Link href="/en/products">Explore the collection ↗</Link></div>{(info === 'about' || info === 'updates') && <div className="info-photo"><Image src={info === 'about' ? '/images/y2k/streetwear.jpg' : '/images/y2k/watch-alt.jpg'} alt="Editorial photograph" fill sizes="(max-width:767px) 100vw, 50vw" className="object-cover" /></div>}</main>;
}
