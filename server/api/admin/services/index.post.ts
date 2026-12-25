import { randomUUID } from 'node:crypto'

function badImageUrl(url: string): boolean {
  if (!url) return false
  if (url.startsWith('https://') || url.startsWith('http://')) return false
  return !url.startsWith('/')
}

/** Create a service shown on the storefront services page. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'services:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = asString(body.name, 120)
  const summary = asString(body.summary, 400)
  const description = asMultiline(body.description, 10000)
  const image_url = asString(body.image_url, 500)

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Service name is required.'
  else if (get('SELECT id FROM services WHERE name = ? COLLATE NOCASE', [name])) errors.name = 'A service with this name already exists.'
  if (summary.length < 10) errors.summary = 'Write a short summary (at least 10 characters).'
  if (description.length < 20) errors.description = 'Write a description (at least 20 characters).'
  if (badImageUrl(image_url)) errors.image_url = 'Invalid image URL.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  const slug = uniqueSlug('services', asString(body.slug, 120) || name)
  const now = nowIso()
  run(
    'INSERT INTO services (id, name, slug, summary, description, image_url, icon, problems, benefits, turnaround, is_published, display_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      name,
      slug,
      summary,
      description,
      image_url,
      asString(body.icon, 60) || 'Wrench',
      JSON.stringify(asStringArray(body.problems, 20, 200)),
      JSON.stringify(asStringArray(body.benefits, 20, 200)),
      asString(body.turnaround, 120),
      boolInt(body.is_published === undefined ? true : asBool(body.is_published)),
      asInt(body.display_order, 0),
      now,
      now
    ]
  )
  setResponseStatus(event, 201)
  return { ok: true, id, message: 'Service "' + name + '" created.' }
})
