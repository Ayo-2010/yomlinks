/** Admin category list: nested tree + flat list (includes hidden categories and direct product counts). */
export default defineEventHandler((event) => {
  requireAdmin(event, 'categories:manage')
  const counts = all<{ category_id: string; c: number }>('SELECT category_id, COUNT(*) AS c FROM products GROUP BY category_id')
  const direct = new Map(counts.map((c) => [c.category_id, c.c]))
  const flat = all<{
    id: string
    parent_id: string | null
    name: string
    slug: string
    description: string
    image_url: string
    display_order: number
    is_active: number
    created_at: string
    updated_at: string
  }>('SELECT * FROM categories ORDER BY display_order ASC, name ASC').map((r) => ({
    ...mapCategory(r, direct.get(r.id) ?? 0),
    created_at: r.created_at,
    updated_at: r.updated_at
  }))
  return { categories: getCategoryTree({ includeInactive: true }), flat }
})
