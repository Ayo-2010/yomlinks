/** Search suggestions for the header search box. */
export default defineEventHandler((event) => {
  const q = asString(getQuery(event).q, 80).replace(/[%_\\]/g, '')
  if (q.length < 2) return { products: [], categories: [] }
  const like = `%${q}%`

  const rows = all<ProductRow>(
    `${PRODUCT_SELECT}
     WHERE p.is_published = 1 AND (p.name LIKE ? OR p.sku LIKE ? OR p.model_number LIKE ? OR IFNULL(b.name, '') LIKE ? OR p.tags LIKE ?
       OR EXISTS (SELECT 1 FROM product_specifications s WHERE s.product_id = p.id AND s.value LIKE ?))
     ORDER BY p.is_featured DESC, p.sales_count DESC LIMIT 6`,
    [like, like, like, like, like, like]
  )
  const products = hydrateProducts(rows).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    previous_price: p.previous_price,
    brand_name: p.brand_name,
    primary_image: p.primary_image,
    stock_status: p.stock_status
  }))

  const categories = all<{ name: string; slug: string }>(
    `SELECT name, slug FROM categories WHERE is_active = 1 AND (name LIKE ? OR description LIKE ?) ORDER BY display_order ASC LIMIT 4`,
    [like, like]
  )

  return { products, categories }
})
