# Yomlinks — Computer Sales, Accessories, Printing & Repair Platform

**Premium storefront + fully functional admin portal** built with Nuxt 4, Vue 3, and Tailwind CSS.

## 📦 Stack

- **Framework:** Nuxt 4.7.1 (Vue 3.5.48, Vite 8.4.4)
- **CSS:** Tailwind CSS 4.3.5 + `@tailwindcss/vite`
- **Icons:** `@lucide/vue@1.94.0` (curated icon map in `app/components/DynamicIcon.vue`)
- **Font:** `@fontsource-variable/inter@5.2.8`
- **Database:** SQLite via Node 24 built-in `node:sqlite` (`DatabaseSync`) at `./data/yomlinks.db`
- **Auth:** Custom cookie sessions (`yl_session`, httpOnly, sha256-hashed token in `sessions`); scrypt password hashes; rate limiting; password reset tokens (Resend if `NUXT_RESEND_API_KEY`, else console `[password-reset]`)
- **Uploads:** `./data/uploads` (`NUXT_UPLOAD_DIR`), served via `/uploads/<file>` route; 5MB max; JPG/PNG/WEBP/GIF magic-byte checks; max 8 per admin upload / 3 per repair request
- **Payments:** Paystack initialize/verify server-side when `NUXT_PAYSTACK_SECRET_KEY` + `commerce.paystackEnabled`; bank transfer & pay-on-pickup orders unpaid until admin marks paid
- **Package Manager:** pnpm 11.18.0
- **Registry:** `https://registry.npmjs.org/` (`.npmrc`)

## 🛠️ Development

| Script | Description |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start localhost dev server on port **3000** (`NUXT_PORT=3000` to override) |
| `pnpm typecheck` | Run `nuxt typecheck` — exits 0 (0 errors; cosmetic Vue volar plugin noise only) |
| `pnpm build` | Nuxt production build → `.output/` |
| `pnpm preview` | Preview production build on port **4173** |
| `pnpm reset-db` | Delete `data/yomlinks.db` (+ `-wal`/`-shm`), `data/uploads`; next start auto-re-schemas + re-seeds |

## 🌐 Localhost URLs

- **Storefront:** <http://localhost:3000>
- **Admin login:** <http://localhost:3000/admin/login>
- **Admin preview:** <http://localhost:4173> (after `pnpm build` + `pnpm preview`)

## 🔐 Admin Credentials (seed)

| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@yomlinks.ng` | `Yomlinks@2026` |

> **Note:** The seed creates only the super admin above. Create Product Manager, Service Manager and Customer Support accounts from **Admin → Users** after signing in. The seed creates zero testimonials/orders/repairs/enquiries — add data via the admin portal CRUD forms.

## ⚙️ Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```
NUXT_DATABASE_PATH=./data/yomlinks.db
NUXT_UPLOAD_DIR=./data/uploads
NUXT_SESSION_SECRET=change-this-to-a-random-32-byte-string
NUXT_SESSION_TTL_DAYS=7
NUXT_RESEND_API_KEY= # optional — if set, password-reset uses Resend; else console `[password-reset] email: url`
NUXT_MAIL_FROM=Yomlinks <no-reply@yomlinks.local>
NUXT_PAYSTACK_SECRET_KEY= # optional — enable Paystack card payments
NUXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Required for production:

- `NUXT_SESSION_SECRET` — random 32-byte string (used for cookie signature)
- `NUXT_DATABASE_PATH` — path to SQLite file (relative to project root)
- `NUXT_UPLOAD_DIR` — path to uploads folder (relative to project root)
- `NUXT_PUBLIC_SITE_URL` — base URL of the storefront (used in sitemap, robots, email links)

### Optional integrations:

- `NUXT_RESEND_API_KEY` — if absent, password-reset writes `[password-reset] email: url` to server console
- `NUXT_PAYSTACK_SECRET_KEY` — if absent, Paystack card payments are disabled; bank transfer & pay-on-pickup still work

## 📁 Project Structure

```
Yomlinks/
├─ app/              # Nuxt 4 app directory (pages, components, composables, plugins)
├─ server/           # Nitro server API routes (auto-imported)
├─ shared/           # Shared TypeScript types (`~~/shared/types`)
├─ data/             # SQLite DB (`yomlinks.db`), uploads (`uploads/`)
│  └─ .gitignore     # ignores *.db, *.db-*, uploads/
├─ nuxt.config.ts    # Nuxt 4 config (Tailwind, Vite, runtimeConfig, nitro)
├─ package.json      # pnpm scripts + deps
├─ tsconfig.json     # TypeScript config
├─ .env.example      # env vars skeleton
├─ .gitignore        # git excludes (see below)
├─ scripts/
│  ├─ reset-db.mjs   # clears DB + uploads (run from project root)
│  └─ generate-images.mjs  # generates product/brand SVGs into public/images/
├─ vercel.json       # Vercel framework/build settings (Nuxt)
└─ .npmrc            # registry URL
```

## 📁 `.gitignore` (delivery‑ready)

```
node_modules
.nuxt
.output
.data
dist

# Database & uploads — never commit
data/*.db
data/*.db-*
data/uploads

# Environment (`.env.example` IS tracked)
.env
.env.local
.env.*.local
.vercel

# Logs & OS
*.log
.DS_Store
```

> **Note:** `.env.example` is **not** gitignored so collaborators can see the required vars. The `data/` folder itself is not excluded — only its contents (`*.db`, `*.db-*`, `uploads/`), which is safe since the DB and uploads are runtime-only. `public/favicon.svg`, `public/images/og-cover.svg` and `public/images/og-cover.png` are tracked assets.

## 🌿 Placeholder Contact & Bank Details (update via Admin)

The seed contains placeholder values that must be updated through the **Admin → Settings** page before going live:

| Field | Placeholder | What to enter |
|---|---|---|
| Business name | `Yomlinks` | Your registered business name |
| Email | `hello@yomlinks.ng` | Official contact email |
| WhatsApp | `+234 800 000 0000` | YourWhatsApp number (10–15 digits with country code) |
| Phone (optional) | `+234 800 000 0000` | Office phone (7–15 digits) |
| Logo URL | — | Publicly accessible image URL or `/uploads/...` path |
| Tagline | `Computer sales, accessories, printing equipment and repair-services` | Your tagline (≤160 chars) |
| Currency | `NGN` | Your local currency code |
| Shipping fee | `5000` | In kobo/smallest unit (>=0) |
| Free shipping threshold | `500000` | In kobo (>=0) |
| Bank details | `Bank name: (update in admin settings)\nAccount name: Yomlinks\nAccount number: 0000000000` | Full bank account info (>=10 chars if bankTransferEnabled) |
| Default low stock | `3` | Alert threshold |

## 🔒 Security Notes

- **Admin auth** is cookie-based (`yl_session`). Sessions are invalidated on password change or deactivation.
- **Role-based permissions** enforced server-side via `ROLE_PERMISSIONS` (super_admin: `*`; product_manager, service_manager, customer_support: specific perms).
- **At least one active super admin** is required — deleting the last one or deactivating it via the UI is blocked.
- **Self‑protection:** Users cannot deactivate their own account or change their own role. Password reset by an admin signs out all sessions.
- **Rate limiting** on auth endpoints: login:ip 20/10min, login:email 8/15min; forgot:ip 6/15min; reset:ip 10/15min; order:ip 12/hour; repair:ip 8/hour; enquiry:ip 10/hour.
- **SQLite in development** — for production consider migrating to PostgreSQL (Data Connect) or another production RDBMS.
- **Upload validation:** magic-byte checks (JPG/PNG/WEBP/GIF), 5MB max, max 8 images per admin upload, 3 per repair request.
- **No external services required** — all APIs are self-contained. Resend and Paystack are optional.

## 🛠️ Scripts

### `scripts/generate-images.mjs`

Generates the 76 product images, category art, 23 brand wordmarks, favicon, and og-cover SVGs into `public/images/{products,categories,brands}`. Run:

```bash
node scripts/generate-images.mjs
```

> SEO: the social preview card is the raster `public/images/og-cover.png` (1200×630); SVG share images fall back to it automatically. SEO metadata, JSON-LD and canonicals are produced by `app/composables/useSeo.ts` (`usePageSeo`). The dynamic sitemap is served at `/sitemap.xml` and `robots.txt` excludes admin, API, cart/checkout, compare, wishlist and order pages.

### `scripts/reset-db.mjs`

Delete the SQLite DB and uploads, then restart the dev server to auto-re-seed.

```bash
node scripts/reset-db.mjs
```

## 📦 Deployment

1. `pnpm install`
2. Fill `.env` with production values (especially `NUXT_SESSION_SECRET`, `NUXT_PUBLIC_SITE_URL`)
3. Images are pre-generated in `public/images/`; run `node scripts/generate-images.mjs` only to regenerate them
4. `pnpm build`
5. `pnpm preview` — verify all pages and APIs
6. Deploy `.output/` to your Node.js hosting (requires Node 24+ for built-in `node:sqlite`)
7. Set environment variables on your hosting provider (see below)

### Vercel deployment notes

The project is configured for Vercel via `vercel.json` (Nitro `vercel` preset). **Important:** Vercel Functions have an ephemeral, read-only filesystem outside `/tmp`. On Vercel this deployment uses `NUXT_DATABASE_PATH=/tmp/yomlinks.db` and `NUXT_UPLOAD_DIR=/tmp/uploads`, which means the SQLite database and uploads are re-seeded/empty on cold starts and are not shared between instances. For durable production data, run on a persistent Node host (VPS/container/Docker) or migrate storage to an external database (e.g. Postgres/Turso) and object storage (e.g. Vercel Blob/S3).

## 🙏 Acknowledgments

- Design standards: premium tech‑retail (navy #101828, charcoal #171C26, electric blue #2563EB, bright blue #3B82F6, cyan #06B6D4)
- Inter Variable font for all typography
- Lucide Vue for the curated icon set
- Nuxt 4 & Nitro for the full-stack framework
- Paystack for payment processing (optional)

---

**Built with ❤️ for premium computer retail & repair services.**