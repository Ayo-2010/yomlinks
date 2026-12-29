<script setup lang="ts">
import type { Category, ProductListResult } from '~~/shared/types'

const route = useRoute()
const router = useRouter()
const slug = computed(() => String(route.params.slug || ''))
const ui = useUi()

const SORTS = [
  { value: 'featured', label: 'Recommended' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'discount', label: 'Biggest savings' }
]

const sort = computed(() => {
  const s = typeof route.query.sort === 'string' ? route.query.sort : 'featured'
  return SORTS.some((x) => x.value === s) ? s : 'featured'
})
const page = computed(() => Math.max(1, parseInt(String(route.query.page || '1'), 10) || 1))
const LIMIT = 12

interface CategoryResponse {
  category: Category
  root: Category
  breadcrumb: Array<{ name: string; slug: string }>
}

const { data: catData, error } = await useFetch<CategoryResponse>(() => `/api/categories/${slug.value}`, {
  watch: [slug]
})

if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Category not found', fatal: true })
}

const category = computed(() => catData.value?.category ?? null)
const root = computed(() => catData.value?.root ?? null)
const breadcrumb = computed(() => catData.value?.breadcrumb ?? [])

const apiQuery = computed(() => ({
  category: slug.value,
  sort: sort.value,
  page: page.value,
  limit: LIMIT
}))

const { data: productsData, status } = await useFetch<ProductListResult>('/api/products', {
  query: apiQuery,
  watch: [apiQuery],
  default: () => ({ items: [], total: 0, page: 1, pages: 0, limit: LIMIT })
})

const loading = computed(() => status.value === 'pending')
const result = computed(() => productsData.value ?? { items: [], total: 0, page: 1, pages: 0, limit: LIMIT })

const crumbs = computed(() => {
  const list: Array<{ label: string; to?: string }> = [
    { label: 'Home', to: '/' },
    { label: 'Categories', to: '/categories' }
  ]
  breadcrumb.value.forEach((b, i) => {
    list.push({ label: b.name, to: i < breadcrumb.value.length - 1 ? `/categories/${b.slug}` : undefined })
  })
  return list
})

function setSort(value: string) {
  const next: Record<string, string> = {}
  if (value !== 'featured') next.sort = value
  router.push({ path: `/categories/${slug.value}`, query: next })
}

function setPage(p: number) {
  const next: Record<string, string> = {}
  if (sort.value !== 'featured') next.sort = sort.value
  if (p > 1) next.page = String(p)
  router.push({ path: `/categories/${slug.value}`, query: next })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

const seoDescription = computed(
  () =>
    category.value?.description ||
    `Explore ${category.value?.name || 'products'} at Yomlinks — genuine products with warranty support and expert guidance.`
)
const schemaCrumbs = computed(() => [
  { name: 'Home', url: '/' },
  { name: 'Categories', url: '/categories' },
  ...breadcrumb.value.map((b) => ({ name: b.name, url: `/categories/${b.slug}` }))
])

const baseUrl = siteBaseUrl()

usePageSeo({
  title: () => category.value?.name || 'Category',
  description: seoDescription,
  path: () => `/categories/${slug.value}`,
  image: () => category.value?.image_url || '',
  pageType: 'CollectionPage',
  breadcrumbs: schemaCrumbs,
  mainEntity: () => {
    const start = (result.value.page - 1) * LIMIT
    return {
      '@type': 'ItemList',
      name: category.value?.name || 'Products',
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
  <div v-if="category">
    <PageHero
      eyebrow="Category"
      :title="category.name"
      :description="category.description || `Browse genuine ${category.name.toLowerCase()} with warranty support and expert guidance.`"
      :crumbs="crumbs"
      size="sm"
    >
      <div class="flex flex-wrap gap-2.5">
        <NuxtLink :to="`/shop?category=${category.slug}`" class="btn btn-white btn-sm">
          <DynamicIcon name="SlidersHorizontal" :size="15" /> Advanced filters
        </NuxtLink>
        <div class="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-slate-200">
          <span class="font-semibold text-white">{{ result.total }}</span>
          <span class="text-slate-400">item{{ result.total === 1 ? '' : 's' }}</span>
        </div>
      </div>
    </PageHero>

    <section class="container-x py-10 lg:py-12">
      <!-- Subcategories strip -->
      <div v-if="category.children?.length" class="mb-8">
        <h2 class="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">Explore subcategories</h2>
        <div class="mt-3 flex flex-wrap gap-2">
          <NuxtLink
            v-for="sub in category.children"
            :key="sub.id"
            :to="`/categories/${sub.slug}`"
            class="chip hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
          >
            <DynamicIcon :name="categoryIcon(sub.slug)" :size="15" class="text-slate-400" />
            <span>{{ sub.name }}</span>
            <span v-if="sub.product_count !== undefined" class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">{{ sub.product_count }}</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Sibling navigation if viewing a child category -->
      <div v-else-if="root && root.id !== category.id && root.children?.length" class="mb-8">
        <h2 class="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">More in {{ root.name }}</h2>
        <div class="mt-3 flex flex-wrap gap-2">
          <NuxtLink :to="`/categories/${root.slug}`" class="chip">All {{ root.name }}</NuxtLink>
          <NuxtLink
            v-for="sib in root.children"
            :key="sib.id"
            :to="`/categories/${sib.slug}`"
            class="chip"
            :class="sib.slug === category.slug ? 'chip-active' : ''"
          >
            {{ sib.name }}
          </NuxtLink>
        </div>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p class="text-sm text-muted">
          Showing <span class="font-semibold text-ink">{{ result.items.length }}</span> of {{ result.total }} products
        </p>
        <div class="flex items-center gap-2.5">
          <NuxtLink :to="`/shop?category=${category.slug}`" class="hidden text-sm font-medium text-brand hover:underline sm:inline">
            Filter by brand &amp; price
          </NuxtLink>
          <select class="select input-sm w-[185px]" aria-label="Sort products" :value="sort" @change="setSort(($event.target as HTMLSelectElement).value)">
            <option v-for="s in SORTS" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </div>
      </div>

      <!-- Skeletons -->
      <div v-if="loading && !result.items.length" class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div v-for="i in 8" :key="i" class="overflow-hidden rounded-2xl border border-line bg-white">
          <div class="skeleton aspect-square w-full rounded-none" />
          <div class="space-y-2.5 p-4">
            <div class="skeleton h-3 w-1/3" />
            <div class="skeleton h-4 w-4/5" />
            <div class="skeleton h-9 w-full" />
          </div>
        </div>
      </div>

      <!-- Grid -->
      <div v-else-if="result.items.length" class="relative mt-6">
        <div v-if="loading" class="pointer-events-none absolute inset-0 z-10 bg-white/60" aria-hidden="true" />
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <ProductCard v-for="(p, i) in result.items" :key="p.id" :product="p" :delay="(i % 4) * 50" />
        </div>
      </div>

      <!-- Empty -->
      <div v-else class="mt-6 rounded-2xl border border-line bg-white shadow-card">
        <EmptyState
          icon="Package"
          title="No products in this category yet"
          text="We are constantly restocking. Browse all products or ask our team to source what you need."
        >
          <div class="flex flex-wrap justify-center gap-2.5">
            <NuxtLink to="/shop" class="btn btn-primary">Browse all products</NuxtLink>
            <button type="button" class="btn btn-outline" @click="ui.openEnquiry({ type: 'quote', subject: `Request: ${category.name}` })">
              Request a quote
            </button>
          </div>
        </EmptyState>
      </div>

      <div v-if="result.total > 0" class="mt-10">
        <PaginationBar :page="result.page" :pages="result.pages" :total="result.total" @update:page="setPage" />
      </div>
    </section>
  </div>
</template>
