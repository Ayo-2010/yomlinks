# Yomlinks — Final Delivery

## Live Site
- **Storefront:** <https://yomlinks.vercel.app>
- **Admin login:** <https://yomlinks.vercel.app/admin/login>
- **Vercel project:** `abdullah-abdulwahabs-projects/yomlinks` (connected to GitHub `Ayo-2010/yomlinks`, production branch `master`)
- **Region:** `iad1`, Node.js runtime 26.x (supports built-in `node:sqlite`)

## Verification
- `pnpm typecheck`: **CLEAN** (exit 0, no TS errors)
- `pnpm build`: **SUCCESS** → `.output/`
- `pnpm preview`: verified locally (port 4173)
- SEO audit (22 routes + sitemap + robots): **all checks passed**
- Live checks: storefront routes 200, `/api/home` 200, sitemap 104 URLs, robots.txt, OG PNG 200, 404 returns `noindex`
- Live admin checks: login 200 (`admin@yomlinks.ng`, super_admin), dashboard/settings/products APIs 200, `/admin` head `noindex`

## SEO Implemented
- `app/composables/useSeo.ts` (`usePageSeo`) emits per-page title, description, robots, canonical, Open Graph + Twitter tags (including default share image), and a single JSON-LD `@graph`:
  - `Organization`, `WebSite` (with `SearchAction`), `ComputerStore` (address, opening hours, payment methods, area served)
  - `WebPage` / `AboutPage` / `ContactPage` / `CollectionPage` / `ItemPage` / `FAQPage`
  - `BreadcrumbList` on all storefront pages; `ItemList` on shop/categories/services listings
  - `Product` + `Offer` on product detail; `Service` + `ServiceChannel` on service/repairs pages
  - `Question` + `Answer` automatically parsed from the FAQs content page (10 Q&As)
- Wired into: home, shop, categories index/detail, product detail, services index/detail, content pages, about, contact, repairs, repair tracking, quote.
- Utility/private pages (`/cart`, `/wishlist`, `/compare`, `/checkout`, `/order/*`), admin/auth layouts, and 404s are `noindex`; noindex search results (`/shop?q=`) emit no canonical or JSON-LD.
- Search results canonicalize to the category path when a category filter is active.
- `public/images/og-cover.png` (1200×630) is the social card; SVG share images fall back to it automatically.
- Dynamic `/sitemap.xml` (products, categories, services, pages, static pages) and `/robots.txt` (disallows admin, API, cart, checkout, compare, wishlist, order).
- `nuxt.config.ts` defaults: title template, robots, application-name, og:site_name, og:locale, twitter card, sitemap link.
- `NUXT_PUBLIC_SITE_URL` is set to `https://yomlinks.vercel.app` on Vercel; all canonicals/OG/sitemap URLs use it.

## Repo
- URL: <https://github.com/Ayo-2010/yomlinks>
- Branches: `master` (tracks `origin/master`)
- Vercel env vars (Production + Preview): `NUXT_PUBLIC_SITE_URL`, `NUXT_SESSION_SECRET`, `NUXT_DATABASE_PATH=/tmp/yomlinks.db`, `NUXT_UPLOAD_DIR=/tmp/uploads`, `NUXT_SESSION_TTL_DAYS=7`

## Admin Credentials (seed)
| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@yomlinks.ng` | `Yomlinks@2026` |

> Only the super admin is seeded. Create Product Manager, Service Manager and Customer Support users from **Admin → Users**. Seed creates zero testimonials/orders/repairs/enquiries (no fabricated reviews or metrics).

## ⚠️ Vercel Persistence Caveat
Vercel Functions have an ephemeral, read-only filesystem outside `/tmp`. This deployment uses `/tmp/yomlinks.db` and `/tmp/uploads`, so:
- the SQLite DB is recreated/seeded per cold start and not shared across instances;
- admin edits (settings, products, uploads), orders, repairs and enquiries **will not persist reliably** across invocations/cold starts.

For durable production data, run on a persistent Node 24+ host (VPS/container) with a mounted disk, or migrate to an external database (Postgres/Turso) and object storage (Vercel Blob/S3). See README → Vercel deployment notes.

## Local Development
```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm typecheck
pnpm build
pnpm preview        # http://localhost:4173
pnpm reset-db       # clears data/yomlinks.db (+wal/shm) and data/uploads; next start re-seeds
```

## Placeholder Contact / Bank Details (update via Admin → Settings)
- Business name: `Yomlinks`, Email: `hello@yomlinks.ng`
- WhatsApp / Phone: `+234 800 000 0000`
- Address: `Computer Village, Ikeja, Lagos, Nigeria`
- Currency: `NGN`; delivery fee `₦5,000`; free delivery from `₦500,000`
- Bank details: `Bank name: (update in admin settings) / Account name: Yomlinks / Account number: 0000000000`
- Optional integrations (off by default): Resend (`NUXT_RESEND_API_KEY`), Paystack (`NUXT_PAYSTACK_SECRET_KEY`)

## Generated Assets
- 76 product SVGs (`public/images/products/`), 23 brand wordmarks (`public/images/brands/`), category art (`public/images/categories/`)
- `public/favicon.svg`, `public/images/og-cover.svg`, `public/images/og-cover.png` (1200×630)
- `scripts/generate-images.mjs` regenerates the SVG art
