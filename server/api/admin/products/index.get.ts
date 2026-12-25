import type { ProductRow } from '../../../utils/products'

/** Admin product list — includes drafts, cost prices, stock and filters. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'products:manage')
  const query = getQuery(event)

  const where: string[] = ['1 = 1']
  const params: Array<string | number> = []
  const from = `FROM products p
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN categories c ON c.id = p.category_id`

  const q = asString(query.q, 120).replace(/[%_\\]/g, '')
  if (q) {
    const like = `%${q}%`
    where.push(`(p.name LIKE ? OR p.sku LIKE ? OR p.model_number LIKE ? OR IFNULL(b.name, '') LIKE ? OR IFNULL(c.name, '') LIKE ?)`)
    params.push(like, like, like, like, like)
  }

  const status = asString(query.status, 20)
  if (status === 'published') where.push('p.is_published = 1')
  else if (status === 'draft') where.push('p.is_published = 0')
  else if (status === 'featured') where.push('p.is_featured = 1')

  const stock = asString(query.stock, 20)
  if (stock === 'out') where.push('p.stock_quantity <= 0')
  else if (stock === 'low') where.push('p.stock_quantity > 0 AND p.stock_quantity <= p.min_stock_level')
  else if (stock === 'in') where.push('p.stock_quantity > 0')

  const category = asString(query.category, 60)
  if (category) {
    where.push('p.category_id = ?')
    params.push(category)
  }
  const brand = asString(query.brand, 60)
  if (brand) {
    where.push('p.brand_id = ?')
    params.push(brand)
  }

  const sortMap: Record<string, string> = {
    newest: 'p.created_at DESC',
    oldest: 'p.created_at ASC',
    name_asc: 'p.name COLLATE NOCASE ASC',
    name_desc: 'p.name COLLATE NOCASE DESC',
    price_desc: 'p.price DESC',
    price_asc: 'p.price ASC',
    stock_asc: 'p.stock_quantity ASC',
    stock_desc: 'p.stock_quantity DESC',
    updated: 'p.updated_at DESC'
  }
  const sort = sortMap[asString(query.sort, 20)] ?? sortMap.newest

  const limit = Math.min(Math.max(asInt(query.limit, 10), 1), 100)
  const whereSql = `WHERE ${where.join(' AND ')}`
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c ${from} ${whereSql}`, params)?.c ?? 0
  const pages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(Math.max(asInt(query.page, 1), 1), pages)

  const rows = all<ProductRow>(`${PRODUCT_SELECT} ${whereSql} ORDER BY ${sort} LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    (page - 1) * limit
  ])
  const items = hydrateProducts(rows, { admin: true })

  return { items, total, page, pages, limit }
})
