# PROJECT Y2K

An independent Next.js storefront preview for watches, accessories and selected streetwear in Calicut. The preview contains editorial photography, not demonstration inventory.

Run `npm ci` and `npm run dev`, then visit http://localhost:3001. No environment variables are needed for the development preview. Customer and admin authentication and the catalog CMS require a separately configured Supabase project and remain unavailable without it. Checkout is non-transactional. Legacy migration execution is disabled pending an independent review.

In development mode only, when no Supabase configuration is supplied, the storefront displays 24 illustrative items using licensed editorial photography. Prices, stock and variants are fictitious, and the checkout is an on-site, non-transactional preview. A production build does not populate this catalog. Do not treat these items as stock or export them into a real database.

Verify with `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build`. An environment template is provided for future configuration; never commit credentials. The migrations are inherited foundations and require a security and functionality review against a new isolated database before use.

Editorial image credits and license details are recorded in `public/images/y2k/SOURCES.md`.

Payment integration is not enabled. The Razorpay routes return 503 regardless of configuration. The additive payment schema is a review-only foundation and does not implement reservations, reconciliation or payment processing. Never apply it to a production database until the missing procedures and security boundaries are independently reviewed and tested.
