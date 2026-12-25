/** Public product details by slug, including specs, highlights and related products. */
export default defineEventHandler((event) => {
  const slug = asString(getRouterParam(event, 'slug'), 120)
  const product = getProductDetailBySlug(slug)
  if (!product) notFound('This product could not be found or is no longer available.')

  // Increment view counter (best-effort, doesn't block the response)
  try {
    run('UPDATE products SET views = views + 1 WHERE id = ?', [product.id])
  } catch {
    /* non-critical */
  }

  const related = getRelatedProducts(product, 4)
  const categoryPath = product.category_id ? getCategoryPath(product.category_id) : []

  return { product, related, categoryPath }
})
