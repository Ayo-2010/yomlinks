export default defineEventHandler((event) => {
  requireAdmin(event, 'categories:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const existing = get<{ id: string; name: string }>('SELECT id, name FROM categories WHERE id = ?', [id])
  if (!existing) notFound('Category not found.')

  const childCount = get<{ c: number }>('SELECT COUNT(*) AS c FROM categories WHERE parent_id = ?', [id])?.c ?? 0
  if (childCount > 0) {
    fail(409, `"${existing.name}" has ${childCount} subcategor${childCount === 1 ? 'y' : 'ies'}. Move or delete them first.`)
  }
  const productCount = get<{ c: number }>('SELECT COUNT(*) AS c FROM products WHERE category_id = ?', [id])?.c ?? 0
  if (productCount > 0) {
    fail(
      409,
      `"${existing.name}" still contains ${productCount} product${productCount === 1 ? '' : 's'}. Reassign or delete those products before deleting the category.`
    )
  }
  run('DELETE FROM categories WHERE id = ?', [id])
  return { ok: true, message: `Category "${existing.name}" deleted.` }
})
