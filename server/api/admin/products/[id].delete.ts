/** Delete a product permanently (images, specs, highlights cascade). */
export default defineEventHandler((event) => {
  requireAdmin(event, 'products:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const row = get<{ id: string; name: string }>('SELECT id, name FROM products WHERE id = ?', [id])
  if (!row) notFound('Product not found.')
  run('DELETE FROM products WHERE id = ?', [id])
  return { ok: true, message: `"${row.name}" was deleted.` }
})
