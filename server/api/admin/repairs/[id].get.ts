import type { RepairHistoryRow, RepairRow } from '../../../utils/content'

/** Single repair request with full history (including internal entries) and internal notes. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'repairs:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const row = get<RepairRow>('SELECT * FROM repair_requests WHERE id = ?', [id])
  if (!row) notFound('Repair request not found.')
  const history = all<RepairHistoryRow>('SELECT * FROM repair_status_history WHERE repair_id = ? ORDER BY created_at ASC, rowid ASC', [id])
  return { repair: mapRepair(row, history, { internal: true }) }
})
