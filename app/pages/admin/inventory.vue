<script setup lang="ts">
definePageMeta({ layout: 'admin', permission: 'inventory:manage' })
useHead({ title: 'Inventory — Yomlinks Admin' })

interface InventoryProduct {
  id: string
  name: string
  sku: string
  price: number
  cost_price: number | null
  stock_quantity: number
  min_stock_level: number
  allow_backorders: boolean
  is_published: boolean
  image_url: string | null
  stock_status: 'in_stock' | 'low_stock' | 'out_of_stock'
}

interface InventoryMovement {
  id: string
  product_id: string
  product_name: string
  sku: string
  change: number
  reason: string
  note: string
  reference: string
  balance_after: number
  created_by: string | null
  created_by_name: string | null
  created_at: string
}

interface InventoryResponse {
  products: InventoryProduct[]
  movements: InventoryMovement[]
  summary: {
    total_units: number
    stock_value_cost: number
    stock_value_retail: number
    low_stock: number
    out_of_stock: number
  }
}

const toast = useToast()

const { query: q, set } = useAdminListQuery({
  filter: 'all',
  q: '',
  productId: ''
})

const apiQuery = computed(() => ({
  filter: q.value.filter !== 'all' ? q.value.filter : undefined,
  q: q.value.q.trim() || undefined,
  productId: q.value.productId || undefined
}))

const { data, status, refresh, error } = await useAsyncData('admin-inventory', () =>
  adminFetch<InventoryResponse>(`/api/admin/inventory${toQuery(apiQuery.value)}`), { watch: [apiQuery] })

const products = computed<InventoryProduct[]>(() => data.value?.products ?? [])
const movements = computed<InventoryMovement[]>(() => data.value?.movements ?? [])
const summary = computed(
  () => data.value?.summary ?? { total_units: 0, stock_value_cost: 0, stock_value_retail: 0, low_stock: 0, out_of_stock: 0 }
)
const loading = computed(() => status.value === 'pending')

/* Debounced search */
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

const FILTERS = [
  { value: 'all', label: 'All products' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' }
]

function setFilter(filter: string) {
  set({ filter })
}

function clearAll() {
  searchInput.value = ''
  set({ q: '', filter: 'all' })
}

function clearHistoryFilter() {
  set({ productId: '' })
}

function showHistory(p: InventoryProduct) {
  set({ productId: p.id }, { resetPage: false })
  if (import.meta.client) {
    nextTick(() => {
      document.getElementById('stock-movements')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
}

const historyProductName = computed(() => {
  if (!q.value.productId) return ''
  return movements.value[0]?.product_name || products.value.find((p) => p.id === q.value.productId)?.name || 'selected product'
})

function movementTone(reason: string, change: number): string {
  if (reason === 'order_placed' || reason === 'damage') return 'text-red-600'
  if (reason === 'order_cancelled' || reason === 'return' || reason === 'restock' || reason === 'initial') return 'text-emerald-600'
  return change >= 0 ? 'text-emerald-600' : 'text-red-600'
}

/* ---------- Adjust stock modal ---------- */
const adjustOpen = ref(false)
const saving = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')

interface AdjustOption {
  id: string
  name: string
  sku: string
  stock_quantity: number
}

const allOptions = ref<AdjustOption[]>([])
const optionsLoading = ref(false)

const form = reactive({
  product_id: '',
  mode: 'add' as 'add' | 'remove' | 'set',
  quantity: 1 as number,
  reason: 'restock',
  note: ''
})

const REASONS = [
  { value: 'restock', label: 'Stock received / restock' },
  { value: 'return', label: 'Customer return' },
  { value: 'damage', label: 'Damaged or lost stock' },
  { value: 'correction', label: 'Inventory count correction' },
  { value: 'transfer', label: 'Stock transfer' },
  { value: 'other', label: 'Other adjustment' }
]

const MODES = [
  { value: 'add', label: 'Add stock', icon: 'Plus' },
  { value: 'remove', label: 'Remove stock', icon: 'Minus' },
  { value: 'set', label: 'Set exact count', icon: 'SlidersHorizontal' }
]

/** Merge the full product list (loaded on demand) with the currently filtered list. */
const adjustOptions = computed<AdjustOption[]>(() => {
  const map = new Map<string, AdjustOption>()
  for (const p of allOptions.value) map.set(p.id, p)
  for (const p of products.value) map.set(p.id, { id: p.id, name: p.name, sku: p.sku, stock_quantity: p.stock_quantity })
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
})

const selectedOption = computed(() => adjustOptions.value.find((o) => o.id === form.product_id) ?? null)
const currentStock = computed(() => selectedOption.value?.stock_quantity ?? 0)

const newStockPreview = computed(() => {
  const qty = Number(form.quantity)
  if (!Number.isFinite(qty) || qty < 0) return null
  if (form.mode === 'add') return currentStock.value + qty
  if (form.mode === 'remove') return currentStock.value - qty
  return qty
})

const adjustHint = computed(() => {
  if (!selectedOption.value) return ''
  const next = newStockPreview.value
  if (next === null) return ''
  if (form.mode !== 'set' && Number(form.quantity) < 1) return 'Enter a quantity of at least 1.'
  if (form.mode === 'remove' && next < 0) return `Only ${currentStock.value} unit${currentStock.value === 1 ? '' : 's'} in stock — you can't remove ${form.quantity}.`
  if (next === currentStock.value) return `Stock would stay at ${currentStock.value} — nothing to adjust.`
  return ''
})

async function ensureAllOptions() {
  if (allOptions.value.length || optionsLoading.value) return
  optionsLoading.value = true
  try {
    const res = await adminFetch<{ items: Array<{ id: string; name: string; sku: string; stock_quantity: number }> }>(
      '/api/admin/products?limit=100&sort=name_asc'
    )
    allOptions.value = res.items.map((p) => ({ id: p.id, name: p.name, sku: p.sku, stock_quantity: p.stock_quantity }))
  } catch {
    // Fall back to the products already loaded on this page.
  } finally {
    optionsLoading.value = false
  }
}

function openAdjust(product?: InventoryProduct) {
  errors.value = {}
  formError.value = ''
  form.product_id = product?.id ?? products.value[0]?.id ?? ''
  form.mode = 'add'
  form.quantity = 1
  form.reason = product ? 'restock' : 'restock'
  form.note = ''
  adjustOpen.value = true
  ensureAllOptions()
}

function setMode(mode: 'add' | 'remove' | 'set') {
  form.mode = mode
  if (mode === 'set') {
    form.reason = 'correction'
    if (selectedOption.value) form.quantity = currentStock.value
  } else if (form.reason === 'correction') {
    form.reason = 'restock'
  }
}

watch(
  () => form.product_id,
  () => {
    if (form.mode === 'set' && selectedOption.value) form.quantity = currentStock.value
  }
)

async function submitAdjust() {
  if (saving.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  if (!form.product_id) fields.product_id = 'Select a product.'
  const qty = Number(form.quantity)
  if (!Number.isFinite(qty) || qty < 0) fields.quantity = 'Enter a valid quantity.'
  else if (form.mode !== 'set' && qty < 1) fields.quantity = 'Quantity must be at least 1.'
  else if (qty > 100000) fields.quantity = 'Quantity is too large.'
  else if (form.mode === 'remove' && qty > currentStock.value) fields.quantity = `Only ${currentStock.value} unit${currentStock.value === 1 ? '' : 's'} in stock.`
  else if (form.mode === 'set' && Math.round(qty) === currentStock.value) fields.quantity = `Stock is already ${currentStock.value}.`
  if (!REASONS.some((r) => r.value === form.reason)) fields.reason = 'Choose a reason.'
  if ((form.note || '').trim().length > 300) fields.note = 'Keep the note under 300 characters.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  saving.value = true
  try {
    const res = await adminFetch<{ ok: boolean; stock_quantity: number; message: string }>('/api/admin/inventory/adjust', {
      method: 'POST',
      body: {
        product_id: form.product_id,
        mode: form.mode,
        quantity: Math.round(qty),
        reason: form.reason,
        note: form.note.trim()
      }
    })
    toast.success('Stock adjusted', res.message || 'Inventory updated.')
    adjustOpen.value = false
    allOptions.value = []
    await refresh()
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Catalogue"
      title="Inventory"
      description="Live stock levels, low-stock alerts and a complete audit trail of every movement — orders, cancellations and manual adjustments."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openAdjust()">
          <DynamicIcon name="SlidersHorizontal" :size="15" /> Adjust stock
        </button>
      </template>
    </AdminPageHeader>

    <!-- Summary -->
    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Total units</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">{{ summary.total_units.toLocaleString('en-NG') }}</p>
        <p class="mt-0.5 text-xs text-muted">across all products</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Stock value (cost)</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ formatMoney(summary.stock_value_cost) }}</p>
        <p class="mt-0.5 text-xs text-muted">using cost prices</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Retail value</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ formatMoney(summary.stock_value_retail) }}</p>
        <p class="mt-0.5 text-xs text-muted">at selling prices</p>
      </div>
      <button
        type="button"
        class="admin-card px-4 py-3.5 text-left transition hover:border-amber-300 hover:shadow-sm"
        :class="q.filter === 'low' ? '!border-amber-400 ring-1 ring-amber-300' : ''"
        @click="setFilter(q.filter === 'low' ? 'all' : 'low')"
      >
        <p class="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-500" /> Low stock
        </p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-amber-600 tabular-nums">{{ summary.low_stock }}</p>
        <p class="mt-0.5 text-xs text-muted">at or below reorder level</p>
      </button>
      <button
        type="button"
        class="admin-card px-4 py-3.5 text-left transition hover:border-red-300 hover:shadow-sm"
        :class="q.filter === 'out' ? '!border-red-400 ring-1 ring-red-300' : ''"
        @click="setFilter(q.filter === 'out' ? 'all' : 'out')"
      >
        <p class="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <span class="h-1.5 w-1.5 rounded-full bg-red-500" /> Out of stock
        </p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-red-600 tabular-nums">{{ summary.out_of_stock }}</p>
        <p class="mt-0.5 text-xs text-muted">needs restocking</p>
      </button>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the inventory</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <template v-else>
      <!-- Filters -->
      <div class="admin-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div class="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter stock levels">
          <button
            v-for="f in FILTERS"
            :key="f.value"
            type="button"
            role="tab"
            :aria-selected="q.filter === f.value"
            class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-medium transition"
            :class="q.filter === f.value ? 'border-night bg-night text-white shadow-sm' : 'border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink'"
            @click="setFilter(f.value)"
          >
            {{ f.label }}
            <span
              v-if="f.value === 'low'"
              class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
              :class="q.filter === f.value ? 'bg-white/15 text-white' : 'bg-amber-50 text-amber-700'"
            >{{ summary.low_stock }}</span>
            <span
              v-if="f.value === 'out'"
              class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
              :class="q.filter === f.value ? 'bg-white/15 text-white' : 'bg-red-50 text-red-700'"
            >{{ summary.out_of_stock }}</span>
          </button>
        </div>
        <div class="relative w-full sm:w-72">
          <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            <DynamicIcon name="Search" :size="16" />
          </span>
          <input v-model="searchInput" type="search" class="input pl-10" placeholder="Search products or SKUs…" aria-label="Search inventory" />
        </div>
      </div>

      <!-- Products table -->
      <div class="admin-card mb-5 overflow-hidden">
        <div class="relative overflow-x-auto">
          <div v-if="loading" class="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-100">
            <div class="h-full w-1/3 animate-pulse rounded-full bg-brand" />
          </div>
          <table class="w-full min-w-[900px]">
            <thead class="border-b border-line bg-surface">
              <tr>
                <th class="admin-th">Product</th>
                <th class="admin-th">Status</th>
                <th class="admin-th text-right">Price</th>
                <th class="admin-th text-right">Cost</th>
                <th class="admin-th text-center">In stock</th>
                <th class="admin-th text-center">Reorder at</th>
                <th class="admin-th">Stock level</th>
                <th class="admin-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody v-if="products.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
              <tr v-for="p in products" :key="p.id" class="align-middle transition hover:bg-slate-50/70" :class="q.productId === p.id ? 'bg-blue-50/50' : ''">
                <td class="admin-td">
                  <div class="flex items-center gap-3">
                    <img :src="p.image_url || '/images/categories/computers.svg'" alt="" class="h-11 w-11 shrink-0 rounded-lg border border-line bg-white object-cover" />
                    <div class="min-w-0">
                      <NuxtLink :to="`/admin/products/${p.id}`" class="line-clamp-1 max-w-[280px] font-semibold text-ink hover:text-brand">{{ p.name }}</NuxtLink>
                      <p class="mt-0.5 font-mono text-xs text-slate-500">{{ p.sku }}</p>
                    </div>
                  </div>
                </td>
                <td class="admin-td">
                  <span class="badge" :class="p.is_published ? 'badge-green' : 'badge-slate'">{{ p.is_published ? 'Published' : 'Draft' }}</span>
                </td>
                <td class="admin-td text-right whitespace-nowrap tabular-nums">{{ formatMoney(p.price) }}</td>
                <td class="admin-td text-right whitespace-nowrap tabular-nums">
                  <template v-if="p.cost_price !== null && p.cost_price !== undefined">{{ formatMoney(p.cost_price) }}</template>
                  <span v-else class="text-slate-400">—</span>
                </td>
                <td class="admin-td text-center">
                  <span class="text-base font-bold tabular-nums" :class="p.stock_status === 'out_of_stock' ? 'text-red-600' : p.stock_status === 'low_stock' ? 'text-amber-600' : 'text-ink'">
                    {{ p.stock_quantity }}
                  </span>
                  <span v-if="p.allow_backorders" class="mt-0.5 block text-[10px] whitespace-nowrap text-slate-400">backorders on</span>
                </td>
                <td class="admin-td text-center tabular-nums">{{ p.min_stock_level }}</td>
                <td class="admin-td">
                  <span class="badge" :class="stockBadgeClass(p.stock_quantity, p.min_stock_level)">{{ stockLabel(p.stock_quantity, p.min_stock_level) }}</span>
                  <div class="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                    <div
                      class="h-full rounded-full"
                      :class="p.stock_status === 'out_of_stock' ? 'bg-red-500' : p.stock_status === 'low_stock' ? 'bg-amber-500' : 'bg-emerald-500'"
                      :style="{ width: `${Math.min(100, Math.max(p.stock_quantity > 0 ? 6 : 0, (p.stock_quantity / Math.max(p.min_stock_level * 3, 1)) * 100))}%` }"
                    />
                  </div>
                </td>
                <td class="admin-td">
                  <div class="flex items-center justify-end gap-1.5">
                    <button type="button" class="btn btn-outline btn-sm" @click="openAdjust(p)">
                      <DynamicIcon name="SlidersHorizontal" :size="13" /> Adjust
                    </button>
                    <button
                      type="button"
                      class="btn-icon h-8 w-8 rounded-lg"
                      :class="q.productId === p.id ? 'bg-brand-soft text-brand' : ''"
                      title="View stock movements"
                      :aria-label="`View stock movements for ${p.name}`"
                      @click="showHistory(p)"
                    >
                      <DynamicIcon name="History" :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Empty -->
          <div v-if="!loading && !products.length" class="flex flex-col items-center px-6 py-14 text-center">
            <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <DynamicIcon :name="q.filter === 'out' ? 'CheckCircle2' : q.q || q.filter === 'low' ? 'Package' : 'Warehouse'" :size="24" />
            </span>
            <template v-if="q.filter === 'out'">
              <h3 class="mt-4 text-base font-semibold text-ink">Nothing is out of stock</h3>
              <p class="mt-1.5 max-w-sm text-sm text-muted">Every product has at least one unit available. Check back later or view all products.</p>
            </template>
            <template v-else-if="q.filter === 'low'">
              <h3 class="mt-4 text-base font-semibold text-ink">No products are running low{{ q.q ? ' for that search' : '' }}</h3>
              <p class="mt-1.5 max-w-sm text-sm text-muted">All stocked products are above their reorder level.</p>
            </template>
            <template v-else-if="q.q">
              <h3 class="mt-4 text-base font-semibold text-ink">No products match “{{ q.q }}”</h3>
              <p class="mt-1.5 max-w-sm text-sm text-muted">Try a different product name or SKU.</p>
            </template>
            <template v-else>
              <h3 class="mt-4 text-base font-semibold text-ink">No products yet</h3>
              <p class="mt-1.5 max-w-sm text-sm text-muted">Add products to the catalogue to start tracking their stock levels here.</p>
              <NuxtLink to="/admin/products/new" class="btn btn-primary mt-5"><DynamicIcon name="Plus" :size="16" /> Add product</NuxtLink>
            </template>
            <button v-if="q.q || (q.filter !== 'all' && q.filter !== 'out')" type="button" class="btn btn-outline mt-5" @click="clearAll">
              <DynamicIcon name="RotateCcw" :size="15" /> Clear filters
            </button>
          </div>
        </div>
        <div v-if="products.length" class="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-3 text-xs text-slate-500 sm:px-5">
          <span>Showing <span class="font-semibold text-slate-700">{{ products.length }}</span> product{{ products.length === 1 ? '' : 's' }}</span>
          <button v-if="q.q || q.filter !== 'all'" type="button" class="btn btn-ghost btn-sm" @click="clearAll"><DynamicIcon name="X" :size="13" /> Clear filters</button>
        </div>
      </div>

      <!-- Movements -->
      <section id="stock-movements" class="admin-card scroll-mt-24 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p class="eyebrow !text-[10px]">Audit trail</p>
            <h3 class="mt-0.5 text-base font-semibold text-ink">Stock movements</h3>
            <p class="mt-1 text-xs text-muted">The 60 most recent changes, newest first.</p>
          </div>
          <div v-if="q.productId" class="flex items-center gap-2 rounded-full border border-blue-200 bg-brand-soft py-1 pr-1 pl-3 text-xs font-medium text-blue-800">
            <DynamicIcon name="ListFilter" :size="13" />
            <span class="max-w-[220px] truncate">History for {{ historyProductName }}</span>
            <button
              type="button"
              class="grid h-6 w-6 place-items-center rounded-full text-blue-700 transition hover:bg-blue-200/70"
              aria-label="Clear product history filter"
              @click="clearHistoryFilter"
            >
              <DynamicIcon name="X" :size="13" />
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[860px]">
            <thead class="border-b border-line bg-surface">
              <tr>
                <th class="admin-th">When</th>
                <th class="admin-th">Product</th>
                <th class="admin-th text-center">Change</th>
                <th class="admin-th">Reason</th>
                <th class="admin-th">Note</th>
                <th class="admin-th text-center">Balance after</th>
                <th class="admin-th">By</th>
              </tr>
            </thead>
            <tbody v-if="movements.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
              <tr v-for="m in movements" :key="m.id" class="align-top">
                <td class="admin-td whitespace-nowrap">
                  <p class="text-[13px] text-slate-700">{{ formatDate(m.created_at) }}</p>
                  <p class="text-[11px] text-slate-400">{{ formatTime(m.created_at) }}</p>
                </td>
                <td class="admin-td">
                  <NuxtLink :to="`/admin/products/${m.product_id}`" class="line-clamp-1 max-w-[220px] font-medium text-ink hover:text-brand">{{ m.product_name }}</NuxtLink>
                  <p class="font-mono text-[11px] text-slate-400">{{ m.sku }}</p>
                </td>
                <td class="admin-td text-center">
                  <span class="text-sm font-bold tabular-nums" :class="movementTone(m.reason, m.change)">
                    {{ m.change > 0 ? '+' : '' }}{{ m.change }}
                  </span>
                </td>
                <td class="admin-td">
                  <span class="badge" :class="m.reason === 'order_placed' || m.reason === 'damage' ? 'badge-red' : m.reason === 'order_cancelled' || m.reason === 'return' || m.reason === 'restock' ? 'badge-green' : 'badge-slate'">
                    {{ movementReasonLabel(m.reason) }}
                  </span>
                </td>
                <td class="admin-td max-w-[260px]">
                  <p class="line-clamp-2 text-xs leading-relaxed text-slate-600">{{ m.note || '—' }}</p>
                  <p v-if="m.reference && m.reference !== 'MANUAL'" class="mt-0.5 font-mono text-[10px] text-slate-400">{{ m.reference }}</p>
                </td>
                <td class="admin-td text-center font-semibold tabular-nums">{{ m.balance_after }}</td>
                <td class="admin-td text-[13px] whitespace-nowrap text-slate-500">{{ m.created_by_name || 'System' }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="!loading && !movements.length" class="flex flex-col items-center px-6 py-12 text-center">
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400"><DynamicIcon name="History" :size="21" /></span>
            <h4 class="mt-3 text-sm font-semibold text-ink">No stock movements recorded{{ q.productId ? ' for this product' : '' }}</h4>
            <p class="mt-1 max-w-sm text-xs text-muted">Adjustments, orders and cancellations will be logged here automatically.</p>
            <button v-if="q.productId" type="button" class="btn btn-outline btn-sm mt-4" @click="clearHistoryFilter">Show all movements</button>
          </div>
        </div>
      </section>
    </template>

    <!-- Adjust modal -->
    <AppModal v-model="adjustOpen" title="Adjust stock" description="Record a manual stock change. Every adjustment is logged with your name and a reason." size="lg" :persistent="saving">
      <form id="inventory-adjust-form" class="space-y-4" novalidate @submit.prevent="submitAdjust">
        <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
          <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <div>
          <label class="label" for="adj-product">Product <span class="text-danger">*</span></label>
          <select id="adj-product" v-model="form.product_id" class="select" :class="errors.product_id ? 'input-invalid' : ''">
            <option value="" disabled>{{ optionsLoading ? 'Loading products…' : 'Select a product…' }}</option>
            <option v-for="o in adjustOptions" :key="o.id" :value="o.id">{{ o.name }} — {{ o.sku }} ({{ o.stock_quantity }} in stock)</option>
          </select>
          <p v-if="errors.product_id" class="field-error">{{ errors.product_id }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Tip: use the Adjust button on a product row to pre-select it.</p>
        </div>

        <!-- Current stock + preview -->
        <div v-if="selectedOption" class="grid grid-cols-3 items-center gap-2 rounded-xl border border-line bg-surface p-3.5 text-center">
          <div>
            <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Current</p>
            <p class="mt-0.5 text-2xl font-semibold text-ink tabular-nums">{{ currentStock }}</p>
          </div>
          <div class="text-slate-400">
            <DynamicIcon name="ArrowRight" :size="18" class="mx-auto" />
            <p class="mt-1 text-[11px] font-medium text-slate-500">New level</p>
          </div>
          <div>
            <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">After adjustment</p>
            <p
              class="mt-0.5 text-2xl font-semibold tabular-nums"
              :class="newStockPreview === null || newStockPreview < 0 ? 'text-red-500' : newStockPreview === 0 ? 'text-red-600' : newStockPreview < selectedOption.stock_quantity ? 'text-amber-600' : 'text-emerald-600'"
            >
              {{ newStockPreview === null ? '—' : newStockPreview }}
            </p>
          </div>
        </div>

        <fieldset>
          <legend class="label">Adjustment type</legend>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="m in MODES"
              :key="m.value"
              type="button"
              class="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition"
              :class="form.mode === m.value ? 'border-brand bg-brand-soft text-brand ring-1 ring-brand' : 'border-line bg-white text-slate-600 hover:border-slate-300'"
              :aria-pressed="form.mode === m.value"
              @click="setMode(m.value as 'add' | 'remove' | 'set')"
            >
              <DynamicIcon :name="m.icon" :size="14" /> {{ m.label }}
            </button>
          </div>
          <p v-if="errors.mode" class="field-error">{{ errors.mode }}</p>
        </fieldset>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="adj-qty">
              {{ form.mode === 'set' ? 'New stock count' : form.mode === 'add' ? 'Units to add' : 'Units to remove' }} <span class="text-danger">*</span>
            </label>
            <input id="adj-qty" v-model.number="form.quantity" type="number" min="0" step="1" class="input" :class="errors.quantity ? 'input-invalid' : ''" inputmode="numeric" />
            <p v-if="errors.quantity" class="field-error">{{ errors.quantity }}</p>
            <p v-else-if="adjustHint" class="mt-1.5 text-xs font-medium text-amber-700">{{ adjustHint }}</p>
          </div>
          <div>
            <label class="label" for="adj-reason">Reason <span class="text-danger">*</span></label>
            <select id="adj-reason" v-model="form.reason" class="select" :class="errors.reason ? 'input-invalid' : ''">
              <option v-for="r in REASONS" :key="r.value" :value="r.value">{{ r.label }}</option>
            </select>
            <p v-if="errors.reason" class="field-error">{{ errors.reason }}</p>
          </div>
        </div>

        <div>
          <label class="label" for="adj-note">Note <span class="font-normal text-slate-400">(optional)</span></label>
          <textarea
            id="adj-note"
            v-model="form.note"
            class="textarea !min-h-[76px]"
            :class="errors.note ? 'input-invalid' : ''"
            maxlength="300"
            placeholder="e.g. Supplier delivery INV-2041, 10 units received."
          />
          <p v-if="errors.note" class="field-error">{{ errors.note }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Stored on the movement record so the change can be explained later.</p>
        </div>
      </form>

      <template #footer>
        <button type="button" class="btn btn-outline" :disabled="saving" @click="adjustOpen = false">Cancel</button>
        <button type="submit" form="inventory-adjust-form" class="btn btn-primary" :disabled="saving || !!adjustHint">
          <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
          {{ saving ? 'Saving…' : 'Apply adjustment' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
