import type { Product } from '~~/shared/types'
import { cartLineFromProduct } from './useCart'

export interface WishlistItem {
  id: string
  slug: string
  name: string
  price: number
  previous_price: number | null
  image: string
  brand_name: string
  stock_status: string
  sku: string
  stock_quantity: number
  allow_backorders: boolean
}

export const WISHLIST_STORAGE_KEY = 'yl_wishlist_v1'

export function wishlistItemFromProduct(p: Product): WishlistItem {
  const line = cartLineFromProduct(p)
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    previous_price: p.previous_price ?? null,
    image: line.image,
    brand_name: p.brand_name ?? '',
    stock_status: p.stock_status ?? 'in_stock',
    sku: p.sku,
    stock_quantity: p.stock_quantity,
    allow_backorders: !!p.allow_backorders
  }
}

/** Saved products for later — stored in localStorage on the customer's device. */
export function useWishlist() {
  const items = useState<WishlistItem[]>('wishlist-items', () => [])

  const count = computed(() => items.value.length)
  const has = (id: string) => items.value.some((i) => i.id === id)

  function add(product: Product) {
    const item = wishlistItemFromProduct(product)
    const idx = items.value.findIndex((i) => i.id === item.id)
    if (idx >= 0) items.value[idx] = item
    else items.value.push(item)
  }

  function remove(id: string) {
    items.value = items.value.filter((i) => i.id !== id)
  }

  function toggle(product: Product): boolean {
    if (has(product.id)) {
      remove(product.id)
      return false
    }
    add(product)
    return true
  }

  function clear() {
    items.value = []
  }

  /** Move a wishlist entry back into the cart (used on the wishlist page). */
  function toProduct(item: WishlistItem): Product {
    return {
      id: item.id,
      name: item.name,
      slug: item.slug,
      sku: item.sku,
      brand_id: null,
      category_id: null,
      product_type: 'other',
      short_description: '',
      description: '',
      price: item.price,
      previous_price: item.previous_price,
      stock_quantity: item.stock_quantity,
      min_stock_level: 0,
      allow_backorders: item.allow_backorders,
      warranty: '',
      condition: '',
      weight: '',
      colour: '',
      model_number: '',
      manufacturer: '',
      tags: [],
      is_published: true,
      is_featured: false,
      is_best_seller: false,
      is_new_arrival: false,
      show_discount_badge: true,
      views: 0,
      sales_count: 0,
      created_at: '',
      updated_at: '',
      images: [{ url: item.image, alt: item.name, display_order: 0 }],
      primary_image: item.image,
      brand_name: item.brand_name,
      stock_status: item.stock_status === 'low_stock' ? 'low_stock' : item.stock_status === 'out_of_stock' ? 'out_of_stock' : 'in_stock',
      in_stock: item.stock_status !== 'out_of_stock',
      discount_percent: item.previous_price && item.previous_price > item.price ? Math.round(((item.previous_price - item.price) / item.previous_price) * 100) : null
    }
  }

  return { items, count, has, add, remove, toggle, clear, toProduct }
}
