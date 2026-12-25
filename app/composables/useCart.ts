import type { Product } from '~~/shared/types'

export interface CartLine {
  product_id: string
  name: string
  slug: string
  sku: string
  brand_name: string
  price: number
  previous_price: number | null
  image: string
  quantity: number
  stock_quantity: number
  allow_backorders: boolean
}

export const CART_STORAGE_KEY = 'yl_cart_v1'
export const MAX_LINE_QUANTITY = 20

export function maxQuantityFor(line: Pick<CartLine, 'stock_quantity' | 'allow_backorders'>): number {
  if (line.allow_backorders) return MAX_LINE_QUANTITY
  return Math.max(0, Math.min(MAX_LINE_QUANTITY, Math.floor(Number(line.stock_quantity) || 0)))
}

export function cartLineFromProduct(p: Product): Omit<CartLine, 'quantity'> {
  return {
    product_id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    brand_name: p.brand_name ?? '',
    price: p.price,
    previous_price: p.previous_price ?? null,
    image: p.primary_image || p.images?.[0]?.url || '',
    stock_quantity: p.stock_quantity,
    allow_backorders: !!p.allow_backorders
  }
}

export function isValidCartLine(v: unknown): v is CartLine {
  const l = v as Partial<CartLine> | null
  return !!l && typeof l.product_id === 'string' && typeof l.name === 'string' && typeof l.slug === 'string' && Number.isFinite(Number(l.price)) && Number(l.quantity) > 0
}

/** Shopping cart stored client-side (localStorage) and validated against live prices again on the server at checkout. */
export function useCart() {
  const items = useState<CartLine[]>('cart-items', () => [])

  const count = computed(() => items.value.reduce((sum, l) => sum + l.quantity, 0))
  const subtotal = computed(() => items.value.reduce((sum, l) => sum + l.price * l.quantity, 0))
  const savings = computed(() =>
    items.value.reduce((sum, l) => sum + (l.previous_price && l.previous_price > l.price ? (l.previous_price - l.price) * l.quantity : 0), 0)
  )
  const lineCount = computed(() => items.value.length)
  const isEmpty = computed(() => items.value.length === 0)

  function find(productId: string) {
    return items.value.find((l) => l.product_id === productId)
  }

  function has(productId: string) {
    return !!find(productId)
  }

  function add(product: Product, quantity = 1): { ok: boolean; message: string } {
    const base = cartLineFromProduct(product)
    const max = maxQuantityFor(base)
    if (max <= 0) return { ok: false, message: 'This product is currently out of stock.' }
    const existing = find(base.product_id)
    const wanted = (existing?.quantity ?? 0) + Math.max(1, Math.floor(quantity))
    const nextQty = Math.min(max, wanted)
    if (existing) {
      Object.assign(existing, base, { quantity: nextQty })
    } else {
      items.value.push({ ...base, quantity: Math.min(max, Math.max(1, Math.floor(quantity))) })
    }
    const capped = wanted > max
    return {
      ok: true,
      message: capped
        ? `Only ${max} unit${max === 1 ? '' : 's'} available — cart updated to the maximum.`
        : `${product.name} added to your cart.`
    }
  }

  function setQuantity(productId: string, quantity: number) {
    const line = find(productId)
    if (!line) return
    const max = maxQuantityFor(line)
    const next = Math.min(max, Math.max(1, Math.floor(quantity) || 1))
    line.quantity = next
  }

  function remove(productId: string) {
    items.value = items.value.filter((l) => l.product_id !== productId)
  }

  function clear() {
    items.value = []
  }

  /** Refresh prices and stock levels from the live catalogue (best effort). */
  async function refreshStock() {
    if (!import.meta.client || !items.value.length) return
    const lines = [...items.value]
    await Promise.allSettled(
      lines.map(async (line) => {
        try {
          const res = await $fetch<{ product: Product }>(`/api/products/${encodeURIComponent(line.slug)}`)
          const fresh = res.product
          if (!fresh) return
          line.name = fresh.name
          line.price = fresh.price
          line.previous_price = fresh.previous_price ?? null
          line.stock_quantity = fresh.stock_quantity
          line.allow_backorders = !!fresh.allow_backorders
          line.image = fresh.primary_image || fresh.images?.[0]?.url || line.image
        } catch {
          /* item may be unavailable or offline — validated again at checkout */
        }
      })
    )
  }

  return { items, count, lineCount, isEmpty, subtotal, savings, find, has, add, setQuantity, remove, clear, refreshStock }
}
