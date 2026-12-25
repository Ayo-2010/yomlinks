/** Inventory overview: stock levels, low-stock alerts, valuation and movement history. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'inventory:manage')
  const query = getQuery(event)
  const filter = asString(query.filter, 20)
  const q = asString(query.q, 100).replace(/[%_\\]/g, '')

  const where: string[] = ['1 = 1']
  const params: Array<string | number> = []
  if (filter === 'low') where.push('p.stock_quantity > 0 AND p.stock_quantity <= p.min_stock_level')
  if (filter === 'out') where.push('p.stock_quantity <= 0')
  if (q) {
    where.push('(p.name LIKE ? OR p.sku LIKE ?)')
    params.push(`%${q}%`, `%${q}%`)
  }

  const products = all<{
    id: string
    name: string
    sku: string
    price: number
    cost_price: number | null
    stock_quantity: number
    min_stock_level: number
    allow_backorders: number
    is_published: number
    image_url: string | null
  }>(
    `SELECT p.id, p.name, p.sku, p.price, p.cost_price, p.stock_quantity, p.min_stock_level, p.allow_backorders, p.is_published,
       (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY display_order ASC LIMIT 1) AS image_url
     FROM products p WHERE ${where.join(' AND ')}
     ORDER BY (p.stock_quantity <= 0) DESC, (p.stock_quantity <= p.min_stock_level) DESC, p.name COLLATE NOCASE ASC`,
    params
  ).map((p) => ({
    ...p,
    allow_backorders: !!p.allow_backorders,
    is_published: !!p.is_published,
    stock_status: p.stock_quantity <= 0 ? 'out_of_stock' : p.stock_quantity <= p.min_stock_level ? 'low_stock' : 'in_stock'
  }))

  const movementProductId = asString(query.productId, 60)
  const movements = all<{
    id: string
    product_id: string
    product_name: string
    sku: string
    change: number
    reason: string
    note: string
    reference: string
    balance_after: number
    created_by: string | null
    created_by_name: string | null
    created_at: string
  }>(
    `SELECT m.*, p.name AS product_name, p.sku AS sku, u.name AS created_by_name
     FROM inventory_movements m JOIN products p ON p.id = m.product_id LEFT JOIN admin_users u ON u.id = m.created_by
     ${movementProductId ? 'WHERE m.product_id = ?' : ''}
     ORDER BY m.created_at DESC, m.rowid DESC LIMIT 60`,
    movementProductId ? [movementProductId] : []
  )

  const totals = get<{ units: number | null; cost_value: number | null; retail_value: number | null }>(
    `SELECT SUM(stock_quantity) AS units, SUM(stock_quantity * IFNULL(cost_price, 0)) AS cost_value, SUM(stock_quantity * price) AS retail_value FROM products`
  )
  const alerts = get<{ low: number; out: number }>(
    `SELECT SUM(CASE WHEN stock_quantity > 0 AND stock_quantity <= min_stock_level THEN 1 ELSE 0 END) AS low,
            SUM(CASE WHEN stock_quantity <= 0 THEN 1 ELSE 0 END) AS out FROM products`
  )

  return {
    products,
    movements,
    summary: {
      total_units: totals?.units ?? 0,
      stock_value_cost: Math.round(totals?.cost_value ?? 0),
      stock_value_retail: Math.round(totals?.retail_value ?? 0),
      low_stock: alerts?.low ?? 0,
      out_of_stock: alerts?.out ?? 0
    }
  }
})
