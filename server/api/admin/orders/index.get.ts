import { ORDER_STATUSES, PAYMENT_STATUSES, type OrderStatus, type PaymentStatus } from '~~/shared/types'
import type { OrderRow } from '../../../utils/content'

/** Admin order list with search, status/payment filters, pagination and per-status counts for the tabs. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'orders:manage')
  const query = getQuery(event)

  // Filters shared by the list and the status tab counts (everything except status itself).
  const baseWhere: string[] = ['1 = 1']
  const baseParams: Array<string | number> = []

  const q = asString(query.q, 120).replace(/[%_\\]/g, '')
  if (q) {
    const like = `%${q}%`
    baseWhere.push(
      '(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.email LIKE ? OR o.phone LIKE ? OR o.payment_reference LIKE ?)'
    )
    baseParams.push(like, like, like, like, like)
  }
  const payment = asString(query.payment, 30)
  if (payment && payment !== 'all' && PAYMENT_STATUSES.includes(payment as PaymentStatus)) {
    baseWhere.push('o.payment_status = ?')
    baseParams.push(payment)
  }

  // Counts per status for the tabs (all + each known status).
  const countMap: Record<string, number> = { all: 0 }
  for (const s of ORDER_STATUSES) countMap[s] = 0
  const countRows = all<{ status: string; c: number }>(
    `SELECT status, COUNT(*) AS c FROM orders o WHERE ${baseWhere.join(' AND ')} GROUP BY status`,
    baseParams
  )
  for (const c of countRows) {
    countMap[c.status] = c.c
    countMap.all = (countMap.all ?? 0) + c.c
  }

  const where = [...baseWhere]
  const params = [...baseParams]
  const status = asString(query.status, 30)
  if (status && status !== 'all' && ORDER_STATUSES.includes(status as OrderStatus)) {
    where.push('o.status = ?')
    params.push(status)
  }

  const limit = Math.min(Math.max(asInt(query.limit, 10), 1), 100)
  const whereSql = `WHERE ${where.join(' AND ')}`
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders o ${whereSql}`, params)?.c ?? 0
  const pages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(Math.max(asInt(query.page, 1), 1), pages)
  const rows = all<OrderRow>(
    `SELECT o.* FROM orders o ${whereSql} ORDER BY o.created_at DESC, o.rowid DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  )

  return { items: rows.map((row) => mapOrder(row)), total, page, pages, limit, counts: countMap }
})
