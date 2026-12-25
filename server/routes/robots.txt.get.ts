/** robots.txt — keep admin, API, account and private order/cart pages out of search indexes. */
export default defineEventHandler((event) => {
  const base = String(useRuntimeConfig().public.siteUrl || 'http://localhost:3000').replace(/\/$/, '')
  const body = [
    'User-agent: *',
    'Allow: /',
    '',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /compare',
    'Disallow: /wishlist',
    'Disallow: /order/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    ''
  ].join('\n')
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  return body
})
