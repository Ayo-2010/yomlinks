export default defineEventHandler((event) => {
  requireAdmin(event, 'promotions:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; title: string }>('SELECT id, title FROM promotions WHERE id = ?', [id])
  if (!existing) notFound('Promotion not found.')
  run('DELETE FROM promotions WHERE id = ?', [id])
  return { ok: true, message: `Promotion "${existing.title}" deleted.` }
})
