import type { EnquiryRow } from '../../../utils/content'

/** Admin enquiry list with search, status/type filters, pagination and status counts. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'enquiries:manage')
  const query = getQuery(event)
  const where: string[] = ['1 = 1']
  const params: Array<string | number> = []

  const q = asString(query.q, 120).replace(/[%_\\]/g, '')
  if (q) {
    const like = `%${q}%`
    where.push(`(e.reference LIKE ? OR e.full_name LIKE ? OR e.email LIKE ? OR e.phone LIKE ? OR e.subject LIKE ? OR e.message LIKE ?)`)
    params.push(like, like, like, like, like, like)
  }
  const status = asString(query.status, 30)
  if (status && status !== 'all') {
    where.push('e.status = ?')
    params.push(status)
  }
  const type = asString(query.type, 30)
  if (type && type !== 'all') {
    where.push('e.type = ?')
    params.push(type)
  }

  const limit = Math.min(Math.max(asInt(query.limit, 12), 1), 100)
  const whereSql = `WHERE ${where.join(' AND ')}`
  const from = `FROM enquiries e LEFT JOIN products p ON p.id = e.product_id LEFT JOIN services s ON s.id = e.service_id`
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c ${from} ${whereSql}`, params)?.c ?? 0
  const pages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(Math.max(asInt(query.page, 1), 1), pages)
  const rows = all<EnquiryRow>(
    `SELECT e.*, p.name AS product_name, s.name AS service_name ${from} ${whereSql} ORDER BY e.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  )

  const counts = all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM enquiries GROUP BY status')
  const countMap: Record<string, number> = { all: 0 }
  for (const c of counts) {
    countMap[c.status] = c.c
    countMap.all! += c.c
  }

  return { items: rows.map(mapEnquiry), total, page, pages, limit, counts: countMap }
})
