import { randomUUID } from 'node:crypto'
import { REPAIR_STATUSES, REPAIR_STATUS_LABELS, type RepairStatus } from '~~/shared/types'
import type { RepairHistoryRow, RepairRow } from '../../../utils/content'

/**
 * Update a repair request: status, technician, estimated completion, internal notes and an optional
 * customer-visible update. A history entry is recorded whenever the status changes or a customer note is supplied.
 */
export default defineEventHandler(async (event) => {
  const user = requireAdmin(event, 'repairs:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<RepairRow>('SELECT * FROM repair_requests WHERE id = ?', [id])
  if (!existing) notFound('Repair request not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const status = (body.status === undefined ? existing.status : asString(body.status, 30)) as RepairStatus
  const technician = body.technician === undefined ? existing.technician : asString(body.technician, 100)
  const estimated_completion = body.estimated_completion === undefined ? existing.estimated_completion : asString(body.estimated_completion, 20)
  const internal_notes = body.internal_notes === undefined ? existing.internal_notes : asMultiline(body.internal_notes, 5000)
  const customerNote = asMultiline(body.customerNote, 1500)

  const errors: Record<string, string> = {}
  if (!REPAIR_STATUSES.includes(status)) errors.status = 'Choose a valid repair status.'
  if (estimated_completion && !/^\d{4}-\d{2}-\d{2}$/.test(estimated_completion)) errors.estimated_completion = 'Enter a valid date.'
  if (technician.length > 100) errors.technician = 'Technician name is too long.'
  if (customerNote.length > 1500) errors.customerNote = 'Keep customer updates under 1,500 characters.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const now = nowIso()
  const statusChanged = status !== existing.status
  transaction(() => {
    run(
      'UPDATE repair_requests SET status = ?, technician = ?, estimated_completion = ?, internal_notes = ?, updated_at = ? WHERE id = ?',
      [status, technician, estimated_completion, internal_notes, now, id]
    )
    if (statusChanged || customerNote) {
      const note = customerNote || 'Status updated to: ' + REPAIR_STATUS_LABELS[status] + '.'
      run(
        'INSERT INTO repair_status_history (id, repair_id, status, note, is_customer_visible, created_by, created_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
        [randomUUID(), id, status, note, user.id, now]
      )
    }
  })

  const updated = get<RepairRow>('SELECT * FROM repair_requests WHERE id = ?', [id])!
  const history = all<RepairHistoryRow>('SELECT * FROM repair_status_history WHERE repair_id = ? ORDER BY created_at ASC, rowid ASC', [id])
  const message = statusChanged
    ? 'Status changed to ' + REPAIR_STATUS_LABELS[status] + '.'
    : customerNote
      ? 'Customer update added to the tracking timeline.'
      : 'Repair request details saved.'
  return { ok: true, repair: mapRepair(updated, history, { internal: true }), message }
})
