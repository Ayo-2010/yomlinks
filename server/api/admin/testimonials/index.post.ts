import { randomUUID } from 'node:crypto'

function badImageUrl(url: string): boolean {
  if (!url) return false
  if (url.startsWith('https://') || url.startsWith('http://')) return false
  return !url.startsWith('/')
}

/** Add a testimonial from the admin (a real review collected in store, by email or WhatsApp). Published immediately. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'testimonials:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const customer_name = asString(body.customer_name, 100)
  const email = asString(body.email, 254).toLowerCase()
  const rating = asInt(body.rating, 0)
  const review = asMultiline(body.review, 2000)
  const product_service = asString(body.product_service, 160)
  const image_url = asString(body.image_url, 500)
  const product_id = asString(body.product_id, 60) || null

  const errors: Record<string, string> = {}
  if (customer_name.length < 2) errors.customer_name = 'Enter the customer name.'
  if (email && !isEmail(email)) errors.email = 'Enter a valid email address.'
  if (rating < 1 || rating > 5) errors.rating = 'Choose a rating between 1 and 5.'
  if (review.length < 15) errors.review = 'The review should be at least 15 characters.'
  if (badImageUrl(image_url)) errors.image_url = 'Invalid image URL.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  const now = nowIso()
  run(
    'INSERT INTO testimonials (id, customer_name, email, rating, review, product_service, image_url, product_id, status, is_featured, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, customer_name, email, rating, review, product_service, image_url, product_id, 'approved', boolInt(asBool(body.is_featured)), now, now]
  )
  setResponseStatus(event, 201)
  return { ok: true, id, message: 'Testimonial published for ' + customer_name + '.' }
})
