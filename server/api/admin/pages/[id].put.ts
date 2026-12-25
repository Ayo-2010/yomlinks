export default defineEventHandler(async (event) => {
  requireAdmin(event, 'content:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  if (!get('SELECT id FROM content_pages WHERE id = ?', [id])) notFound('Page not found.')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const title = asString(body.title, 140)
  const content = asMultiline(body.body, 50000)
  const errors: Record<string, string> = {}
  if (title.length < 2) errors.title = 'Page title is required.'
  if (content.length < 10) errors.body = 'Page content is required.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)
  const slug = uniqueSlug('content_pages', asString(body.slug, 120) || title, id)
  run(
    `UPDATE content_pages SET slug = ?, title = ?, body = ?, meta_description = ?, is_published = ?, updated_at = ? WHERE id = ?`,
    [slug, title, content, asString(body.meta_description, 300), body.is_published === undefined ? 1 : boolInt(asBool(body.is_published)), nowIso(), id]
  )
  return { ok: true, id, slug, message: `Page "${title}" updated.` }
})
