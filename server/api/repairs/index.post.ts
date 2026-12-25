import { randomUUID } from 'node:crypto'
import type { MultiPartData } from 'h3'
import { DEVICE_TYPES } from '~~/shared/types'

/** Public repair booking endpoint. Accepts multipart/form-data (with optional device photos). */
export default defineEventHandler(async (event) => {
  rateLimit(`repair:ip:${clientIp(event)}`, 8, 60 * 60 * 1000)

  const parts = await readMultipartFormData(event)
  if (!parts) badRequest('Invalid form submission.')

  const fields: Record<string, string> = {}
  const files: MultiPartData[] = []
  for (const part of parts) {
    if (part.filename) {
      if (part.data?.byteLength && part.name !== 'website') files.push(part)
    } else if (part.name) {
      fields[part.name] = Buffer.from(part.data).toString('utf8').trim()
    }
  }

  // Honeypot: silently accept bot submissions without storing them.
  if (fields.website) return { ok: true, reference: 'YL-R-000000' }

  const full_name = asString(fields.full_name, 120)
  const phone = asString(fields.phone, 30)
  const email = asString(fields.email, 254).toLowerCase()
  const device_type = asString(fields.device_type, 40)
  const device_brand = asString(fields.device_brand, 80)
  const device_model = asString(fields.device_model, 120)
  const problem_category = asString(fields.problem_category, 100)
  const problem_description = asMultiline(fields.problem_description, 3000)
  const preferred_date = asString(fields.preferred_date, 20)
  const notes = asMultiline(fields.notes, 1500)

  const errors: Record<string, string> = {}
  if (full_name.length < 2) errors.full_name = 'Enter your full name.'
  if (!isValidPhone(phone)) errors.phone = 'Enter a valid phone number (e.g. 0803 123 4567).'
  if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  if (!DEVICE_TYPES.includes(device_type as (typeof DEVICE_TYPES)[number])) errors.device_type = 'Select the type of device.'
  if (!problem_category) errors.problem_category = 'Select a problem category.'
  if (problem_description.length < 10) errors.problem_description = 'Please describe the problem in at least 10 characters.'
  if (preferred_date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferred_date) || Number.isNaN(Date.parse(preferred_date))) {
      errors.preferred_date = 'Enter a valid date.'
    } else if (preferred_date < new Date().toISOString().slice(0, 10)) {
      errors.preferred_date = 'Preferred date cannot be in the past.'
    }
  }
  if (files.length > 3) errors.images = 'You can upload up to 3 photos.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  // Store uploaded photos (validated for type, signature and size)
  const imageUrls: string[] = []
  for (const file of files) {
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type || '')) {
      badRequest('Please check the highlighted fields.', { images: 'Photos must be JPG, PNG, WEBP or GIF images.' })
    }
    imageUrls.push(storeImage(file.data, file.type || ''))
  }

  const id = randomUUID()
  let reference = refCode('R')
  for (let i = 0; i < 5 && get('SELECT id FROM repair_requests WHERE reference = ?', [reference]); i++) reference = refCode('R')
  const now = nowIso()

  transaction(() => {
    run(
      `INSERT INTO repair_requests (id, reference, full_name, phone, email, device_type, device_brand, device_model,
         problem_category, problem_description, preferred_date, notes, image_urls, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?)`,
      [
        id,
        reference,
        full_name,
        phone,
        email,
        device_type,
        device_brand,
        device_model,
        problem_category,
        problem_description,
        preferred_date,
        notes,
        JSON.stringify(imageUrls),
        now,
        now
      ]
    )
    run(
      `INSERT INTO repair_status_history (id, repair_id, status, note, is_customer_visible, created_by, created_at)
       VALUES (?, ?, 'received', ?, 1, NULL, ?)`,
      [randomUUID(), id, 'We have received your repair request. Our team will contact you to confirm the next steps.', now]
    )
  })

  const settings = getSettings()
  await sendMail({
    to: email,
    subject: `Repair request received — ${reference}`,
    html: `<p>Hello ${escapeHtml(full_name)},</p><p>Thank you for booking a repair with ${escapeHtml(settings.site.businessName)}. Your reference number is <strong>${reference}</strong>.</p><p>Keep this reference safe — you can use it together with your phone number or email to track progress on our repair tracking page.</p><p>We will contact you shortly to confirm your booking.</p>`,
    text: `Your repair reference is ${reference}. Track progress with this reference and your phone or email.`
  }).catch(() => false)

  return { ok: true, reference, message: 'Your repair request has been submitted.' }
})
