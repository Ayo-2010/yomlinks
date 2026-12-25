import type { ProductRow } from '../../utils/products'

/** Public catalogue query with search, filters, sorting and pagination. */
export default defineEventHandler((event) => {
  const query = getQuery(event)
  const where: string[] = ['p.is_published = 1']
  const params: Array<string | number> = []

  const from = `FROM products p
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN categories c ON c.id = p.category_id`

  /* ---- Search: name, brand, model, SKU, category, description, tags & specifications ---- */
  const q = asString(query.q, 120).replace(/[%_\\]/g, '')
  if (q) {
    const like = `%${q}%`
    where.push(`(p.name LIKE ? OR p.sku LIKE ? OR p.model_number LIKE ? OR p.short_description LIKE ? OR p.tags LIKE ?
      OR IFNULL(b.name, '') LIKE ? OR IFNULL(c.name, '') LIKE ?
      OR EXISTS (SELECT 1 FROM product_specifications s WHERE s.product_id = p.id AND (s.value LIKE ? OR s.label LIKE ?)))`)
    params.push(like, like, like, like, like, like, like, like, like)
  }

  /* ---- Category (includes descendant categories) ---- */
  const category = asString(query.category, 120)
  if (category) {
    const ids = getCategoryDescendantIds(category)
    if (!ids.length) return { items: [], total: 0, page: 1, pages: 0, limit: 12 }
    where.push(`p.category_id IN (${ids.map(() => '?').join(',')})`)
    params.push(...ids)
  }

  /* ---- Brands ---- */
  const brand = asString(query.brand, 300)
  if (brand) {
    const slugs = brand.split(',').map((s) => s.trim()).filter(Boolean)
    if (slugs.length) {
      where.push(`b.slug IN (${slugs.map(() => '?').join(',')})`)
      params.push(...slugs)
    }
  }

  /* ---- Product type / condition ---- */
  const type = asString(query.type, 40)
  if (type) {
    where.push('p.product_type = ?')
    params.push(type)
  }
  const condition = asString(query.condition, 40)
  if (condition) {
    where.push('p.condition = ?')
    params.push(condition)
  }

  /* ---- Price range ---- */
  const min = asNumberOrNull(query.min)
  const max = asNumberOrNull(query.max)
  if (min !== null && min >= 0) {
    where.push('p.price >= ?')
    params.push(Math.round(min))
  }
  if (max !== null && max >= 0) {
    where.push('p.price <= ?')
    params.push(Math.round(max))
  }

  /* ---- Availability & badges ---- */
  const availability = asString(query.availability, 20)
  if (availability === 'in_stock') where.push('(p.stock_quantity > 0 OR p.allow_backorders = 1)')
  if (availability === 'out_of_stock') where.push('p.stock_quantity <= 0 AND p.allow_backorders = 0')
  // Unless the store is set to show sold-out products, browsing hides items with no stock (and no backorders).
  // Shoppers who explicitly filter for "Out of stock" can still find them.
  if (!availability && !getSettings().commerce.showOutOfStock) where.push('(p.stock_quantity > 0 OR p.allow_backorders = 1)')
  if (asBool(query.featured)) where.push('p.is_featured = 1')
  if (asBool(query.on_sale)) where.push('p.previous_price IS NOT NULL AND p.previous_price > p.price')

  const whereSql = `WHERE ${where.join(' AND ')}`

  const sortMap: Record<string, string> = {
    featured: 'p.is_featured DESC, p.is_best_seller DESC, p.sales_count DESC, p.created_at DESC',
    newest: 'p.is_new_arrival DESC, p.created_at DESC',
    price_asc: 'p.price ASC, p.name COLLATE NOCASE ASC',
    price_desc: 'p.price DESC, p.name COLLATE NOCASE ASC',
    name_asc: 'p.name COLLATE NOCASE ASC',
    discount: '(p.previous_price IS NOT NULL AND p.previous_price > p.price) DESC, (IFNULL(p.previous_price, 0) - p.price) DESC'
  }
  const sort = sortMap[asString(query.sort, 20)] ?? sortMap.featured

  const limit = Math.min(Math.max(asInt(query.limit, 12), 1), 48)
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c ${from} ${whereSql}`, params)?.c ?? 0
  const pages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(Math.max(asInt(query.page, 1), 1), pages)

  const rows = all<ProductRow>(
    `${PRODUCT_SELECT} ${whereSql} ORDER BY ${sort} LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  )
  const items = hydrateProducts(rows)

  return { items, total, page, pages, limit }
})
