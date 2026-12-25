import { randomUUID } from 'node:crypto'
import { ENQUIRY_TYPES } from '~~/shared/types'

/** Public enquiry endpoint: general contact, product question, quote request or service enquiry. */
export default defineEventHandler(async (event) => {
  rateLimit(`enquiry:ip:${clientIp(event)}`, 10, 60 * 60 * 1000)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))

  if (asString(body?.website, 100)) return { ok: true, reference: 'YL-E-000000' }

  const type = asString(body?.type, 20) || 'general'
  const full_name = asString(body?.full_name, 120)
  const email = asString(body?.email, 254).toLowerCase()
  const phone = asString(body?.phone, 30)
  const subject = asString(body?.subject, 200)
  const message = asMultiline(body?.message, 5000)
  const product_id = asString(body?.product_id, 60) || null
  const service_id = asString(body?.service_id, 60) || null

  const errors: Record<string, string> = {}
  if (!ENQUIRY_TYPES.includes(type as (typeof ENQUIRY_TYPES)[number])) errors.type = 'Invalid enquiry type.'
  if (full_name.length < 2) errors.full_name = 'Enter your full name.'
  if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  if (phone && !isValidPhone(phone)) errors.phone = 'Enter a valid phone number.'
  if (type !== 'quote' && message.length < 5) errors.message = 'Please enter a short message.'
  if (message.length > 5000) errors.message = 'Message is too long.'

  let productName: string | null = null
  if (product_id) {
    const product = get<{ id: string; name: string }>('SELECT id, name FROM products WHERE id = ? AND is_published = 1', [product_id])
    if (!product) errors.product_id = 'The selected product is no longer available.'
    else productName = product.name
  }
  if (type === 'product' && !product_id) errors.product_id = 'Product is required for a product enquiry.'
  if (service_id) {
    const svc = get<{ id: string }>('SELECT id FROM services WHERE id = ?', [service_id])
    if (!svc) errors.service_id = 'The selected service is no longer available.'
  }

  // Quote request items — validated and titles refreshed from the database where possible
  const items: Array<{ name: string; quantity: number; price?: number; sku?: string }> = []
  if (type === 'quote') {
    const rawItems = Array.isArray(body?.items) ? (body.items as Array<Record<string, unknown>>).slice(0, 40) : []
    for (const raw of rawItems) {
      const pid = asString(raw.product_id, 60)
      const qty = Math.min(Math.max(asInt(raw.quantity, 1), 1), 999)
      if (pid) {
        const p = get<{ name: string; price: number; sku: string }>('SELECT name, price, sku FROM products WHERE id = ?', [pid])
        if (p) items.push({ name: p.name, quantity: qty, price: p.price, sku: p.sku })
      } else {
        const name = asString(raw.name, 160)
        if (name) items.push({ name, quantity: qty })
      }
    }
    if (!items.length && message.length < 5) errors.items = 'Add at least one product or describe what you need.'
  }

  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  let reference = refCode('E')
  for (let i = 0; i < 5 && get('SELECT id FROM enquiries WHERE reference = ?', [reference]); i++) reference = refCode('E')
  const now = nowIso()
  const finalSubject =
    subject || (type === 'product' && productName ? `Product enquiry: ${productName}` : type === 'quote' ? 'Quote request' : 'Website enquiry')

  run(
    `INSERT INTO enquiries (id, reference, type, full_name, email, phone, subject, message, product_id, service_id, items, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`,
    [id, reference, type, full_name, email, phone, finalSubject, message, product_id, service_id, JSON.stringify(items), now, now]
  )

  return { ok: true, reference, message: 'Thank you — your message has been received. Our team will get back to you shortly.' }
})
