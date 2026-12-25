import type { Product } from '~~/shared/types'

export interface CompareItem {
  id: string
  slug: string
  name: string
  image: string
  price: number
  brand_name: string
  condition: string
}

export const COMPARE_STORAGE_KEY = 'yl_compare_v1'
export const COMPARE_LIMIT = 4

export function compareItemFromProduct(p: Product): CompareItem {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    image: p.primary_image || p.images?.[0]?.url || '',
    price: p.price,
    brand_name: p.brand_name ?? '',
    condition: p.condition ?? ''
  }
}

/** Side-by-side product comparison list (up to 4 products), persisted in localStorage. */
export function useCompare() {
  const items = useState<CompareItem[]>('compare-items', () => [])

  const count = computed(() => items.value.length)
  const isFull = computed(() => items.value.length >= COMPARE_LIMIT)
  const has = (id: string) => items.value.some((i) => i.id === id)

  function toggle(product: Product): 'added' | 'removed' | 'full' {
    const idx = items.value.findIndex((i) => i.id === product.id)
    if (idx >= 0) {
      items.value.splice(idx, 1)
      return 'removed'
    }
    if (items.value.length >= COMPARE_LIMIT) return 'full'
    items.value.push(compareItemFromProduct(product))
    return 'added'
  }

  function remove(id: string) {
    items.value = items.value.filter((i) => i.id !== id)
  }

  function clear() {
    items.value = []
  }

  return { items, count, isFull, has, toggle, remove, clear, limit: COMPARE_LIMIT }
}
