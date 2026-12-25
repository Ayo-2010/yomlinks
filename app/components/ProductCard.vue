<script setup lang="ts">
import type { Product } from '~~/shared/types'

const props = withDefaults(defineProps<{ product: Product; delay?: number; flat?: boolean }>(), { delay: 0, flat: false })

const { money } = useSite()
const cart = useCart()
const wishlist = useWishlist()
const compare = useCompare()
const ui = useUi()
const toast = useToast()

const badges = computed(() => productBadges(props.product).slice(0, 2))
const image = computed(() => props.product.primary_image || props.product.images?.[0]?.url || '/images/categories/computers.svg')
const outOfStock = computed(() => props.product.stock_status === 'out_of_stock' || (!props.product.in_stock && !props.product.allow_backorders))
const canBuy = computed(() => !outOfStock.value)
const wished = computed(() => wishlist.has(props.product.id))
const compared = computed(() => compare.has(props.product.id))
const discount = computed(() => props.product.discount_percent ?? discountPercent(props.product.price, props.product.previous_price))

const added = ref(false)
let addedTimer: ReturnType<typeof setTimeout> | null = null

function addToCart() {
  const res = cart.add(props.product, 1)
  if (!res.ok) {
    toast.warning('Could not add to cart', res.message)
    return
  }
  toast.success('Added to cart', res.message)
  added.value = true
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => (added.value = false), 1600)
}

function toggleWishlist() {
  const on = wishlist.toggle(props.product)
  if (on) toast.success('Saved for later', `${props.product.name} was added to your saved items.`)
  else toast.info('Removed', `${props.product.name} was removed from your saved items.`)
}

function toggleCompare() {
  const res = compare.toggle(props.product)
  if (res === 'added') toast.success('Added to compare', 'Open the compare page to see products side by side.')
  else if (res === 'removed') toast.info('Removed from compare')
  else toast.warning('Compare list is full', `You can compare up to ${compare.limit} products at a time.`)
}

onBeforeUnmount(() => {
  if (addedTimer) clearTimeout(addedTimer)
})
</script>

<template>
  <article
    v-reveal="delay ? { delay } : undefined"
    class="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-slate-200 hover:shadow-lift"
    :class="flat ? '' : 'shadow-card'"
  >
    <!-- Media -->
    <div class="relative aspect-square overflow-hidden bg-[#eef2f8]">
      <NuxtLink :to="`/products/${product.slug}`" class="block h-full w-full" :aria-label="`View ${product.name}`">
        <img
          :src="image"
          :alt="product.images?.[0]?.alt || product.name"
          width="800"
          height="800"
          loading="lazy"
          decoding="async"
          class="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
        />
      </NuxtLink>

      <!-- Badges -->
      <div v-if="badges.length" class="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[70%] flex-wrap gap-1.5">
        <span v-for="b in badges" :key="b.label" class="badge shadow-sm" :class="b.class">{{ b.label }}</span>
      </div>

      <!-- Wishlist -->
      <button
        type="button"
        class="absolute top-2.5 right-2.5 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/90 shadow-sm ring-1 ring-line backdrop-blur transition-all hover:scale-105 hover:text-rose-500"
        :class="wished ? 'text-rose-500' : 'text-slate-500'"
        :aria-label="wished ? `Remove ${product.name} from saved items` : `Save ${product.name} for later`"
        :aria-pressed="wished"
        @click="toggleWishlist"
      >
        <DynamicIcon name="Heart" :size="17" :class="wished ? 'animate-heart-pop' : ''" :fill="wished ? 'currentColor' : 'none'" />
      </button>

      <!-- Quick view -->
      <button
        type="button"
        class="btn btn-white btn-sm absolute inset-x-3 bottom-3 z-10 translate-y-0 opacity-100 shadow-lift transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100"
        @click="ui.openQuickView(product.slug)"
      >
        <DynamicIcon name="Eye" :size="15" /> Quick view
      </button>
    </div>

    <!-- Body -->
    <div class="flex flex-1 flex-col p-4">
      <div class="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.1em] uppercase">
        <span class="truncate text-brand">{{ product.brand_name || product.category_name || 'Yomlinks' }}</span>
        <span class="shrink-0 text-slate-400">{{ product.condition || product.product_type }}</span>
      </div>

      <h3 class="mt-1.5 text-[15px] leading-snug font-semibold tracking-[-0.01em]">
        <NuxtLink :to="`/products/${product.slug}`" class="line-clamp-2 text-ink transition-colors group-hover:text-brand">
          {{ product.name }}
        </NuxtLink>
      </h3>

      <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{{ product.short_description }}</p>

      <div class="mt-auto pt-3.5">
        <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span class="text-lg font-bold tracking-[-0.02em] text-ink">{{ money(product.price) }}</span>
          <span v-if="product.previous_price && product.previous_price > product.price" class="text-xs text-slate-400 line-through">
            {{ money(product.previous_price) }}
          </span>
          <span v-if="discount" class="text-[11px] font-bold text-green-600">Save {{ discount }}%</span>
        </div>

        <p class="mt-1.5 flex items-center gap-1.5 text-xs font-medium" :class="outOfStock ? 'text-slate-500' : product.stock_status === 'low_stock' ? 'text-amber-600' : 'text-green-600'">
          <span class="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
          {{ outOfStock ? 'Out of stock' : product.stock_status === 'low_stock' ? `Only ${product.stock_quantity} left in stock` : product.allow_backorders && product.stock_quantity <= 0 ? 'Available to order' : 'In stock' }}
        </p>

        <div class="mt-3 flex items-center gap-2">
          <button
            type="button"
            class="btn btn-sm flex-1"
            :class="added ? 'btn-success' : 'btn-primary'"
            :disabled="!canBuy"
            @click="addToCart"
          >
            <DynamicIcon :name="added ? 'Check' : outOfStock ? 'Ban' : 'ShoppingCart'" :size="15" />
            {{ added ? 'Added' : outOfStock ? 'Out of stock' : product.allow_backorders && product.stock_quantity <= 0 ? 'Pre-order' : 'Add to cart' }}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline px-2.5"
            :class="compared ? '!border-brand !bg-brand-soft !text-brand' : ''"
            :aria-label="compared ? 'Remove from compare' : 'Add to compare'"
            :aria-pressed="compared"
            :title="compared ? 'Remove from compare' : 'Add to compare'"
            @click="toggleCompare"
          >
            <DynamicIcon name="GitCompareArrows" :size="16" />
          </button>
        </div>
      </div>
    </div>
  </article>
</template>
