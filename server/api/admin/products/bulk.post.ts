/** Bulk actions on products: publish, unpublish, feature, unfeature, delete. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'products:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const action = asString(body?.action, 30)
  const ids = (Array.isArray(body?.ids) ? body.ids : []).map((x: unknown) => asString(x, 60)).filter(Boolean).slice(0, 200)
  if (!ids.length) badRequest('Select at least one product.')
  if (!['publish', 'unpublish', 'feature', 'unfeature', 'delete'].includes(action)) badRequest('Unknown bulk action.')

  const placeholders = ids.map(() => '?').join(',')
  const now = nowIso()
  let affected = 0
  transaction(() => {
    if (action === 'delete') {
      affected = run(`DELETE FROM products WHERE id IN (${placeholders})`, ids).changes
    } else {
      const sqlMap: Record<string, string> = {
        publish: `UPDATE products SET is_published = 1, updated_at = ? WHERE id IN (${placeholders})`,
        unpublish: `UPDATE products SET is_published = 0, updated_at = ? WHERE id IN (${placeholders})`,
        feature: `UPDATE products SET is_featured = 1, updated_at = ? WHERE id IN (${placeholders})`,
        unfeature: `UPDATE products SET is_featured = 0, updated_at = ? WHERE id IN (${placeholders})`
      }
      affected = run(sqlMap[action]!, [now, ...ids]).changes
    }
  })

  const labels: Record<string, string> = {
    publish: 'published',
    unpublish: 'unpublished',
    feature: 'marked as featured',
    unfeature: 'removed from featured',
    delete: 'deleted'
  }
  return { ok: true, affected, message: `${affected} product${affected === 1 ? '' : 's'} ${labels[action]}.` }
})
