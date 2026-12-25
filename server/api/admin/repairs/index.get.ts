import { REPAIR_STATUSES, type RepairStatus } from '~~/shared/types'
import type { RepairRow } from '../../../utils/content'

/** Admin repair request list with search, status filter, pagination and per-status counts for the tabs. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'repairs:manage')
  const query = getQuery(event)

  // Filters shared by the list and the status tab counts (everything except status itself).
  const baseWhere: string[] = ['1 = 1']
  const baseParams: Array<string | number> = []

  const q = asString(query.q, 120).replace(/[%_\\]/g, '')
  if (q) {
    const like = `%${q}%`
    baseWhere.push(
      `(reference LIKE ? OR full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR device_type LIKE ?
        OR device_brand LIKE ? OR device_model LIKE ? OR problem_category LIKE ? OR problem_description LIKE ?)`
    )
    baseParams.push(like, like, like, like, like, like, like, like, like)
  }

  // Counts per status for the tabs (all + each known stage).
  const countMap: Record<string, number> = { all: 0 }
  for (const s of REPAIR_STATUSES) countMap[s] = 0
  const countRows = all<{ status: string; c: number }>(
    `SELECT status, COUNT(*) AS c FROM repair_requests WHERE ${baseWhere.join(' AND ')} GROUP BY status`,
    baseParams
  )
  for (const c of countRows) {
    countMap[c.status] = c.c
    countMap.all = (countMap.all ?? 0) + c.c
  }

  const where = [...baseWhere]
  const params = [...baseParams]
  const status = asString(query.status, 30)
  if (status && status !== 'all' && REPAIR_STATUSES.includes(status as RepairStatus)) {
    where.push('status = ?')
    params.push(status)
  }

  const limit = Math.min(Math.max(asInt(query.limit, 12), 1), 100)
  const whereSql = `WHERE ${where.join(' AND ')}`
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c FROM repair_requests ${whereSql}`, params)?.c ?? 0
  const pages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(Math.max(asInt(query.page, 1), 1), pages)
  const rows = all<RepairRow>(
    `SELECT * FROM repair_requests ${whereSql} ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  )

  return {
    items: rows.map((row) => mapRepair(row, [], { internal: true })),
    total,
    page,
    pages,
    limit,
    counts: countMap
  }
})
