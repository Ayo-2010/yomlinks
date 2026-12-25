export default defineEventHandler((event) => {
  requireAdmin(event, 'content:manage')
  const pages = all('SELECT * FROM content_pages ORDER BY title ASC').map((p) => ({ ...p, is_published: !!p.is_published }))
  return { pages }
})
