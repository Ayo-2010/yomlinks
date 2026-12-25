import { randomUUID } from 'node:crypto'
/** Public testimonial submission. Reviews are stored as "pending" until an admin approves them. */
export default defineEventHandler(async (event) => {
  rateLimit(`testimonial:ip:${clientIp(event)}`, 5, 60 * 60 * 1000)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  if (asString(body?.website, 100)) return { ok: true }

  const customer_name = asString(body?.customer_name, 100)
  const email = asString(body?.email, 254).toLowerCase()
  const rating = asInt(body?.rating, 0)
  const review = asMultiline(body?.review, 2000)
  const product_service = asString(body?.product_service, 160)
  const product_id = asString(body?.product_id, 60) || null

  const errors: Record<string, string> = {}
  if (customer_name.length < 2) errors.customer_name = 'Enter your name.'
  if (email && !isEmail(email)) errors.email = 'Enter a valid email address.'
  if (rating < 1 || rating > 5) errors.rating = 'Choose a rating from 1 to 5 stars.'
  if (review.length < 15) errors.review = 'Please write at least 15 characters about your experience.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  run(
    `INSERT INTO testimonials (id, customer_name, email, rating, review, product_service, image_url, product_id, status, is_featured, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, '', ?, 'pending', 0, ?, ?)`,
    [randomUUID(), customer_name, email, rating, review, product_service, product_id, nowIso(), nowIso()]
  )

  return {
    ok: true,
    message: 'Thank you for sharing your experience! Your review will appear once it has been approved by our team.'
  }
})
