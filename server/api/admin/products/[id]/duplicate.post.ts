/** Duplicate a product as a new, unpublished draft with zero stock. */
export default defineEventHandler((event) => {
  const user = requireAdmin(event, 'products:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const source = getProductRowById(id)
  if (!source) notFound('Product not found.')
  const full = hydrateProducts([source], { specs: true, admin: true })[0]!

  const payload = {
    name: `${full.name} (Copy)`,
    slug: `${full.slug}-copy`,
    sku: uniqueSku(`${full.sku}-COPY`),
    brand_id: full.brand_id,
    category_id: full.category_id,
    product_type: full.product_type,
    short_description: full.short_description,
    description: full.description,
    price: full.price,
    previous_price: full.previous_price,
    cost_price: source.cost_price ?? null,
    stock_quantity: 0,
    min_stock_level: full.min_stock_level,
    allow_backorders: full.allow_backorders,
    warranty: full.warranty,
    condition: full.condition,
    weight: full.weight,
    colour: full.colour,
    model_number: full.model_number,
    manufacturer: full.manufacturer,
    tags: full.tags,
    related_product_ids: full.related_product_ids ?? [],
    is_published: false,
    is_featured: false,
    is_best_seller: false,
    is_new_arrival: false,
    show_discount_badge: full.show_discount_badge,
    images: full.images.map((img) => ({ url: img.url, alt: img.alt })),
    specifications: (full.specifications ?? []).map((s) => ({ label: s.label, value: s.value })),
    highlights: full.highlights ?? []
  }
  const newId = saveProduct(payload, null, user.id)
  return { ok: true, id: newId, message: 'Product duplicated as a draft. Review it before publishing.' }
})
