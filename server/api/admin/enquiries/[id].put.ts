import { ENQUIRY_STATUSES, type EnquiryStatus } from '~~/shared/types'

export default defineEventHandler(async (event) => {
  requireAdmin(event, 'enquiries:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; status: string; internal_notes: string }>('SELECT * FROM enquiries WHERE id = ?', [id])
  if (!existing) notFound('Enquiry not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const status = body.status === undefined ? existing.status : asString(body.status, 30)
  if (!ENQUIRY_STATUSES.includes(status as EnquiryStatus)) badRequest('Choose a valid enquiry status.', { status: 'Invalid status.' })
  const internal_notes = body.internal_notes === undefined ? existing.internal_notes : asMultiline(body.internal_notes, 5000)

  run('UPDATE enquiries SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?', [status, internal_notes, nowIso(), id])
  return { ok: true, message: 'Enquiry updated.' }
})
