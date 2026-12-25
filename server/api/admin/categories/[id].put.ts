export default defineEventHandler(async (event) => {
  requireAdmin(event, 'categories:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; name: string }>('SELECT id, name FROM categories WHERE id = ?', [id])
  if (!existing) notFound('Category not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = asString(body.name, 100)
  const parent_id = asString(body.parent_id, 60) || null
  const description = asMultiline(body.description, 600)
  const image_url = asString(body.image_url, 500)
  const display_order = asInt(body.display_order, 0)
  const is_active = body.is_active === undefined ? true : asBool(body.is_active)

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Category name is required.'
  if (parent_id) {
    if (parent_id === id) errors.parent_id = 'A category cannot be its own parent.'
    else {
      // Prevent cycles: the new parent must not be a descendant of this category
      const ownSlug = get<{ slug: string }>('SELECT slug FROM categories WHERE id = ?', [id])?.slug ?? ''
      const descendants = new Set(getCategoryDescendantIds(ownSlug))
      if (descendants.has(parent_id)) errors.parent_id = 'A category cannot be moved under one of its own subcategories.'
      else if (!get('SELECT id FROM categories WHERE id = ?', [parent_id])) errors.parent_id = 'Parent category not found.'
    }
  }
  if (image_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(image_url)) errors.image_url = 'Invalid image URL.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const slug = uniqueSlug('categories', asString(body.slug, 100) || name, id)
  run(
    `UPDATE categories SET parent_id = ?, name = ?, slug = ?, description = ?, image_url = ?, display_order = ?, is_active = ?, updated_at = ?
     WHERE id = ?`,
    [parent_id, name, slug, description, image_url, display_order, boolInt(is_active), nowIso(), id]
  )
  return { ok: true, id, message: `Category "${name}" updated.` }
})
