export default defineEventHandler((event) => {
  requireAdmin(event, 'services:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; name: string }>('SELECT id, name FROM services WHERE id = ?', [id])
  if (!existing) notFound('Service not found.')
  run('DELETE FROM services WHERE id = ?', [id])
  return { ok: true, message: `Service "${existing.name}" deleted.` }
})
