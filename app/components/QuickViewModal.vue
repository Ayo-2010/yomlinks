<script setup lang="ts">
import type { Product } from '~~/shared/types'

const ui = useUi()
const cart = useCart()
const wishlist = useWishlist()
const compare = useCompare()
const toast = useToast()
const { money, site } = useSite()

const product = ref<Product | null>(null)
const loading = ref(false)
const errorMsg = ref('')
const activeImage = ref(0)
const quantity = ref(1)

const open = computed({
  get: () => !!ui.quickViewSlug.value,
  set: (v: boolean) => {
    if (!v) ui.closeQuickView()
  }
})

const images = computed(() => {
  const p = product.value
  if (!p) return []
  const list = (p.images || []).map((i) => i.url).filter(Boolean)
  if (!list.length && p.primary_image) list.push(p.primary_image)
  return list
})
const currentImage = computed(() => images.value[activeImage.value] || images.value[0] || '/images/categories/computers.svg')
const badges = computed(() => (product.value ? productBadges(product.value).slice(0, 3) : []))
const outOfStock = computed(() => !!product.value && !product.value.in_stock && !product.value.allow_backorders)

watch(
  () => ui.quickViewSlug.value,
  async (slug) => {
    if (!slug) return
    loading.value = true
    errorMsg.value = ''
    product.value = null
    activeImage.value = 0
    quantity.value = 1
    try {
      const res = await $fetch<{ product: Product }>(`/api/products/${encodeURIComponent(slug)}`)
      product.value = res.product
    } catch (err) {
      errorMsg.value = apiError(err).message
    } finally {
      loading.value = false
    }
  }
)

function changeQty(delta: number) {
  const max = product.value?.allow_backorders ? 20 : Math.min(20, product.value?.stock_quantity ?? 1)
  quantity.value = Math.min(Math.max(1, quantity.value + delta), Math.max(1, max))
}

function addToCart() {
  if (!product.value) return
  const res = cart.add(product.value, quantity.value)
  if (!res.ok) {
    toast.warning('Could not add to cart', res.message)
    return
  }
  toast.success('Added to cart', res.message)
  ui.closeQuickView()
}

function askQuestion() {
  const p = product.value
  if (!p) return
  ui.closeQuickView()
  ui.openEnquiry({ type: 'product', product_id: p.id, product_name: p.name, subject: `Product enquiry: ${p.name}`, message: `Hello, I would like more information about ${p.name} (${money(p.price)}).` })
}

function toggleWishlist() {
  if (!product.value) return
  const on = wishlist.toggle(product.value)
  toast[on ? 'success' : 'info'](on ? 'Saved for later' : 'Removed from saved items')
}

function toggleCompare() {
  if (!product.value) return
  const res = compare.toggle(product.value)
  if (res === 'full') toast.warning('Compare list is full', `You can compare up to ${compare.limit} products at a time.`)
  else toast[res === 'added' ? 'success' : 'info'](res === 'added' ? 'Added to compare' : 'Removed from compare')
}

const link = computed(() => (product.value ? `/products/${product.value.slug}` : '/shop'))
</script>

<template>
  <AppModal v-model="open" size="lg" :title="product?.name || 'Quick view'" :description="product ? [product.brand_name, product.category_name].filter(Boolean).join(' · ') : ''">
    <!-- Loading -->
    <div v-if="loading" class="grid gap-6 md:grid-cols-2">
      <div class="skeleton aspect-square w-full rounded-2xl" />
      <div class="space-y-3 py-2">
        <div class="skeleton h-4 w-24" />
        <div class="skeleton h-7 w-3/4" />
        <div class="skeleton h-4 w-full" />
        <div class="skeleton h-4 w-5/6" />
        <div class="skeleton mt-6 h-9 w-40" />
        <div class="skeleton mt-6 h-12 w-full" />
      </div>
    </div>

    <EmptyState v-else-if="errorMsg" icon="CircleX" title="Product unavailable" :text="errorMsg">
      <NuxtLink to="/shop" class="btn btn-primary btn-sm" @click="ui.closeQuickView()">Browse the shop</NuxtLink>
    </EmptyState>

    <div v-else-if="product" class="grid gap-6 md:grid-cols-2">
      <!-- Gallery -->
      <div>
        <div class="relative aspect-square overflow-hidden rounded-2xl bg-[#eef2f8] ring-1 ring-line">
          <img :src="currentImage" :alt="product.name" width="800" height="800" class="h-full w-full object-cover" />
          <div v-if="badges.length" class="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span v-for="b in badges" :key="b.label" class="badge shadow-sm" :class="b.class">{{ b.label }}</span>
          </div>
        </div>
        <div v-if="images.length > 1" class="mt-3 flex gap-2.5">
          <button
            v-for="(img, i) in images"
            :key="img + i"
            type="button"
            class="h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#eef2f8] ring-1 transition"
            :class="i === activeImage ? 'ring-2 ring-brand' : 'ring-line hover:ring-slate-300'"
            :aria-label="`View image ${i + 1}`"
            @click="activeImage = i"
          >
            <img :src="img" :alt="`${product.name} image ${i + 1}`" class="h-full w-full object-cover" />
          </button>
        </div>
      </div>

      <!-- Details -->
      <div class="flex flex-col">
        <div class="flex flex-wrap items-center gap-2">
          <span class="badge badge-blue">{{ product.condition }}</span>
          <span v-if="product.product_type" class="badge badge-slate capitalize">{{ product.product_type.replace(/-/g, ' ') }}</span>
          <span v-if="product.warranty" class="badge badge-green"><DynamicIcon name="ShieldCheck" :size="12" /> {{ product.warranty }}</span>
        </div>

        <div class="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span class="text-2xl font-bold tracking-[-0.03em] text-ink">{{ money(product.price) }}</span>
          <span v-if="product.previous_price && product.previous_price > product.price" class="text-sm text-slate-400 line-through">{{ money(product.previous_price) }}</span>
          <span v-if="product.discount_percent" class="badge badge-red">Save {{ product.discount_percent }}%</span>
        </div>

        <p class="mt-3 text-sm leading-relaxed text-slate-600">{{ product.short_description }}</p>

        <p class="mt-3 flex items-center gap-1.5 text-[13px] font-medium" :class="outOfStock ? 'text-slate-500' : product.stock_status === 'low_stock' ? 'text-amber-600' : 'text-green-600'">
          <span class="inline-block h-1.5 w-1.5 rounded-full bg-current" />
          {{ outOfStock ? 'Currently out of stock' : product.stock_status === 'low_stock' ? `Only ${product.stock_quantity} left in stock` : 'In stock and ready to order' }}
        </p>

        <ul v-if="product.highlights?.length" class="mt-4 space-y-1.5">
          <li v-for="h in product.highlights.slice(0, 4)" :key="h" class="flex items-start gap-2 text-[13px] text-slate-600">
            <DynamicIcon name="Check" :size="15" class="mt-0.5 shrink-0 text-brand" />
            <span>{{ h }}</span>
          </li>
        </ul>

        <div class="mt-5 flex flex-wrap items-center gap-2.5">
          <div class="inline-flex h-11 items-center rounded-xl border border-line bg-white">
            <button type="button" class="grid h-11 w-10 cursor-pointer place-items-center rounded-l-xl text-slate-600 transition hover:bg-slate-50 disabled:opacity-40" :disabled="quantity <= 1" aria-label="Decrease quantity" @click="changeQty(-1)">
              <DynamicIcon name="Minus" :size="15" />
            </button>
            <span class="w-9 text-center text-sm font-semibold" aria-live="polite">{{ quantity }}</span>
            <button type="button" class="grid h-11 w-10 cursor-pointer place-items-center rounded-r-xl text-slate-600 transition hover:bg-slate-50 disabled:opacity-40" :disabled="outOfStock || quantity >= 20" aria-label="Increase quantity" @click="changeQty(1)">
              <DynamicIcon name="Plus" :size="15" />
            </button>
          </div>
          <button type="button" class="btn btn-primary h-11 flex-1" :disabled="outOfStock" @click="addToCart">
            <DynamicIcon name="ShoppingCart" :size="17" /> Add to cart
          </button>
          <button
            type="button"
            class="btn btn-outline h-11 w-11 px-0"
            :class="wishlist.has(product.id) ? '!border-rose-200 !bg-rose-50 !text-rose-500' : ''"
            :aria-label="wishlist.has(product.id) ? 'Remove from saved items' : 'Save for later'"
            @click="toggleWishlist"
          >
            <DynamicIcon name="Heart" :size="18" :fill="wishlist.has(product.id) ? 'currentColor' : 'none'" />
          </button>
          <button
            type="button"
            class="btn btn-outline h-11 w-11 px-0"
            :class="compare.has(product.id) ? '!border-brand !bg-brand-soft !text-brand' : ''"
            aria-label="Add to compare"
            @click="toggleCompare"
          >
            <DynamicIcon name="GitCompareArrows" :size="18" />
          </button>
        </div>

        <div class="mt-3 flex flex-wrap gap-2">
          <NuxtLink :to="link" class="btn btn-outline btn-sm" @click="ui.closeQuickView()">
            Full details <DynamicIcon name="ArrowRight" :size="14" />
          </NuxtLink>
          <button type="button" class="btn btn-ghost btn-sm" @click="askQuestion">
            <DynamicIcon name="MessageSquare" :size="15" /> Ask a question
          </button>
          <a
            v-if="site.whatsapp"
            :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I'm interested in ${product.name} (${money(product.price)}). Is it available?`)"
            target="_blank"
            rel="noopener"
            class="btn btn-ghost btn-sm text-green-700 hover:bg-green-50"
          >
            <DynamicIcon name="MessageCircle" :size="15" /> WhatsApp
          </a>
        </div>
      </div>
    </div>
  </AppModal>
</template>
