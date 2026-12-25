import { TESTIMONIAL_STATUSES } from '~~/shared/types'

/** Approve, reject, feature or unfeature a testimonial. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'testimonials:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; status: string; is_featured: number }>('SELECT id, status, is_featured FROM testimonials WHERE id = ?', [id])
  if (!existing) notFound('Testimonial not found.')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const status = body.status === undefined ? existing.status : asString(body.status, 20)
  if (!TESTIMONIAL_STATUSES.includes(status as (typeof TESTIMONIAL_STATUSES)[number])) badRequest('Invalid testimonial status.')
  const is_featured = body.is_featured === undefined ? !!existing.is_featured : asBool(body.is_featured)
  run('UPDATE testimonials SET status = ?, is_featured = ?, updated_at = ? WHERE id = ?', [status, boolInt(is_featured), nowIso(), id])
  return { ok: true, message: status === 'approved' ? 'Review approved and published.' : status === 'rejected' ? 'Review rejected.' : 'Review updated.' }
})
