import type { EnquiryRow } from '../../../utils/content'

export default defineEventHandler((event) => {
  requireAdmin(event, 'enquiries:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const row = get<EnquiryRow>(
    `SELECT e.*, p.name AS product_name, s.name AS service_name
     FROM enquiries e LEFT JOIN products p ON p.id = e.product_id LEFT JOIN services s ON s.id = e.service_id WHERE e.id = ?`,
    [id]
  )
  if (!row) notFound('Enquiry not found.')
  return { enquiry: mapEnquiry(row) }
})
