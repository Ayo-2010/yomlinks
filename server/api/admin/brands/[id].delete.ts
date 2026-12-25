export default defineEventHandler((event) => {
  requireAdmin(event, 'brands:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; name: string }>('SELECT id, name FROM brands WHERE id = ?', [id])
  if (!existing) notFound('Brand not found.')
  const productCount = get<{ c: number }>('SELECT COUNT(*) AS c FROM products WHERE brand_id = ?', [id])?.c ?? 0
  if (productCount > 0) {
    fail(
      409,
      `"${existing.name}" is assigned to ${productCount} product${productCount === 1 ? '' : 's'}. Reassign those products before deleting the brand.`
    )
  }
  run('DELETE FROM brands WHERE id = ?', [id])
  return { ok: true, message: `Brand "${existing.name}" deleted.` }
})
