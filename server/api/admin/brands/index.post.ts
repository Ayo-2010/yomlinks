import { randomUUID } from 'node:crypto'

/** Create a brand. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'brands:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = asString(body.name, 80)
  const logo_url = asString(body.logo_url, 500)
  const description = asMultiline(body.description, 600)

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Brand name is required.'
  else if (get('SELECT id FROM brands WHERE name = ? COLLATE NOCASE', [name])) errors.name = 'A brand with this name already exists.'
  if (logo_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(logo_url)) errors.logo_url = 'Invalid logo URL.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  const slug = uniqueSlug('brands', asString(body.slug, 80) || name)
  const now = nowIso()
  run(
    `INSERT INTO brands (id, name, slug, logo_url, description, display_order, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, name, slug, logo_url, description, asInt(body.display_order, 0), boolInt(body.is_active === undefined ? true : asBool(body.is_active)), now, now]
  )
  setResponseStatus(event, 201)
  return { ok: true, id, message: `Brand "${name}" created.` }
})
