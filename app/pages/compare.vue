<script setup lang="ts">
import type { Product } from '~~/shared/types'

const compare = useCompare()
const cart = useCart()
const { money } = useSite()
const { success, error, info } = useToast()

const products = ref<Record<string, Product>>({})
const loading = ref(false)
const confirmClear = ref(false)

async function loadProducts() {
  const list = [...compare.items.value]
  if (!list.length) {
    products.value = {}
    return
  }
  loading.value = true
  await Promise.allSettled(
    list.map(async (item) => {
      if (products.value[item.id]) return
      try {
        const res = await $fetch<{ product: Product }>(`/api/products/${encodeURIComponent(item.slug)}`)
        products.value = { ...products.value, [item.id]: res.product }
      } catch {
        /* unavailable product — handled in the table */
      }
    })
  )
  loading.value = false
}

onMounted(loadProducts)
watch(
  () => compare.items.value.map((i) => i.id).join(','),
  () => loadProducts()
)

const columns = computed(() =>
  compare.items.value.map((item) => ({
    item,
    product: products.value[item.id] ?? null
  }))
)

const comparedProducts = computed(() => columns.value.map((c) => c.product).filter((p): p is Product => !!p))

const lowestPrice = computed(() => {
  if (!comparedProducts.value.length) return null
  return Math.min(...comparedProducts.value.map((p) => p.price))
})

const productTypeLabel = (t: string | undefined) =>
  (t || '')
    .split('-')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(' ')

const rows = computed(() => {
  const base = [
    { key: 'price', label: 'Price', get: (p: Product) => p.price, type: 'price' as const },
    { key: 'brand', label: 'Brand', get: (p: Product) => p.brand_name || '—' },
    { key: 'condition', label: 'Condition', get: (p: Product) => p.condition || '—' },
    {
      key: 'availability',
      label: 'Availability',
      get: (p: Product) =>
        p.stock_status === 'out_of_stock'
          ? 'Out of stock'
          : p.stock_status === 'low_stock'
            ? `Limited stock (${p.stock_quantity} left)`
            : 'In stock'
    },
    { key: 'warranty', label: 'Warranty', get: (p: Product) => p.warranty || '—' },
    { key: 'type', label: 'Product type', get: (p: Product) => productTypeLabel(p.product_type) },
    { key: 'colour', label: 'Colour', get: (p: Product) => p.colour || '—' },
    { key: 'model', label: 'Model number', get: (p: Product) => p.model_number || '—' }
  ]
  const specLabels: string[] = []
  for (const p of comparedProducts.value) {
    for (const s of p.specifications ?? []) {
      if (s.label && !specLabels.some((l) => l.toLowerCase() === s.label.toLowerCase())) specLabels.push(s.label)
    }
  }
  const specRows = specLabels.map((label) => ({
    key: `spec-${label.toLowerCase()}`,
    label,
    type: 'spec' as const,
    get: (p: Product) => p.specifications?.find((s) => s.label.toLowerCase() === label.toLowerCase())?.value || '—'
  }))
  return [...base, ...specRows]
})

function addToCart(p: Product) {
  const res = cart.add(p, 1)
  if (res.ok) success('Added to cart', res.message)
  else error('Could not add to cart', res.message)
}

function removeItem(id: string, name: string) {
  compare.remove(id)
  const next = { ...products.value }
  delete next[id]
  products.value = next
  info('Removed from compare', name)
}

function clearAll() {
  compare.clear()
  products.value = {}
  confirmClear.value = false
}

useSeoMeta({
  title: 'Compare products',
  description: 'Compare up to four products side by side — prices, specifications, warranty and availability.',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Product comparison"
      title="Compare products side by side"
      description="Line up prices, specifications, warranty and availability to choose the right device with confidence."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Compare' }]"
      size="sm"
    >
      <NuxtLink to="/shop" class="btn btn-outline-light">
        <DynamicIcon name="Plus" :size="16" /> Add more products
      </NuxtLink>
    </PageHero>

    <section class="container-x py-10 lg:py-14">
      <ClientOnly>
        <template #fallback>
          <div class="card h-72 animate-pulse bg-slate-50" />
        </template>

        <!-- Empty -->
        <div v-if="!compare.items.value.length" class="rounded-2xl border border-line bg-white shadow-card">
          <EmptyState
            icon="GitCompareArrows"
            title="Nothing to compare yet"
            text="Browse the shop and tap the compare icon on up to four products to see them side by side."
          >
            <NuxtLink to="/shop" class="btn btn-primary"><DynamicIcon name="ShoppingBag" :size="16" /> Browse products</NuxtLink>
          </EmptyState>
        </div>

        <div v-else>
          <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p class="text-sm text-muted">
              Comparing <span class="font-semibold text-ink">{{ columns.length }}</span> of {{ compare.limit }} products
            </p>
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink to="/shop" class="btn btn-outline btn-sm"><DynamicIcon name="Plus" :size="15" /> Add product</NuxtLink>
              <button type="button" class="btn btn-ghost btn-sm text-slate-500 hover:text-danger" @click="confirmClear = true">
                <DynamicIcon name="Trash2" :size="15" /> Clear all
              </button>
            </div>
          </div>

          <div class="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
            <table class="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr>
                  <th scope="col" class="sticky left-0 z-20 w-40 border-b border-r border-line bg-surface p-4 align-bottom sm:w-48">
                    <span class="text-xs font-semibold tracking-[0.1em] text-slate-500 uppercase">Product</span>
                  </th>
                  <th
                    v-for="col in columns"
                    :key="col.item.id"
                    scope="col"
                    class="w-[260px] min-w-[220px] border-b border-line p-4 align-top"
                  >
                    <div class="relative">
                      <button
                        type="button"
                        class="absolute -top-1 -right-1 z-10 grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-slate-500 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-danger"
                        :aria-label="`Remove ${col.item.name} from comparison`"
                        @click="removeItem(col.item.id, col.item.name)"
                      >
                        <DynamicIcon name="X" :size="15" />
                      </button>

                      <NuxtLink :to="`/products/${col.item.slug}`" class="block overflow-hidden rounded-xl border border-line bg-surface">
                        <img :src="resolveImage(col.item.image)" :alt="col.item.name" class="aspect-square w-full object-cover transition duration-300 hover:scale-[1.03]" />
                      </NuxtLink>
                      <p v-if="col.item.brand_name" class="mt-3 text-[11px] font-semibold tracking-wide text-brand uppercase">{{ col.item.brand_name }}</p>
                      <NuxtLink :to="`/products/${col.item.slug}`" class="mt-1 line-clamp-2-fix text-sm leading-snug font-semibold text-ink hover:text-brand">
                        {{ col.item.name }}
                      </NuxtLink>
                      <div class="mt-3 flex flex-wrap gap-2">
                        <button
                          v-if="col.product"
                          type="button"
                          class="btn btn-primary btn-sm flex-1"
                          :disabled="col.product.stock_status === 'out_of_stock' && !col.product.allow_backorders"
                          @click="addToCart(col.product)"
                        >
                          <DynamicIcon name="ShoppingCart" :size="14" />
                          {{ col.product.stock_status === 'out_of_stock' && !col.product.allow_backorders ? 'Unavailable' : 'Add to cart' }}
                        </button>
                        <span v-else class="skeleton h-9 flex-1" />
                        <NuxtLink :to="`/products/${col.item.slug}`" class="btn btn-outline btn-sm px-2.5" aria-label="View product">
                          <DynamicIcon name="ExternalLink" :size="14" />
                        </NuxtLink>
                      </div>
                    </div>
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr v-if="loading && !comparedProducts.length">
                  <th scope="row" class="sticky left-0 z-10 border-b border-r border-line bg-surface p-4">
                    <span class="skeleton block h-4 w-20" />
                  </th>
                  <td v-for="col in columns" :key="col.item.id" class="border-b border-line p-4">
                    <span class="skeleton block h-4 w-32" />
                  </td>
                </tr>

                <tr v-for="(row, ri) in rows" :key="row.key" :class="ri % 2 === 0 ? 'bg-white' : 'bg-surface/60'">
                  <th
                    scope="row"
                    class="sticky left-0 z-10 border-b border-r border-line p-4 align-top text-xs font-semibold tracking-wide text-slate-600 uppercase"
                    :class="ri % 2 === 0 ? 'bg-white' : 'bg-surface'"
                  >
                    {{ row.label }}
                  </th>
                  <td v-for="col in columns" :key="col.item.id" class="border-b border-line p-4 align-top text-sm">
                    <template v-if="col.product">
                      <template v-if="row.type === 'price'">
                        <span class="text-base font-bold tracking-tight text-ink">{{ money(col.product.price) }}</span>
                        <span v-if="col.product.previous_price && col.product.previous_price > col.product.price" class="ml-1.5 text-xs text-slate-400 line-through">
                          {{ money(col.product.previous_price) }}
                        </span>
                        <span v-if="lowestPrice !== null && col.product.price === lowestPrice && comparedProducts.length > 1" class="badge badge-green mt-1.5 block w-fit">Lowest price</span>
                      </template>
                      <template v-else-if="row.key === 'availability'">
                        <span
                          class="badge"
                          :class="col.product.stock_status === 'out_of_stock' ? 'badge-red' : col.product.stock_status === 'low_stock' ? 'badge-amber' : 'badge-green'"
                        >
                          {{ row.get(col.product) }}
                        </span>
                      </template>
                      <span v-else class="leading-relaxed text-slate-700">{{ row.get(col.product) }}</span>
                    </template>
                    <template v-else>
                      <span v-if="loading" class="skeleton block h-4 w-24" />
                      <span v-else class="text-slate-400">Unavailable</span>
                    </template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <DynamicIcon name="Info" :size="14" class="mt-0.5 shrink-0" />
            <span>Specifications are supplied by manufacturers and may vary slightly by batch. Scroll sideways to see every product.</span>
          </p>
        </div>
      </ClientOnly>
    </section>

    <ConfirmDialog
      v-model="confirmClear"
      title="Clear comparison?"
      message="This removes all products from your comparison table."
      confirm-label="Clear all"
      icon="Trash2"
      @confirm="clearAll"
    />
  </div>
</template>
