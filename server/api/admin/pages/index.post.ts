import { randomUUID } from 'node:crypto'

/** Create an information page. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'content:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const title = asString(body.title, 140)
  const content = asMultiline(body.body, 50000)
  const meta_description = asString(body.meta_description, 300)

  const errors: Record<string, string> = {}
  if (title.length < 2) errors.title = 'Page title is required.'
  if (content.length < 10) errors.body = 'Page content is required.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  const slug = uniqueSlug('content_pages', asString(body.slug, 120) || title)
  const now = nowIso()
  run(
    `INSERT INTO content_pages (id, slug, title, body, meta_description, is_published, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, slug, title, content, meta_description, body.is_published === undefined ? 1 : boolInt(asBool(body.is_published)), now, now]
  )
  setResponseStatus(event, 201)
  return { ok: true, id, slug, message: `Page "${title}" created.` }
})
