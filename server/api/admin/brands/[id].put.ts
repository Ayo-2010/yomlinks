export default defineEventHandler(async (event) => {
  requireAdmin(event, 'brands:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; name: string }>('SELECT id, name FROM brands WHERE id = ?', [id])
  if (!existing) notFound('Brand not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = asString(body.name, 80)
  const logo_url = asString(body.logo_url, 500)
  const description = asMultiline(body.description, 600)
  const display_order = asInt(body.display_order, 0)
  const is_active = body.is_active === undefined ? true : asBool(body.is_active)

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Brand name is required.'
  if (logo_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(logo_url)) errors.logo_url = 'Invalid logo URL.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const slug = uniqueSlug('brands', asString(body.slug, 80) || name, id)
  run(
    `UPDATE brands SET name = ?, slug = ?, logo_url = ?, description = ?, display_order = ?, is_active = ?, updated_at = ? WHERE id = ?`,
    [name, slug, logo_url, description, display_order, boolInt(is_active), nowIso(), id]
  )
  return { ok: true, id, message: `Brand "${name}" updated.` }
})
