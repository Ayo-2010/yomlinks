import { randomUUID } from 'node:crypto'

/** Create a category (optionally nested under an existing parent). */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'categories:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = asString(body.name, 100)
  const parent_id = asString(body.parent_id, 60) || null
  const description = asMultiline(body.description, 600)
  const image_url = asString(body.image_url, 500)

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Category name is required.'
  if (parent_id && !get('SELECT id FROM categories WHERE id = ?', [parent_id])) errors.parent_id = 'Parent category not found.'
  if (image_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(image_url)) errors.image_url = 'Invalid image URL.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  const slug = uniqueSlug('categories', asString(body.slug, 100) || name)
  const now = nowIso()
  run(
    `INSERT INTO categories (id, parent_id, name, slug, description, image_url, display_order, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, parent_id, name, slug, description, image_url, asInt(body.display_order, 0), boolInt(body.is_active === undefined ? true : asBool(body.is_active)), now, now]
  )
  setResponseStatus(event, 201)
  return { ok: true, id, message: `Category "${name}" created.` }
})
