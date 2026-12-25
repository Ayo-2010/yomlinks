import type { RepairHistoryRow, RepairRow } from '../../utils/content'

/** Customer-facing repair tracking. Requires the reference number AND matching phone or email. */
export default defineEventHandler(async (event) => {
  rateLimit(`repair-track:ip:${clientIp(event)}`, 30, 10 * 60 * 1000)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const reference = asString(body?.reference, 40).toUpperCase()
  const contact = asString(body?.contact, 254).toLowerCase()

  const fields: Record<string, string> = {}
  if (!reference) fields.reference = 'Enter your repair reference number.'
  if (!contact) fields.contact = 'Enter the phone number or email used for the booking.'
  if (Object.keys(fields).length) badRequest('Please check the highlighted fields.', fields)

  const row = get<RepairRow>('SELECT * FROM repair_requests WHERE reference = ? COLLATE NOCASE', [reference])
  if (!row) notFound('No repair request matches those details. Please check your reference number and contact information.')

  const contactDigits = phoneDigits(contact)
  const phoneMatches =
    contactDigits.length >= 10 &&
    (phoneDigits(row.phone) === contactDigits ||
      phoneDigits(row.phone).endsWith(contactDigits.slice(-10)) ||
      contactDigits.endsWith(phoneDigits(row.phone).slice(-10)))
  const emailMatches = row.email.toLowerCase() === contact
  if (!phoneMatches && !emailMatches) {
    notFound('No repair request matches those details. Please check your reference number and contact information.')
  }

  const history = all<RepairHistoryRow>('SELECT * FROM repair_status_history WHERE repair_id = ? ORDER BY created_at ASC, rowid ASC', [
    row.id
  ])

  // Only customer-visible history and never internal notes.
  return { repair: mapRepair(row, history, { internal: false }) }
})
