import { TESTIMONIAL_STATUSES } from '~~/shared/types'
import type { TestimonialRow } from '../../../utils/content'

/** Admin testimonial list with optional status filter and counts for the moderation tabs. */
export default defineEventHandler((event) => {
  requireAdmin(event, 'testimonials:manage')
  const query = getQuery(event)

  const countMap: Record<string, number> = { all: 0, pending: 0, approved: 0, rejected: 0 }
  const countRows = all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM testimonials GROUP BY status')
  for (const c of countRows) {
    countMap[c.status] = c.c
    countMap.all = (countMap.all ?? 0) + c.c
  }

  const status = asString(query.status, 20)
  const where = status && status !== 'all' && TESTIMONIAL_STATUSES.includes(status as (typeof TESTIMONIAL_STATUSES)[number]) ? 'WHERE status = ?' : ''
  const params = where ? [status] : []

  const rows = all<TestimonialRow>(
    `SELECT * FROM testimonials ${where} ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, created_at DESC, rowid DESC`,
    params
  )

  return { testimonials: rows.map(mapTestimonial), counts: countMap }
})
