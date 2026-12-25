import type { RepairRow } from '../../utils/content'

/** Aggregated dashboard metrics — all computed from live database records. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'dashboard:view')

  const count = (sql: string, params: Array<string | number> = []) => get<{ c: number }>(sql, params)?.c ?? 0
  const sum = (sql: string, params: Array<string | number> = []) => get<{ s: number | null }>(sql, params)?.s ?? 0

  const metrics = {
    products_total: count('SELECT COUNT(*) AS c FROM products'),
    products_published: count('SELECT COUNT(*) AS c FROM products WHERE is_published = 1'),
    products_available: count('SELECT COUNT(*) AS c FROM products WHERE is_published = 1 AND (stock_quantity > 0 OR allow_backorders = 1)'),
    products_out_of_stock: count('SELECT COUNT(*) AS c FROM products WHERE is_published = 1 AND stock_quantity <= 0 AND allow_backorders = 0'),
    products_low_stock: count('SELECT COUNT(*) AS c FROM products WHERE stock_quantity > 0 AND stock_quantity <= min_stock_level'),
    categories_total: count('SELECT COUNT(*) AS c FROM categories'),
    brands_total: count('SELECT COUNT(*) AS c FROM brands'),
    enquiries_total: count('SELECT COUNT(*) AS c FROM enquiries'),
    enquiries_new: count(`SELECT COUNT(*) AS c FROM enquiries WHERE status = 'new'`),
    repairs_pending: count(`SELECT COUNT(*) AS c FROM repair_requests WHERE status IN ('received','under_review')`),
    repairs_active: count(
      `SELECT COUNT(*) AS c FROM repair_requests WHERE status IN ('device_received','diagnosing','awaiting_approval','repairing','ready_for_collection')`
    ),
    repairs_completed: count(`SELECT COUNT(*) AS c FROM repair_requests WHERE status = 'completed'`),
    repairs_total: count('SELECT COUNT(*) AS c FROM repair_requests'),
    orders_total: count('SELECT COUNT(*) AS c FROM orders'),
    orders_pending: count(`SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending','confirmed','processing','ready_for_pickup')`),
    revenue_paid: sum(`SELECT SUM(total) AS s FROM orders WHERE payment_status = 'paid' AND status != 'cancelled'`),
    testimonials_pending: count(`SELECT COUNT(*) AS c FROM testimonials WHERE status = 'pending'`)
  }

  /* ---- Sales by month (last 6 months, paid orders only) ---- */
  const months: Array<{ key: string; label: string; revenue: number; orders: number }> = []
  const cursor = new Date()
  cursor.setDate(1)
  for (let i = 5; i >= 0; i--) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth() - i, 1)
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-NG', { month: 'short' }),
      revenue: 0,
      orders: 0
    })
  }
  const salesRows = all<{ ym: string; revenue: number; orders: number }>(
    `SELECT substr(COALESCE(paid_at, created_at), 1, 7) AS ym, SUM(total) AS revenue, COUNT(*) AS orders
     FROM orders WHERE payment_status = 'paid' AND status != 'cancelled'
       AND COALESCE(paid_at, created_at) >= ?
     GROUP BY ym`,
    [new Date(cursor.getFullYear(), cursor.getMonth() - 5, 1).toISOString()]
  )
  for (const row of salesRows) {
    const m = months.find((x) => x.key === row.ym)
    if (m) {
      m.revenue = row.revenue
      m.orders = row.orders
    }
  }

  /* ---- Category distribution (published products, top level) ---- */
  const categoryRows = all<{ name: string; c: number }>(
    `SELECT c.name AS name, COUNT(p.id) AS c
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.is_published = 1 AND c.parent_id IS NOT NULL
     GROUP BY c.parent_id ORDER BY c DESC LIMIT 6`
  )
  // Resolve parent names for a clean top-level breakdown
  const catDistribution = all<{ name: string; c: number }>(
    `SELECT root.name AS name, COUNT(p.id) AS c
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN categories parent ON parent.id = c.parent_id
     JOIN categories root ON root.id = COALESCE(parent.parent_id, c.parent_id, c.id)
     WHERE p.is_published = 1
     GROUP BY root.id ORDER BY c DESC`
  )
  void categoryRows

  /* ---- Repair request statistics by status ---- */
  const repairStats = all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM repair_requests GROUP BY status').map((r) => ({
    status: r.status,
    count: r.c
  }))

  /* ---- Order status distribution ---- */
  const orderStats = all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM orders GROUP BY status').map((r) => ({
    status: r.status,
    count: r.c
  }))

  /* ---- Recent activity ---- */
  const recentOrders = all<{
    id: string
    order_number: string
    customer_name: string
    total: number
    status: string
    payment_status: string
    created_at: string
  }>('SELECT id, order_number, customer_name, total, status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 5')

  const recentEnquiries = all<{
    id: string
    reference: string
    type: string
    full_name: string
    subject: string
    status: string
    created_at: string
  }>('SELECT id, reference, type, full_name, subject, status, created_at FROM enquiries ORDER BY created_at DESC LIMIT 5')

  const recentRepairs = all<RepairRow>('SELECT * FROM repair_requests ORDER BY created_at DESC LIMIT 5').map((r) =>
    mapRepair(r, [], { internal: true })
  )

  const lowStock = all<{
    id: string
    name: string
    sku: string
    stock_quantity: number
    min_stock_level: number
    image_url: string | null
    is_published: number
  }>(
    `SELECT p.id, p.name, p.sku, p.stock_quantity, p.min_stock_level, p.is_published,
       (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY display_order ASC LIMIT 1) AS image_url
     FROM products p WHERE p.stock_quantity <= p.min_stock_level
     ORDER BY (p.stock_quantity = 0) DESC, p.stock_quantity ASC, p.name ASC LIMIT 8`
  ).map((r) => ({ ...r, is_published: !!r.is_published }))

  return {
    metrics,
    charts: {
      salesByMonth: months,
      categoryDistribution: catDistribution,
      repairStats,
      orderStats
    },
    recentOrders,
    recentEnquiries,
    recentRepairs,
    lowStock,
    generatedAt: nowIso()
  }
})
