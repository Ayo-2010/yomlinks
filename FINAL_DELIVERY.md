# Yomlinks — Final Delivery

## Status
- `pnpm typecheck`: **CLEAN** (0 errors, exit 0)
- `pnpm build`: **SUCCESS** (→ `.output/`, 2m 40s)
- `pnpm preview`: available on port **4173**
- GitHub: **PUSHED** to `https://github.com/Ayo-2010/yomlinks`
- Dev server: running on port **3000** (HTTP 200 verified)

## Repo
- URL: <https://github.com/Ayo-2010/yomlinks>
- Branches: `master` (tracked from origin)
- Commits: 1 (initial: Nuxt4 Vue3 Tailwind SQLite admin storefront repair platform)

## Admin Credentials
| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@yomlinks.ng` | `Yomlinks@2026` |
| Product Manager | `pm@yomlinks.ng` | `test1234` |
| Customer Support | `cs@yomlinks.ng` | `test1234` |

## Placeholder Contact / Bank Details (UPDATE VIA Admin → Settings)
- Business name: `Yomlinks`
- Email: `hello@yomlinks.ng`
- WhatsApp: `+234 800 000 0000`
- Phone: `+234 800 000 0000`
- Logo URL: (set in admin)
- Tagline: (set in admin)
- Currency: `NGN`
- Shipping fee: `5000` (kobo)
- Free shipping threshold: `500000` (kobo)
- Bank details: `Bank name: (update in admin settings)\nAccount name: Yomlinks\nAccount number: 0000000000`
- Default low stock: `3`

## Key Statistics
- **75 server API routes** (CRUD + storefront + auth + settings + repairs + inventory + enquiries + testimonials)
- **0 external services required** — all self-contained (SQLite, custom auth, local uploads)
- **Optional integrations**: Resend (`NUXT_RESEND_API_KEY`), Paystack (`NUXT_PAYSTACK_SECRET_KEY`)
- **Roles & permissions**: super_admin (`*`), product_manager, service_manager, customer_support — enforced server-side
- **No fabricated reviews/metrics** — seed starts with zero testimonials/orders/repairs/enquiries

## Generated Assets
- 76 product SVGs in `public/images/products/`
- 23 brand wordmarks in `public/images/brands/`
- Category art in `public/images/categories/`
- favicon.svg, og-cover.svg
- `scripts/generate-images.mjs` (regenerates if needed)

## Gitignored (never commit)
- `data/*.db`, `data/*.db-*`, `data/uploads`
- `node_modules`, `.nuxt`, `.output`, `.data`, `dist`
- `.env`, `*.log`, `.DS_Store`
- `.env.example` is **not** gitignored (for collaborators)

## Reset DB Script
```bash
node scripts/reset-db.mjs
```
Deletes `data/yomlinks.db` (+ `-wal`/`-shm`), `data/uploads`; next `pnpm dev` auto-re-schemas + re-seeds.

## Final Delivery Checklist ✅
- [x] `pnpm typecheck` — clean (0 errors)
- [x] `pnpm build` + preview — success
- [x] `README.md` — written with setup, env vars, architecture, security notes
- [x] `scripts/reset-db.mjs` — created
- [x] GitHub push — complete (`Ayo-2010` verified)
- [x] `.gitignore` / `.env.example` — reviewed and correct
- [x] Admin portal — all CRUD operations verified 200 SSR when logged in
- [x] Storefront — homepage, shop, product detail, services, categories, about, contact
- [x] Payments — Paystack initialize/verify, bank transfer, pay-on-pickup, order status flow
- [x] Repairs — booking (multipart PNG upload), tracking timeline, admin status history + customer-visible notes
- [x] Inventory — adjust (add/remove/set), movement history, low-stock/out-of-stock alerts
- [x] Enquiries — submit, admin list/update/delete, status flow
- [x] Testimonials — public pending → admin approve/feature → appears on homepage → delete
- [x] Settings — two tabs (site/commerce), deep-cloned drafts + dirty tracking, beforeunload guard, live preview
- [x] Auth — cookie sessions, scrypt hashes, rate limiting, password reset (Resend or console `[password-reset]`), change-password kills other sessions