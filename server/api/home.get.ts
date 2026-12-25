import type { HomeData, Promotion, Service, Testimonial } from '~~/shared/types'
import type { PromotionRow, ServiceRow, TestimonialRow } from '../utils/content'
import type { ProductRow } from '../utils/products'

/** Storefront homepage payload: curated products, live promotions, services, approved testimonials and content. */
export default defineEventHandler((): HomeData => {
  const settings = getSettings()
  const runtime = useRuntimeConfig()
  const today = new Date().toISOString().slice(0, 10)

  /* ---------- Featured products (fill up to 8 when fewer are flagged) ---------- */
  const featuredRows = all<ProductRow>(
    `${PRODUCT_SELECT} WHERE p.is_published = 1 AND p.is_featured = 1
     ORDER BY p.is_best_seller DESC, p.sales_count DESC, p.created_at DESC LIMIT 8`
  )
  if (featuredRows.length < 8) {
    const exclude = featuredRows.map((r) => r.id)
    const ph = exclude.length ? `AND p.id NOT IN (${exclude.map(() => '?').join(',')})` : ''
    const fill = all<ProductRow>(
      `${PRODUCT_SELECT} WHERE p.is_published = 1 ${ph}
       ORDER BY (p.stock_quantity > 0) DESC, p.is_best_seller DESC, p.created_at DESC LIMIT ?`,
      [...exclude, 8 - featuredRows.length]
    )
    featuredRows.push(...fill)
  }
  const featured = hydrateProducts(featuredRows)

  /* ---------- New arrivals ---------- */
  const newRows = all<ProductRow>(
    `${PRODUCT_SELECT} WHERE p.is_published = 1 AND p.is_new_arrival = 1
     ORDER BY p.created_at DESC LIMIT 8`
  )
  if (newRows.length < 4) {
    const exclude = newRows.map((r) => r.id)
    const ph = exclude.length ? `AND p.id NOT IN (${exclude.map(() => '?').join(',')})` : ''
    const fill = all<ProductRow>(
      `${PRODUCT_SELECT} WHERE p.is_published = 1 ${ph} ORDER BY p.created_at DESC LIMIT ?`,
      [...exclude, 4 - newRows.length]
    )
    newRows.push(...fill)
  }
  const newArrivals = hydrateProducts(newRows)

  /* ---------- Active, in-window promotions ---------- */
  const promotions: Promotion[] = all<PromotionRow>(
    'SELECT * FROM promotions WHERE is_active = 1 ORDER BY display_order ASC, created_at DESC'
  )
    .filter((p) => {
      const start = (p.starts_at || '').slice(0, 10)
      const end = (p.ends_at || '').slice(0, 10)
      if (start && start > today) return false
      if (end && end < today) return false
      return true
    })
    .map(mapPromotion)

  /* ---------- Published services ---------- */
  const services: Service[] = all<ServiceRow>(
    'SELECT * FROM services WHERE is_published = 1 ORDER BY display_order ASC, name ASC'
  ).map(mapService)

  /* ---------- Approved testimonials only (no fabricated reviews) ---------- */
  const testimonials: Testimonial[] = all<TestimonialRow>(
    "SELECT * FROM testimonials WHERE status = 'approved' ORDER BY is_featured DESC, created_at DESC LIMIT 6"
  ).map(mapTestimonial)

  /* ---------- Brands ---------- */
  const brands = getBrands({ activeOnly: true })

  /* ---------- Real catalogue counts ---------- */
  const stats = {
    products: get<{ c: number }>('SELECT COUNT(*) AS c FROM products WHERE is_published = 1')?.c ?? 0,
    categories: get<{ c: number }>('SELECT COUNT(*) AS c FROM categories WHERE is_active = 1')?.c ?? 0,
    brands: get<{ c: number }>('SELECT COUNT(*) AS c FROM brands WHERE is_active = 1')?.c ?? 0,
    services: services.length
  }

  const commerce = {
    ...settings.commerce,
    paystackEnabled: settings.commerce.paystackEnabled && !!runtime.paystackSecretKey
  }

  return {
    featured,
    newArrivals,
    promotions,
    services,
    testimonials,
    brands,
    stats,
    content: settings.content,
    commerce,
    site: settings.site
  }
})
