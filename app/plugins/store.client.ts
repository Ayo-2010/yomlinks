import { CART_STORAGE_KEY, isValidCartLine, type CartLine } from '~/composables/useCart'
import { WISHLIST_STORAGE_KEY, type WishlistItem } from '~/composables/useWishlist'
import { COMPARE_STORAGE_KEY, COMPARE_LIMIT, type CompareItem } from '~/composables/useCompare'

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (Array.isArray(value) && value.length) window.localStorage.setItem(key, JSON.stringify(value))
    else window.localStorage.removeItem(key)
  } catch {
    /* storage may be unavailable (private mode) — the cart still works for this visit */
  }
}

/** Hydrate the cart, wishlist and compare list from localStorage, then keep them in sync. */
export default defineNuxtPlugin(() => {
  const cart = useCart()
  const wishlist = useWishlist()
  const compare = useCompare()

  const storedCart = read<unknown>(CART_STORAGE_KEY)
  if (Array.isArray(storedCart)) {
    cart.items.value = storedCart.filter(isValidCartLine).map((l: CartLine) => ({
      ...l,
      quantity: Math.max(1, Math.min(20, Math.floor(l.quantity))),
      image: typeof l.image === 'string' ? l.image : ''
    }))
  }

  const storedWishlist = read<unknown>(WISHLIST_STORAGE_KEY)
  if (Array.isArray(storedWishlist)) {
    wishlist.items.value = storedWishlist.filter(
      (i): i is WishlistItem => !!i && typeof (i as WishlistItem).id === 'string' && typeof (i as WishlistItem).name === 'string'
    )
  }

  const storedCompare = read<unknown>(COMPARE_STORAGE_KEY)
  if (Array.isArray(storedCompare)) {
    compare.items.value = storedCompare
      .filter((i): i is CompareItem => !!i && typeof (i as CompareItem).id === 'string' && typeof (i as CompareItem).slug === 'string')
      .slice(0, COMPARE_LIMIT)
  }
  compare.items.value = compare.items.value.slice(0, COMPARE_LIMIT)

  watch(cart.items, (v) => write(CART_STORAGE_KEY, v), { deep: true })
  watch(wishlist.items, (v) => write(WISHLIST_STORAGE_KEY, v), { deep: true })
  watch(compare.items, (v) => write(COMPARE_STORAGE_KEY, v), { deep: true })

  // Cross-tab synchronisation
  window.addEventListener('storage', (event) => {
    if (event.key === CART_STORAGE_KEY) {
      const next = read<unknown>(event.key)
      if (Array.isArray(next)) cart.items.value = next.filter(isValidCartLine)
    } else if (event.key === WISHLIST_STORAGE_KEY) {
      const next = read<unknown>(event.key)
      if (Array.isArray(next)) wishlist.items.value = next as WishlistItem[]
    } else if (event.key === COMPARE_STORAGE_KEY) {
      const next = read<unknown>(event.key)
      if (Array.isArray(next)) compare.items.value = (next as CompareItem[]).slice(0, COMPARE_LIMIT)
    }
  })
})
