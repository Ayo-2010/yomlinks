import { randomUUID } from 'node:crypto'
import type { Product, ProductImage, ProductSpec } from '~~/shared/types'

export interface ProductRow {
  id: string
  name: string
  slug: string
  sku: string
  brand_id: string | null
  brand_name?: string | null
  brand_slug?: string | null
  category_id: string | null
  category_name?: string | null
  category_slug?: string | null
  product_type: string
  short_description: string
  description: string
  price: number
  previous_price: number | null
  cost_price?: number | null
  stock_quantity: number
  min_stock_level: number
  allow_backorders: number
  warranty: string
  condition: string
  weight: string
  colour: string
  model_number: string
  manufacturer: string
  tags: string
  related_product_ids: string
  is_published: number
  is_featured: number
  is_best_seller: number
  is_new_arrival: number
  show_discount_badge: number
  views: number
  sales_count: number
  created_at: string
  updated_at: string
}

export const PRODUCT_SELECT = `
  SELECT p.*, b.name AS brand_name, b.slug AS brand_slug, c.name AS category_name, c.slug AS category_slug
  FROM products p
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN categories c ON c.id = p.category_id
`

export function mapProductRow(r: ProductRow, images: ProductImage[] = []): Product {
  const discount =
    r.previous_price && r.previous_price > r.price ? Math.round(((r.previous_price - r.price) / r.previous_price) * 100) : null
  const product: Product = {
    id: r.id,
    name: r.name,
    slug: r.slug,
    sku: r.sku,
    brand_id: r.brand_id,
    brand_name: r.brand_name ?? null,
    brand_slug: r.brand_slug ?? null,
    category_id: r.category_id,
    category_name: r.category_name ?? null,
    category_slug: r.category_slug ?? null,
    product_type: r.product_type,
    short_description: r.short_description,
    description: r.description,
    price: r.price,
    previous_price: r.previous_price,
    stock_quantity: r.stock_quantity,
    min_stock_level: r.min_stock_level,
    allow_backorders: !!r.allow_backorders,
    warranty: r.warranty,
    condition: r.condition,
    weight: r.weight,
    colour: r.colour,
    model_number: r.model_number,
    manufacturer: r.manufacturer,
    tags: parseJson<string[]>(r.tags, []),
    related_product_ids: parseJson<string[]>(r.related_product_ids, []),
    is_published: !!r.is_published,
    is_featured: !!r.is_featured,
    is_best_seller: !!r.is_best_seller,
    is_new_arrival: !!r.is_new_arrival,
    show_discount_badge: !!r.show_discount_badge,
    views: r.views,
    sales_count: r.sales_count,
    created_at: r.created_at,
    updated_at: r.updated_at,
    images,
    primary_image: images[0]?.url ?? '',
    in_stock: r.stock_quantity > 0 || !!r.allow_backorders,
    stock_status: r.stock_quantity <= 0 ? 'out_of_stock' : r.stock_quantity <= r.min_stock_level ? 'low_stock' : 'in_stock',
    discount_percent: discount
  }
  return product
}

/** Attach images (and optionally specs/highlights) to a batch of product rows efficiently. */
export function hydrateProducts(rows: ProductRow[], opts: { specs?: boolean; admin?: boolean } = {}): Product[] {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const placeholders = ids.map(() => '?').join(',')
  const imageRows = all<{ id: string; product_id: string; url: string; alt: string; display_order: number }>(
    `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY display_order ASC`,
    ids
  )
  const imagesByProduct = new Map<string, ProductImage[]>()
  for (const img of imageRows) {
    const list = imagesByProduct.get(img.product_id) ?? []
    list.push({ id: img.id, url: img.url, alt: img.alt, display_order: img.display_order })
    imagesByProduct.set(img.product_id, list)
  }
  let specsByProduct: Map<string, ProductSpec[]> | null = null
  let highlightsByProduct: Map<string, string[]> | null = null
  if (opts.specs) {
    specsByProduct = new Map()
    const specRows = all<{ product_id: string; label: string; value: string; display_order: number }>(
      `SELECT product_id, label, value, display_order FROM product_specifications WHERE product_id IN (${placeholders}) ORDER BY display_order ASC`,
      ids
    )
    for (const s of specRows) {
      const list = specsByProduct.get(s.product_id) ?? []
      list.push({ label: s.label, value: s.value, display_order: s.display_order })
      specsByProduct.set(s.product_id, list)
    }
    highlightsByProduct = new Map()
    const hlRows = all<{ product_id: string; text: string }>(
      `SELECT product_id, text FROM product_highlights WHERE product_id IN (${placeholders}) ORDER BY display_order ASC`,
      ids
    )
    for (const h of hlRows) {
      const list = highlightsByProduct.get(h.product_id) ?? []
      list.push(h.text)
      highlightsByProduct.set(h.product_id, list)
    }
  }
  return rows.map((r) => {
    const p = mapProductRow(r, imagesByProduct.get(r.id) ?? [])
    if (specsByProduct) p.specifications = specsByProduct.get(r.id) ?? []
    if (highlightsByProduct) p.highlights = highlightsByProduct.get(r.id) ?? []
    return p
  })
}

export function getProductRowById(id: string): ProductRow | undefined {
  return get<ProductRow>(`${PRODUCT_SELECT} WHERE p.id = ?`, [id])
}

export function getProductDetailBySlug(slug: string, opts: { admin?: boolean } = {}): Product | undefined {
  const row = get<ProductRow>(
    `${PRODUCT_SELECT} WHERE p.slug = ? ${opts.admin ? '' : 'AND p.is_published = 1'}`,
    [slug]
  )
  if (!row) return undefined
  return hydrateProducts([row], { specs: true, admin: opts.admin })[0]
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const manual = (product.related_product_ids ?? []).filter(Boolean)
  const out: Product[] = []
  if (manual.length) {
    const ph = manual.map(() => '?').join(',')
    const rows = all<ProductRow>(`${PRODUCT_SELECT} WHERE p.id IN (${ph}) AND p.is_published = 1`, manual)
    out.push(...hydrateProducts(rows))
  }
  if (out.length < limit && product.category_id) {
    const exclude = [product.id, ...out.map((p) => p.id)]
    const ph = exclude.map(() => '?').join(',')
    const rows = all<ProductRow>(
      `${PRODUCT_SELECT} WHERE p.is_published = 1 AND p.category_id = ? AND p.id NOT IN (${ph})
       ORDER BY (p.brand_id = ?) DESC, p.is_featured DESC, p.created_at DESC LIMIT ?`,
      [product.category_id, ...exclude, product.brand_id ?? '', limit - out.length]
    )
    out.push(...hydrateProducts(rows))
  }
  if (out.length < limit && product.brand_id) {
    const exclude = [product.id, ...out.map((p) => p.id)]
    const ph = exclude.map(() => '?').join(',')
    const rows = all<ProductRow>(
      `${PRODUCT_SELECT} WHERE p.is_published = 1 AND p.brand_id = ? AND p.id NOT IN (${ph})
       ORDER BY p.is_featured DESC, p.created_at DESC LIMIT ?`,
      [product.brand_id, ...exclude, limit - out.length]
    )
    out.push(...hydrateProducts(rows))
  }
  return out.slice(0, limit)
}

/** Adjust stock atomically and record an inventory movement. Must be called inside a transaction for multi-step flows. */
export function adjustStock(args: {
  productId: string
  change: number
  reason: string
  note?: string
  reference?: string
  userId?: string | null
  allowNegative?: boolean
}): number {
  const row = get<{ stock_quantity: number; name: string }>('SELECT stock_quantity, name FROM products WHERE id = ?', [args.productId])
  if (!row) notFound('Product not found.')
  const next = row.stock_quantity + args.change
  if (next < 0 && !args.allowNegative) badRequest(`Insufficient stock for ${row.name}. Only ${row.stock_quantity} left.`)
  const balance = Math.max(0, next)
  run('UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?', [balance, nowIso(), args.productId])
  run(
    `INSERT INTO inventory_movements (id, product_id, change, reason, note, reference, balance_after, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [randomUUID(), args.productId, args.change, args.reason, args.note ?? '', args.reference ?? '', balance, args.userId ?? null, nowIso()]
  )
  return balance
}
