<script setup lang="ts">
import type { Brand, Category, Product, ProductListResult } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'products:manage' })
useHead({ title: 'Products — Yomlinks Admin' })

interface CategoryFlat {
  id: string
  parent_id: string | null
  name: string
  is_active: boolean
}
interface CategoryResponse {
  categories: Category[]
  flat: CategoryFlat[]
}
interface BrandResponse {
  brands: Brand[]
}

const router = useRouter()
const toast = useToast()

const { query: q, set } = useAdminListQuery({
  q: '',
  status: 'all',
  stock: 'all',
  category: '',
  brand: '',
  sort: 'newest',
  page: '1'
})

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'featured', label: 'Featured' }
]
const STOCK_OPTIONS = [
  { value: 'all', label: 'Any stock level' },
  { value: 'in', label: 'In stock' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' }
]
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'stock_asc', label: 'Stock: low to high' },
  { value: 'stock_desc', label: 'Stock: high to low' }
]
const PAGE_SIZE = 10

/* Filter option data */
const { data: options } = await useAsyncData('admin-product-options', async () => {
  const [cats, brands] = await Promise.all([
    adminFetch<CategoryResponse>('/api/admin/categories'),
    adminFetch<BrandResponse>('/api/admin/brands')
  ])
  return { flat: cats.flat, brands: brands.brands }
})

const categoryOptions = computed(() => {
  const flat = options.value?.flat ?? []
  const byParent = new Map<string, CategoryFlat[]>()
  for (const c of flat) {
    const key = c.parent_id || ''
    const list = byParent.get(key)
    if (list) list.push(c)
    else byParent.set(key, [c])
  }
  const out: Array<{ id: string; label: string }> = []
  const walk = (parent: string, depth: number) => {
    for (const c of byParent.get(parent) ?? []) {
      out.push({ id: c.id, label: `${'— '.repeat(depth)}${c.name}${c.is_active ? '' : ' (hidden)'}` })
      if (depth < 3) walk(c.id, depth + 1)
    }
  }
  walk('', 0)
  return out
})
const brandOptions = computed(() => [...(options.value?.brands ?? [])].sort((a, b) => a.name.localeCompare(b.name)))

/* List query */
const page = computed(() => Math.max(1, parseInt(q.value.page || '1', 10) || 1))
const apiQuery = computed(() => ({
  q: q.value.q.trim() || undefined,
  status: q.value.status !== 'all' ? q.value.status : undefined,
  stock: q.value.stock !== 'all' ? q.value.stock : undefined,
  category: q.value.category || undefined,
  brand: q.value.brand || undefined,
  sort: q.value.sort,
  page: page.value,
  limit: PAGE_SIZE
}))

const { data, status, refresh, error } = await useAsyncData('admin-products', () =>
  adminFetch<ProductListResult>(`/api/admin/products${toQuery(apiQuery.value)}`)
  , { watch: [apiQuery] })

const result = computed<ProductListResult>(() => data.value ?? { items: [], total: 0, page: 1, pages: 0, limit: PAGE_SIZE })
const loading = computed(() => status.value === 'pending')

/* Search box (debounced sync with URL) */
const searchInput = ref(q.value.q)
let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(searchInput, (v) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    if ((v || '').trim() !== q.value.q) set({ q: (v || '').trim() })
  }, 350)
})
watch(
  () => q.value.q,
  (v) => {
    if (v !== (searchInput.value || '').trim()) searchInput.value = v
  }
)
onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

const hasFilters = computed(
  () => !!(q.value.q || q.value.status !== 'all' || q.value.stock !== 'all' || q.value.category || q.value.brand || q.value.sort !== 'newest')
)

function clearFilters() {
  searchInput.value = ''
  router.push({ path: '/admin/products' })
}

/* Selection */
const selected = ref<string[]>([])
const allChecked = computed(() => result.value.items.length > 0 && result.value.items.every((p) => selected.value.includes(p.id)))
const someChecked = computed(() => selected.value.length > 0 && !allChecked.value)

watch(
  () => result.value.items,
  (items) => {
    const ids = new Set(items.map((i) => i.id))
    selected.value = selected.value.filter((id) => ids.has(id))
  }
)

function toggleAll() {
  selected.value = allChecked.value ? [] : result.value.items.map((p) => p.id)
}
function toggleOne(id: string) {
  selected.value = selected.value.includes(id) ? selected.value.filter((x) => x !== id) : [...selected.value, id]
}

/* Actions */
type BulkAction = 'publish' | 'unpublish' | 'feature' | 'unfeature' | 'delete'
const bulkBusy = ref<BulkAction | ''>('')
const rowBusy = ref('')

const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  confirmLabel: 'Delete',
  loading: false,
  action: null as null | (() => Promise<void>)
})

function askConfirm(opts: { title: string; message: string; confirmLabel?: string; action: () => Promise<void> }) {
  confirmState.title = opts.title
  confirmState.message = opts.message
  confirmState.confirmLabel = opts.confirmLabel || 'Delete'
  confirmState.action = opts.action
  confirmState.open = true
}

async function runConfirm() {
  if (!confirmState.action) return
  confirmState.loading = true
  try {
    await confirmState.action()
    confirmState.open = false
  } catch (err) {
    toast.error('Action failed', apiError(err).message)
  } finally {
    confirmState.loading = false
    confirmState.action = null
  }
}

async function duplicateProduct(p: Product) {
  if (rowBusy.value) return
  rowBusy.value = p.id
  try {
    const res = await adminFetch<{ ok: boolean; id: string; message: string }>(`/api/admin/products/${p.id}/duplicate`, { method: 'POST' })
    toast.success('Product duplicated', res.message || 'A draft copy was created.')
    await refresh()
  } catch (err) {
    toast.error('Could not duplicate product', apiError(err).message)
  } finally {
    rowBusy.value = ''
  }
}

function deleteProduct(p: Product) {
  askConfirm({
    title: 'Delete this product?',
    message: `“${p.name}” and its images, specifications and highlights will be permanently removed. This cannot be undone. If it has been sold before, consider unpublishing it instead.`,
    confirmLabel: 'Delete product',
    action: async () => {
      const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/products/${p.id}`, { method: 'DELETE' })
      toast.success('Product deleted', res.message || 'The product was removed.')
      selected.value = selected.value.filter((id) => id !== p.id)
      await refresh()
    }
  })
}

async function runBulk(action: BulkAction) {
  if (!selected.value.length || bulkBusy.value) return
  if (action === 'delete') {
    askConfirm({
      title: `Delete ${selected.value.length} product${selected.value.length === 1 ? '' : 's'}?`,
      message: 'The selected products and all of their images, specifications and highlights will be permanently removed. This cannot be undone.',
      confirmLabel: `Delete ${selected.value.length} product${selected.value.length === 1 ? '' : 's'}`,
      action: async () => {
        const res = await adminFetch<{ ok: boolean; affected: number; message: string }>('/api/admin/products/bulk', {
          method: 'POST',
          body: { action: 'delete', ids: selected.value }
        })
        toast.success('Products deleted', res.message || `${res.affected} products removed.`)
        selected.value = []
        await refresh()
      }
    })
    return
  }
  bulkBusy.value = action
  try {
    const ids = [...selected.value]
    const res = await adminFetch<{ ok: boolean; affected: number; message: string }>('/api/admin/products/bulk', {
      method: 'POST',
      body: { action, ids }
    })
    toast.success('Products updated', res.message || `${res.affected} products updated.`)
    selected.value = []
    await refresh()
  } catch (err) {
    toast.error('Bulk action failed', apiError(err).message)
  } finally {
    bulkBusy.value = ''
  }
}

function setPage(p: number) {
  set({ page: p > 1 ? p : undefined }, { resetPage: false })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Catalogue"
      title="Products"
      description="Create, edit and organise everything you sell. Drafts stay hidden from customers until you publish them."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <NuxtLink to="/admin/products/new" class="btn btn-primary btn-sm">
          <DynamicIcon name="Plus" :size="15" /> Add product
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Filters -->
    <div class="admin-card mb-4 p-4">
      <div class="grid gap-3 lg:grid-cols-12">
        <div class="relative lg:col-span-4">
          <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            <DynamicIcon name="Search" :size="16" />
          </span>
          <input
            v-model="searchInput"
            type="search"
            class="input pl-10"
            placeholder="Search by name, SKU, model, brand or category…"
            aria-label="Search products"
          />
        </div>
        <div class="lg:col-span-2">
          <select class="select" :value="q.status" aria-label="Filter by status" @change="set({ status: ($event.target as HTMLSelectElement).value })">
            <option v-for="o in STATUS_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </div>
        <div class="lg:col-span-2">
          <select class="select" :value="q.stock" aria-label="Filter by stock" @change="set({ stock: ($event.target as HTMLSelectElement).value })">
            <option v-for="o in STOCK_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </div>
        <div class="lg:col-span-2">
          <select class="select" :value="q.category" aria-label="Filter by category" @change="set({ category: ($event.target as HTMLSelectElement).value })">
            <option value="">All categories</option>
            <option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ c.label }}</option>
          </select>
        </div>
        <div class="lg:col-span-2">
          <select class="select" :value="q.brand" aria-label="Filter by brand" @change="set({ brand: ($event.target as HTMLSelectElement).value })">
            <option value="">All brands</option>
            <option v-for="b in brandOptions" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>
      </div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p class="text-xs text-muted">
          <span class="font-semibold text-slate-700">{{ result.total }}</span> product{{ result.total === 1 ? '' : 's' }}
          <template v-if="hasFilters"> match your filters</template>
          <template v-if="result.pages > 1"> · page {{ result.page }} of {{ result.pages }}</template>
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <select
            class="select input-sm w-auto"
            :value="q.sort"
            aria-label="Sort products"
            @change="set({ sort: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="o in SORT_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <button v-if="hasFilters" type="button" class="btn btn-ghost btn-sm" @click="clearFilters">
            <DynamicIcon name="X" :size="14" /> Clear filters
          </button>
        </div>
      </div>
    </div>

    <!-- Bulk action bar -->
    <Transition name="drop">
      <div
        v-if="selected.length"
        class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-brand-soft px-4 py-3"
      >
        <p class="text-sm font-semibold text-blue-900">
          {{ selected.length }} product{{ selected.length === 1 ? '' : 's' }} selected
          <button type="button" class="ml-2 text-xs font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900" @click="selected = []">
            clear selection
          </button>
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn btn-outline btn-sm" :disabled="!!bulkBusy" @click="runBulk('publish')">
            <DynamicIcon name="Eye" :size="14" /> Publish
          </button>
          <button type="button" class="btn btn-outline btn-sm" :disabled="!!bulkBusy" @click="runBulk('unpublish')">
            <DynamicIcon name="EyeOff" :size="14" /> Unpublish
          </button>
          <button type="button" class="btn btn-outline btn-sm" :disabled="!!bulkBusy" @click="runBulk('feature')">
            <DynamicIcon name="Star" :size="14" /> Feature
          </button>
          <button type="button" class="btn btn-outline btn-sm" :disabled="!!bulkBusy" @click="runBulk('unfeature')">
            <DynamicIcon name="Star" :size="14" /> Unfeature
          </button>
          <button
            type="button"
            class="btn btn-sm border border-red-200 bg-white text-red-600 hover:bg-red-50"
            :disabled="!!bulkBusy"
            @click="runBulk('delete')"
          >
            <DynamicIcon name="Trash2" :size="14" /> Delete
          </button>
        </div>
      </div>
    </Transition>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load your products</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()">
        <DynamicIcon name="RefreshCw" :size="16" /> Try again
      </button>
    </div>

    <!-- Table -->
    <div v-else class="admin-card overflow-hidden">
      <div class="relative overflow-x-auto">
        <div v-if="loading" class="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-100">
          <div class="h-full w-1/3 animate-pulse rounded-full bg-brand" />
        </div>
        <table class="w-full min-w-[860px]">
          <thead class="border-b border-line bg-surface">
            <tr>
              <th class="admin-th w-10 pr-0">
                <input
                  type="checkbox"
                  class="checkbox"
                  :checked="allChecked"
                  :indeterminate.prop="someChecked"
                  aria-label="Select all products on this page"
                  @change="toggleAll"
                />
              </th>
              <th class="admin-th">Product</th>
              <th class="admin-th">Category</th>
              <th class="admin-th">Price</th>
              <th class="admin-th">Stock</th>
              <th class="admin-th">Status</th>
              <th class="admin-th text-right">Actions</th>
            </tr>
          </thead>

          <tbody v-if="result.items.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
            <tr v-for="p in result.items" :key="p.id" class="align-middle transition hover:bg-slate-50/70" :class="selected.includes(p.id) ? 'bg-blue-50/50' : ''">
              <td class="admin-td pr-0">
                <input
                  type="checkbox"
                  class="checkbox"
                  :checked="selected.includes(p.id)"
                  :aria-label="`Select ${p.name}`"
                  @change="toggleOne(p.id)"
                />
              </td>
              <td class="admin-td">
                <div class="flex items-center gap-3">
                  <img
                    :src="p.primary_image || p.images?.[0]?.url || '/images/categories/computers.svg'"
                    alt=""
                    class="h-11 w-11 shrink-0 rounded-lg border border-line bg-white object-cover"
                  />
                  <div class="min-w-0">
                    <NuxtLink :to="`/admin/products/${p.id}`" class="line-clamp-1 font-semibold text-ink hover:text-brand">
                      {{ p.name }}
                    </NuxtLink>
                    <p class="mt-0.5 text-xs text-slate-500">
                      <span class="font-mono">{{ p.sku }}</span>
                      <template v-if="p.brand_name"> · {{ p.brand_name }}</template>
                    </p>
                  </div>
                </div>
              </td>
              <td class="admin-td max-w-[150px] truncate text-[13px]">{{ p.category_name || '—' }}</td>
              <td class="admin-td whitespace-nowrap">
                <span class="font-semibold text-ink">{{ formatMoney(p.price) }}</span>
                <span v-if="p.previous_price && p.previous_price > p.price" class="block text-[11px] text-slate-400 line-through">
                  {{ formatMoney(p.previous_price) }}
                </span>
              </td>
              <td class="admin-td whitespace-nowrap">
                <span class="badge" :class="stockBadgeClass(p.stock_quantity, p.min_stock_level)">{{ p.stock_quantity }} in stock</span>
                <span v-if="p.allow_backorders" class="mt-1 block text-[11px] text-slate-400">Backorders allowed</span>
              </td>
              <td class="admin-td">
                <div class="flex flex-wrap gap-1">
                  <span class="badge" :class="p.is_published ? 'badge-green' : 'badge-slate'">{{ p.is_published ? 'Published' : 'Draft' }}</span>
                  <span v-if="p.is_featured" class="badge badge-blue">Featured</span>
                  <span v-if="p.is_best_seller" class="badge badge-dark">Best seller</span>
                  <span v-if="p.is_new_arrival" class="badge badge-cyan">New</span>
                </div>
              </td>
              <td class="admin-td">
                <div class="flex items-center justify-end gap-1">
                  <NuxtLink :to="`/admin/products/${p.id}`" class="btn-icon h-8 w-8 rounded-lg" title="Edit product" :aria-label="`Edit ${p.name}`">
                    <DynamicIcon name="Pencil" :size="15" />
                  </NuxtLink>
                  <button
                    type="button"
                    class="btn-icon h-8 w-8 rounded-lg"
                    :disabled="rowBusy === p.id"
                    title="Duplicate as draft"
                    :aria-label="`Duplicate ${p.name}`"
                    @click="duplicateProduct(p)"
                  >
                    <DynamicIcon :name="rowBusy === p.id ? 'LoaderCircle' : 'Copy'" :size="15" :class="rowBusy === p.id ? 'animate-spin' : ''" />
                  </button>
                  <a
                    v-if="p.is_published"
                    :href="`/products/${p.slug}`"
                    target="_blank"
                    rel="noopener"
                    class="btn-icon h-8 w-8 rounded-lg"
                    title="View in storefront"
                    :aria-label="`View ${p.name} in storefront`"
                  >
                    <DynamicIcon name="ExternalLink" :size="15" />
                  </a>
                  <button
                    type="button"
                    class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
                    title="Delete product"
                    :aria-label="`Delete ${p.name}`"
                    @click="deleteProduct(p)"
                  >
                    <DynamicIcon name="Trash2" :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty states -->
        <div v-if="!loading && !result.items.length" class="flex flex-col items-center px-6 py-14 text-center">
          <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <DynamicIcon :name="hasFilters ? 'Search' : 'Package'" :size="24" />
          </span>
          <template v-if="hasFilters">
            <h3 class="mt-4 text-base font-semibold text-ink">No products match those filters</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Try a different search term or clear the filters to see the full catalogue.</p>
            <button type="button" class="btn btn-outline mt-5" @click="clearFilters">
              <DynamicIcon name="RotateCcw" :size="15" /> Clear filters
            </button>
          </template>
          <template v-else>
            <h3 class="mt-4 text-base font-semibold text-ink">Your catalogue is empty</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Add your first product to start selling on the storefront.</p>
            <NuxtLink to="/admin/products/new" class="btn btn-primary mt-5">
              <DynamicIcon name="Plus" :size="16" /> Add your first product
            </NuxtLink>
          </template>
        </div>
      </div>

      <div v-if="result.items.length" class="border-t border-line px-4 py-4 sm:px-5">
        <PaginationBar :page="result.page" :pages="result.pages" :total="result.total" @update:page="setPage" />
      </div>
    </div>

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-label="confirmState.confirmLabel"
      :loading="confirmState.loading"
      @confirm="runConfirm"
    />
  </div>
</template>
