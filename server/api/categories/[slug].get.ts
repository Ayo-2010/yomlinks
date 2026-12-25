import type { Category } from '~~/shared/types'

/** Single category with its ancestors and direct children. */
export default defineEventHandler((event) => {
  const slug = asString(getRouterParam(event, 'slug'), 120)
  const tree = getCategoryTree({ publishedOnly: true })

  const path: Category[] = []
  let found: Category | null = null
  const walk = (nodes: Category[], trail: Category[]): boolean => {
    for (const node of nodes) {
      const nextTrail = [...trail, node]
      if (node.slug === slug) {
        found = node
        path.push(...nextTrail)
        return true
      }
      if (node.children?.length && walk(node.children, nextTrail)) return true
    }
    return false
  }
  walk(tree, [])
  if (!found) notFound('This category could not be found.')

  const category = found as Category
  const breadcrumb = path.map((c) => ({ name: c.name, slug: c.slug }))
  return { category, root: path[0] ?? category, breadcrumb }
})
