import { randomUUID } from 'node:crypto'
import type { ProductImage, ProductInput, ProductSpec } from '~~/shared/types'
import { PRODUCT_TYPES } from '~~/shared/types'

/** Validate + normalise the admin product payload. Throws a 422 with per-field errors. */
export function parseProductPayload(body: Record<string, unknown>): ProductInput {
  const errors: Record<string, string> = {}

  const name = asString(body.name, 180)
  if (name.length < 2) errors.name = 'Product name is required (at least 2 characters).'

  const skuRaw = asString(body.sku, 40).toUpperCase().replace(/\s+/g, '-')
  if (!skuRaw) errors.sku = 'SKU is required.'
  else if (!/^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(skuRaw)) errors.sku = 'SKU may contain letters, numbers, dots, dashes and underscores.'

  const slugInput = asString(body.slug, 120)

  const brand_id = asString(body.brand_id, 60) || null
  if (brand_id && !get('SELECT id FROM brands WHERE id = ?', [brand_id])) errors.brand_id = 'Selected brand no longer exists.'

  const category_id = asString(body.category_id, 60) || null
  if (!category_id) errors.category_id = 'Select a category.'
  else if (!get('SELECT id FROM categories WHERE id = ?', [category_id])) errors.category_id = 'Selected category no longer exists.'

  const product_type = asString(body.product_type, 40) || 'laptop'
  if (!PRODUCT_TYPES.includes(product_type as (typeof PRODUCT_TYPES)[number])) errors.product_type = 'Select a valid product type.'

  const short_description = asString(body.short_description, 400)
  if (short_description.length < 10) errors.short_description = 'Short description should be at least 10 characters.'
  const description = asMultiline(body.description, 20000)
  if (description.length < 20) errors.description = 'Full description should be at least 20 characters.'

  const price = asNumberOrNull(body.price)
  if (price === null || price <= 0) errors.price = 'Enter a selling price greater than zero.'
  else if (!Number.isInteger(price)) errors.price = 'Price must be a whole number of naira.'

  const previous_price = asNumberOrNull(body.previous_price)
  if (previous_price !== null) {
    if (previous_price <= 0) errors.previous_price = 'Previous price must be greater than zero.'
    else if (price !== null && previous_price <= price) errors.previous_price = 'Previous price must be higher than the selling price.'
  }

  const cost_price = asNumberOrNull(body.cost_price)
  if (cost_price !== null && cost_price < 0) errors.cost_price = 'Cost price cannot be negative.'

  const stock_quantity = asInt(body.stock_quantity, 0)
  if (stock_quantity < 0) errors.stock_quantity = 'Stock quantity cannot be negative.'
  if (stock_quantity > 1000000) errors.stock_quantity = 'Stock quantity is unrealistically large.'

  const min_stock_level = Math.max(0, asInt(body.min_stock_level, 3))

  /* ---- Images ---- */
  const rawImages = Array.isArray(body.images) ? (body.images as Array<Record<string, unknown>>).slice(0, 10) : []
  const images: ProductImage[] = []
  for (const raw of rawImages) {
    const url = asString(raw?.url, 500)
    if (!url) continue
    if (!/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(url)) {
      errors.images = 'One of the image URLs is invalid.'
      continue
    }
    images.push({ url, alt: asString(raw?.alt, 200), display_order: images.length })
  }
  if (!images.length) errors.images = 'Add at least one product image (main image).'
  else images.forEach((img, i) => { img.display_order = i })

  /* ---- Specifications ---- */
  const rawSpecs = Array.isArray(body.specifications) ? (body.specifications as Array<Record<string, unknown>>).slice(0, 40) : []
  const specifications: ProductSpec[] = []
  for (const raw of rawSpecs) {
    const label = asString(raw?.label, 80)
    const value = asString(raw?.value, 400)
    if (!label && !value) continue
    if (!label || !value) {
      errors.specifications = 'Each specification needs both a label and a value.'
      continue
    }
    specifications.push({ label, value, display_order: specifications.length })
  }

  /* ---- Highlights ---- */
  const highlights = (Array.isArray(body.highlights) ? (body.highlights as unknown[]) : [])
    .map((h) => asString(h, 200))
    .filter(Boolean)
    .slice(0, 15)
  if (highlights.length > 12) errors.highlights = 'Add up to 12 highlights.'

  /* ---- Tags ---- */
  const tags = (Array.isArray(body.tags) ? body.tags : typeof body.tags === 'string' ? body.tags.split(',') : [])
    .map((t) => asString(t, 40).toLowerCase())
    .filter(Boolean)
    .filter((t, i, arr) => arr.indexOf(t) === i)
    .slice(0, 20)

  /* ---- Related products ---- */
  const related = (Array.isArray(body.related_product_ids) ? body.related_product_ids : [])
    .map((id) => asString(id, 60))
    .filter((id) => id && get('SELECT id FROM products WHERE id = ?', [id]))
    .filter((id, i, arr) => arr.indexOf(id) === i)
    .slice(0, 8)

  if (Object.keys(errors).length) badRequest('Please fix the highlighted fields before saving.', errors)

  return {
    name,
    slug: slugInput || name,
    sku: skuRaw,
    brand_id,
    category_id,
    product_type,
    short_description,
    description,
    price: price as number,
    previous_price,
    cost_price,
    stock_quantity,
    min_stock_level,
    allow_backorders: asBool(body.allow_backorders),
    warranty: asString(body.warranty, 120),
    condition: asString(body.condition, 40) || 'New',
    weight: asString(body.weight, 40),
    colour: asString(body.colour, 60),
    model_number: asString(body.model_number, 100),
    manufacturer: asString(body.manufacturer, 100),
    tags,
    related_product_ids: related,
    is_published: asBool(body.is_published),
    is_featured: asBool(body.is_featured),
    is_best_seller: asBool(body.is_best_seller),
    is_new_arrival: asBool(body.is_new_arrival),
    show_discount_badge: body.show_discount_badge === undefined ? true : asBool(body.show_discount_badge),
    images,
    specifications,
    highlights
  }
}

function writeRelations(productId: string, input: ProductInput): void {
  run('DELETE FROM product_images WHERE product_id = ?', [productId])
  run('DELETE FROM product_specifications WHERE product_id = ?', [productId])
  run('DELETE FROM product_highlights WHERE product_id = ?', [productId])
  input.images.forEach((img, i) => {
    run('INSERT INTO product_images (id, product_id, url, alt, display_order) VALUES (?, ?, ?, ?, ?)', [
      randomUUID(),
      productId,
      img.url,
      img.alt,
      i
    ])
  })
  input.specifications.forEach((spec, i) => {
    run('INSERT INTO product_specifications (id, product_id, label, value, display_order) VALUES (?, ?, ?, ?, ?)', [
      randomUUID(),
      productId,
      spec.label,
      spec.value,
      i
    ])
  })
  input.highlights.forEach((text, i) => {
    run('INSERT INTO product_highlights (id, product_id, text, display_order) VALUES (?, ?, ?, ?)', [randomUUID(), productId, text, i])
  })
}

/** Create or update a product. Returns the saved product id. */
export function saveProduct(rawBody: Record<string, unknown>, existingId: string | null, userId: string | null): string {
  const input = parseProductPayload(rawBody)
  const existing = existingId ? get<{ id: string }>('SELECT id FROM products WHERE id = ?', [existingId]) : undefined
  if (existingId && !existing) notFound('Product not found.')

  // SKU must be unique
  const dupSku = existingId
    ? get<{ id: string; name: string }>('SELECT id, name FROM products WHERE sku = ? COLLATE NOCASE AND id != ?', [input.sku, existingId])
    : get<{ id: string; name: string }>('SELECT id, name FROM products WHERE sku = ? COLLATE NOCASE', [input.sku])
  if (dupSku) badRequest('Please fix the highlighted fields before saving.', { sku: `SKU is already used by "${dupSku.name}".` })

  const slug = uniqueSlug('products', input.slug, existingId ?? undefined)
  const id = existingId ?? randomUUID()
  const now = nowIso()

  transaction(() => {
    if (existingId) {
      run(
        `UPDATE products SET name = ?, slug = ?, sku = ?, brand_id = ?, category_id = ?, product_type = ?, short_description = ?,
           description = ?, price = ?, previous_price = ?, cost_price = ?, min_stock_level = ?, allow_backorders = ?, warranty = ?,
           condition = ?, weight = ?, colour = ?, model_number = ?, manufacturer = ?, tags = ?, related_product_ids = ?,
           is_published = ?, is_featured = ?, is_best_seller = ?, is_new_arrival = ?, show_discount_badge = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.name,
          slug,
          input.sku,
          input.brand_id,
          input.category_id,
          input.product_type,
          input.short_description,
          input.description,
          input.price,
          input.previous_price,
          input.cost_price,
          input.min_stock_level,
          boolInt(input.allow_backorders),
          input.warranty,
          input.condition,
          input.weight,
          input.colour,
          input.model_number,
          input.manufacturer,
          JSON.stringify(input.tags),
          JSON.stringify(input.related_product_ids),
          boolInt(input.is_published),
          boolInt(input.is_featured),
          boolInt(input.is_best_seller),
          boolInt(input.is_new_arrival),
          boolInt(input.show_discount_badge),
          now,
          existingId
        ]
      )
      const current = get<{ stock_quantity: number }>('SELECT stock_quantity FROM products WHERE id = ?', [existingId])
      const delta = input.stock_quantity - (current?.stock_quantity ?? 0)
      if (delta !== 0) {
        adjustStock({
          productId: existingId,
          change: delta,
          reason: 'manual_adjustment',
          note: 'Stock updated while editing product',
          userId
        })
      }
    } else {
      run(
        `INSERT INTO products (id, name, slug, sku, brand_id, category_id, product_type, short_description, description, price,
           previous_price, cost_price, stock_quantity, min_stock_level, allow_backorders, warranty, condition, weight, colour,
           model_number, manufacturer, tags, related_product_ids, is_published, is_featured, is_best_seller, is_new_arrival,
           show_discount_badge, views, sales_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
        [
          id,
          input.name,
          slug,
          input.sku,
          input.brand_id,
          input.category_id,
          input.product_type,
          input.short_description,
          input.description,
          input.price,
          input.previous_price,
          input.cost_price,
          input.min_stock_level,
          boolInt(input.allow_backorders),
          input.warranty,
          input.condition,
          input.weight,
          input.colour,
          input.model_number,
          input.manufacturer,
          JSON.stringify(input.tags),
          JSON.stringify(input.related_product_ids),
          boolInt(input.is_published),
          boolInt(input.is_featured),
          boolInt(input.is_best_seller),
          boolInt(input.is_new_arrival),
          boolInt(input.show_discount_badge),
          now,
          now
        ]
      )
      if (input.stock_quantity > 0) {
        adjustStock({ productId: id, change: input.stock_quantity, reason: 'initial_stock', note: 'Opening stock', userId })
      }
    }
    writeRelations(id, input)
  })

  return id
}
