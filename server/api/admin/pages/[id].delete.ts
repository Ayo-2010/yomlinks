export default defineEventHandler((event) => {
  requireAdmin(event, 'content:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  if (!get('SELECT id FROM content_pages WHERE id = ?', [id])) notFound('Page not found.')
  run('DELETE FROM content_pages WHERE id = ?', [id])
  return { ok: true, message: 'Page deleted.' }
})
