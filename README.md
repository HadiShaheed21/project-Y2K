# PROJECT Y2K

An independent Next.js storefront preview for watches, accessories and selected streetwear in Calicut. The preview contains editorial photography, not demonstration inventory.

Run `npm ci` and `npm run dev`, then visit http://localhost:3001. No environment variables are needed to view the empty storefront. Customer and admin authentication, the catalog CMS and checkout require a separately configured Supabase project and remain unavailable without it. Legacy migration execution is disabled pending an independent review.

Verify with `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build`. An environment template is provided for future configuration; never commit credentials. The migrations are inherited foundations and require a security and functionality review against a new isolated database before use.

Editorial image credits and license details are recorded in `public/images/y2k/SOURCES.md`.
