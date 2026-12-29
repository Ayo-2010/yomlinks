<script setup lang="ts">
import type { Category, ProductListResult, ShopFilterState } from '~~/shared/types'

const route = useRoute()
const router = useRouter()
const { categories, brands, money } = useSite()
const ui = useUi()

const SORTS = [
  { value: 'featured', label: 'Recommended' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'discount', label: 'Biggest savings' }
]

const LIMIT = 12

function qs(key: string): string {
  const v = route.query[key]
  return typeof v === 'string' ? v : Array.isArray(v) ? String(v[0] ?? '') : ''
}

const filters = computed<ShopFilterState>(() => {
  const min = Number(qs('min'))
  const max = Number(qs('max'))
  return {
    category: qs('category'),
    brands: qs('brand').split(',').map((s) => s.trim()).filter(Boolean),
    condition: qs('condition'),
    min: qs('min') !== '' && Number.isFinite(min) ? min : null,
    max: qs('max') !== '' && Number.isFinite(max) ? max : null,
    availability: qs('availability'),
    onSale: qs('on_sale') === '1',
    featured: qs('featured') === '1'
  }
})
const sort = computed(() => (SORTS.some((s) => s.value === qs('sort')) ? qs('sort') : 'featured'))
const page = computed(() => Math.max(1, parseInt(qs('page') || '1', 10) || 1))
const searchQ = computed(() => qs('q').trim())

/* Flatten the category tree for lookups */
interface FlatCategory extends Category {
  depth: number
}
const flatCategories = computed<FlatCategory[]>(() => {
  const out: FlatCategory[] = []
  const walk = (nodes: Category[], depth: number) => {
    for (const n of nodes) {
      out.push({ ...n, depth })
      if (n.children?.length) walk(n.children, depth + 1)
    }
  }
  walk(categories.value, 0)
  return out
})
const activeCategory = computed(() => flatCategories.value.find((c) => c.slug === filters.value.category) || null)

const apiQuery = computed(() => ({
  q: searchQ.value || undefined,
  category: filters.value.category || undefined,
  brand: filters.value.brands.join(',') || undefined,
  condition: filters.value.condition || undefined,
  min: filters.value.min ?? undefined,
  max: filters.value.max ?? undefined,
  availability: filters.value.availability || undefined,
  on_sale: filters.value.onSale ? '1' : undefined,
  featured: filters.value.featured ? '1' : undefined,
  sort: sort.value,
  page: page.value,
  limit: LIMIT
}))

const { data, status } = await useFetch<ProductListResult>('/api/products', {
  query: apiQuery,
  watch: [apiQuery],
  default: () => ({ items: [], total: 0, page: 1, pages: 0, limit: LIMIT })
})

const loading = computed(() => status.value === 'pending')
const result = computed(() => data.value ?? { items: [], total: 0, page: 1, pages: 0, limit: LIMIT })

function pushQuery(patch: Record<string, string | number | undefined>, opts: { resetPage?: boolean } = {}) {
  const next: Record<string, string> = {}
  for (const [k, v] of Object.entries(route.query)) {
    if (v !== undefined && v !== null) next[k] = Array.isArray(v) ? String(v[0] ?? '') : String(v)
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === '' || v === null) delete next[k]
    else next[k] = String(v)
  }
  if (opts.resetPage !== false) delete next.page
  router.push({ path: '/shop', query: next })
}

function applyPatch(patch: Record<string, string | undefined>) {
  pushQuery(patch)
}

function setSort(value: string) {
  pushQuery({ sort: value === 'featured' ? undefined : value })
}

function setPage(p: number) {
  pushQuery({ page: p > 1 ? p : undefined }, { resetPage: false })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function clearAll() {
  const next: Record<string, string> = {}
  if (searchQ.value) next.q = searchQ.value
  router.push({ path: '/shop', query: next })
}

/* ---------- Active filter chips ---------- */
function brandName(slug: string) {
  return brands.value.find((b) => b.slug === slug)?.name || slug
}
function priceChipLabel(): string {
  const { min, max } = filters.value
  if (min !== null && max !== null) return `${money(min)} – ${money(max)}`
  if (min !== null) return `From ${money(min)}`
  if (max !== null) return `Up to ${money(max)}`
  return ''
}

const activeChips = computed(() => {
  const f = filters.value
  const chips: Array<{ key: string; label: string; patch: Record<string, string | undefined> }> = []
  if (searchQ.value) chips.push({ key: 'q', label: `“${searchQ.value}”`, patch: { q: undefined } })
  if (f.category) chips.push({ key: 'category', label: activeCategory.value?.name || f.category, patch: { category: undefined } })
  for (const slug of f.brands) {
    chips.push({ key: `brand-${slug}`, label: brandName(slug), patch: { brand: f.brands.filter((s) => s !== slug).join(',') || undefined } })
  }
  if (f.condition) chips.push({ key: 'condition', label: f.condition, patch: { condition: undefined } })
  if (f.min !== null || f.max !== null) chips.push({ key: 'price', label: priceChipLabel(), patch: { min: undefined, max: undefined } })
  if (f.availability) {
    chips.push({ key: 'availability', label: f.availability === 'in_stock' ? 'In stock' : 'Out of stock', patch: { availability: undefined } })
  }
  if (f.onSale) chips.push({ key: 'on_sale', label: 'On sale', patch: { on_sale: undefined } })
  if (f.featured) chips.push({ key: 'featured', label: 'Featured', patch: { featured: undefined } })
  return chips
})

/* ---------- Headings ---------- */
const heroTitle = computed(() => {
  if (searchQ.value) return `Search results for “${searchQ.value}”`
  if (activeCategory.value) return activeCategory.value.name
  if (filters.value.onSale) return 'Deals & offers'
  return 'Shop all products'
})
const heroDescription = computed(() => {
  if (activeCategory.value?.description) return activeCategory.value.description
  if (searchQ.value) return 'Products matching your search across names, brands, SKUs, tags and specifications.'
  if (filters.value.onSale) return 'Genuine products with active discounts — while stocks last.'
  return 'Browse laptops, desktops, accessories, printers, components and more. Filter by category, brand, price and availability.'
})
const crumbs = computed(() => {
  const c: Array<{ label: string; to?: string }> = [{ label: 'Home', to: '/' }, { label: 'Shop', to: activeCategory.value ? '/shop' : undefined }]
  if (activeCategory.value) {
    const chain: FlatCategory[] = []
    const seen = new Set<string>()
    let cur: FlatCategory | undefined = activeCategory.value
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id)
      chain.unshift(cur)
      const parentId: string | null = cur.parent_id
      cur = parentId ? flatCategories.value.find((x) => x.id === parentId) : undefined
    }
    chain.forEach((c2, i) => c.push({ label: c2.name, to: i < chain.length - 1 ? `/categories/${c2.slug}` : undefined }))
  }
  return c
})

/* ---------- Mobile filter drawer ---------- */
const filtersOpen = ref(false)
watch(filtersOpen, (open) => {
  if (import.meta.client) document.body.style.overflow = open ? 'hidden' : ''
})
function onDrawerKey(e: KeyboardEvent) {
  if (e.key === 'Escape') filtersOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onDrawerKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onDrawerKey)
  if (import.meta.client) document.body.style.overflow = ''
})
watch(
  () => route.fullPath,
  () => {
    filtersOpen.value = false
  }
)

const canonicalPath = computed(() => (activeCategory.value ? `/categories/${activeCategory.value.slug}` : '/shop'))
const schemaCrumbs = computed(() =>
  crumbs.value.map((c) => ({
    name: c.label,
    url: c.to || canonicalPath.value
  }))
)

const baseUrl = siteBaseUrl()

usePageSeo({
  title: () => heroTitle.value,
  description: () => heroDescription.value,
  path: canonicalPath,
  pageType: 'CollectionPage',
  robots: () => (searchQ.value ? 'noindex, follow' : undefined),
  breadcrumbs: schemaCrumbs,
  mainEntity: () => {
    const start = (result.value.page - 1) * LIMIT
    return {
      '@type': 'ItemList',
      name: heroTitle.value,
      numberOfItems: result.value.total,
      itemListElement: result.value.items.map((p, index) => ({
        '@type': 'ListItem',
        position: start + index + 1,
        name: p.name,
        url: `${baseUrl}/products/${p.slug}`
      }))
    }
  }
})
</script>

<template>
  <div>
    <PageHero :eyebrow="activeCategory ? 'Category' : 'Catalogue'" :title="heroTitle" :description="heroDescription" :crumbs="crumbs" size="sm">
      <div v-if="!loading" class="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-slate-200 backdrop-blur">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="Package" :size="18" /></span>
        <div>
          <p class="text-lg leading-none font-semibold text-white">{{ result.total.toLocaleString('en-NG') }}</p>
          <p class="mt-1 text-xs text-slate-400">product{{ result.total === 1 ? '' : 's' }} found</p>
        </div>
      </div>
    </PageHero>

    <div class="container-x py-8 lg:py-10">
      <div class="grid gap-8 lg:grid-cols-[268px_minmax(0,1fr)]">
        <!-- Desktop sidebar -->
        <aside class="hidden lg:block">
          <div class="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-card">
            <ShopFilterPanel :categories="categories" :brands="brands" :filters="filters" @change="applyPatch" />
          </div>
        </aside>

        <!-- Results -->
        <div class="min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <button type="button" class="btn btn-outline btn-sm lg:hidden" @click="filtersOpen = true">
                <DynamicIcon name="SlidersHorizontal" :size="15" /> Filters
                <span v-if="activeChips.length" class="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">{{ activeChips.length }}</span>
              </button>
              <p class="hidden text-sm text-muted sm:block">
                Showing <span class="font-semibold text-ink">{{ result.items.length }}</span> of {{ result.total.toLocaleString('en-NG') }}
                <template v-if="activeCategory"> in <span class="font-semibold text-ink">{{ activeCategory.name }}</span></template>
              </p>
            </div>
            <div class="flex items-center gap-2">
              <label for="shop-sort" class="hidden text-[13px] font-medium text-slate-500 sm:block">Sort by</label>
              <select id="shop-sort" class="select input-sm w-[190px]" :value="sort" @change="setSort(($event.target as HTMLSelectElement).value)">
                <option v-for="s in SORTS" :key="s.value" :value="s.value">{{ s.label }}</option>
              </select>
            </div>
          </div>

          <!-- Active chips -->
          <div v-if="activeChips.length" class="mt-4 flex flex-wrap items-center gap-2">
            <button
              v-for="chip in activeChips"
              :key="chip.key"
              type="button"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-brand-soft px-2.5 py-1.5 text-[13px] font-medium text-brand transition hover:border-brand/40 hover:bg-blue-100"
              :aria-label="`Remove filter ${chip.label}`"
              @click="applyPatch(chip.patch)"
            >
              {{ chip.label }}
              <DynamicIcon name="X" :size="13" />
            </button>
            <button type="button" class="cursor-pointer px-1.5 text-[13px] font-semibold text-slate-500 underline-offset-2 hover:text-ink hover:underline" @click="clearAll">
              Clear all
            </button>
          </div>

          <!-- Loading skeletons -->
          <div v-if="loading && !result.items.length" class="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div v-for="i in 6" :key="i" class="overflow-hidden rounded-2xl border border-line bg-white">
              <div class="skeleton aspect-square w-full rounded-none" />
              <div class="space-y-2.5 p-4">
                <div class="skeleton h-3 w-1/3" />
                <div class="skeleton h-4 w-4/5" />
                <div class="skeleton h-3 w-2/3" />
                <div class="skeleton h-9 w-full" />
              </div>
            </div>
          </div>

          <!-- Products -->
          <div v-else-if="result.items.length" class="relative mt-6">
            <div v-if="loading" class="pointer-events-none absolute inset-0 z-10 bg-white/60 backdrop-blur-[1px]" aria-hidden="true" />
            <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <ProductCard v-for="(p, i) in result.items" :key="p.id" :product="p" :delay="(i % 3) * 60" />
            </div>
          </div>

          <!-- Empty -->
          <div v-else-if="!loading" class="mt-6 rounded-2xl border border-line bg-white px-4 shadow-card">
            <EmptyState
              icon="SearchX"
              title="No products match these filters"
              text="Try removing a filter, widening your price range, or searching with a different keyword."
            >
              <div class="flex flex-wrap justify-center gap-2.5">
                <button type="button" class="btn btn-primary" @click="clearAll">Clear all filters</button>
                <button type="button" class="btn btn-outline" @click="ui.openEnquiry({ type: 'quote', subject: 'Product request', message: searchQ ? `I'm looking for: ${searchQ}. Please let me know if you can source it.` : 'I could not find a product I need. Please help me source it.' })">
                  <DynamicIcon name="MessageSquare" :size="16" /> Ask us to source it
                </button>
              </div>
            </EmptyState>
          </div>

          <div v-if="result.total > 0" class="mt-10">
            <PaginationBar :page="result.page" :pages="result.pages" :total="result.total" @update:page="setPage" />
          </div>
        </div>
      </div>
    </div>

    <!-- Mobile filters drawer -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="filtersOpen" class="fixed inset-0 z-[80] bg-ink/55 backdrop-blur-[2px] lg:hidden" aria-hidden="true" @click="filtersOpen = false" />
      </Transition>
      <Transition name="slide-right">
        <aside
          v-if="filtersOpen"
          class="fixed inset-y-0 right-0 z-[81] flex w-[90%] max-w-sm flex-col bg-white shadow-pop lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
        >
          <div class="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 class="text-base font-semibold">Filter products</h2>
            <button type="button" class="btn-icon" aria-label="Close filters" @click="filtersOpen = false">
              <DynamicIcon name="X" :size="20" />
            </button>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto p-5">
            <ShopFilterPanel :categories="categories" :brands="brands" :filters="filters" @change="applyPatch" />
          </div>
          <div class="border-t border-line bg-surface p-4">
            <button type="button" class="btn btn-primary w-full" @click="filtersOpen = false">
              Show {{ result.total }} result{{ result.total === 1 ? '' : 's' }}
            </button>
          </div>
        </aside>
      </Transition>
    </Teleport>
  </div>
</template>
