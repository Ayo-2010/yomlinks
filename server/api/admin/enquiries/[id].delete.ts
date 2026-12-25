export default defineEventHandler((event) => {
  requireAdmin(event, 'enquiries:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; reference: string }>('SELECT id, reference FROM enquiries WHERE id = ?', [id])
  if (!existing) notFound('Enquiry not found.')
  run('DELETE FROM enquiries WHERE id = ?', [id])
  return { ok: true, message: `Enquiry ${existing.reference} deleted.` }
})
