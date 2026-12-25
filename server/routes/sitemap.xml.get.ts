/** Dynamic XML sitemap covering static pages, published products, categories, services and content pages. */
export default defineEventHandler((event) => {
  const base = String(useRuntimeConfig().public.siteUrl || 'http://localhost:3000').replace(/\/$/, '')
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  const day = (iso: string | null | undefined) => (iso ? String(iso).slice(0, 10) : '')

  interface Entry {
    loc: string
    lastmod?: string
    changefreq?: string
    priority?: string
  }
  const entries: Entry[] = []

  const add = (path: string, priority: string, changefreq: string, lastmod?: string) => {
    entries.push({ loc: `${base}${path}`, lastmod: day(lastmod), changefreq, priority })
  }

  // Static storefront pages
  add('/', '1.0', 'daily')
  add('/shop', '0.9', 'daily')
  add('/categories', '0.8', 'weekly')
  add('/services', '0.8', 'weekly')
  add('/repairs', '0.8', 'monthly')
  add('/repairs/track', '0.3', 'monthly')
  add('/about', '0.6', 'monthly')
  add('/contact', '0.6', 'monthly')
  add('/quote', '0.6', 'monthly')

  const published = (table: string) =>
    all<{ slug: string; updated_at: string }>(`SELECT slug, updated_at FROM ${table} WHERE is_published = 1 ORDER BY updated_at DESC`)

  for (const p of published('products')) add(`/products/${p.slug}`, '0.7', 'weekly', p.updated_at)

  const categories = all<{ slug: string; updated_at: string }>('SELECT slug, updated_at FROM categories WHERE is_active = 1 ORDER BY updated_at DESC')
  for (const c of categories) add(`/categories/${c.slug}`, '0.6', 'weekly', c.updated_at)

  for (const s of published('services')) add(`/services/${s.slug}`, '0.7', 'monthly', s.updated_at)

  const pages = all<{ slug: string; updated_at: string }>('SELECT slug, updated_at FROM content_pages WHERE is_published = 1 ORDER BY updated_at DESC')
  for (const pg of pages) add(`/pages/${pg.slug}`, '0.4', 'monthly', pg.updated_at)

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((e) =>
      [
        '  <url>',
        `    <loc>${esc(e.loc)}</loc>`,
        e.lastmod ? `    <lastmod>${esc(e.lastmod)}</lastmod>` : '',
        e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : '',
        e.priority ? `    <priority>${e.priority}</priority>` : '',
        '  </url>'
      ]
        .filter(Boolean)
        .join('\n')
    ),
    '</urlset>',
    ''
  ].join('\n')

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=1800')
  return xml
})
