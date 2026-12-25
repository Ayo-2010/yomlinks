<script setup lang="ts">
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus
} from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'orders:manage' })
useHead({ title: 'Orders — Yomlinks Admin' })

interface OrderListResult {
  items: Order[]
  total: number
  page: number
  pages: number
  limit: number
  counts: Record<string, number>
}

const router = useRouter()
const PAGE_SIZE = 10

const { query: q, set } = useAdminListQuery({
  q: '',
  status: 'all',
  payment: 'all',
  page: '1'
})

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded'
}

const page = computed(() => Math.max(1, parseInt(q.value.page || '1', 10) || 1))
const apiQuery = computed(() => ({
  q: q.value.q.trim() || undefined,
  status: q.value.status !== 'all' ? q.value.status : undefined,
  payment: q.value.payment !== 'all' ? q.value.payment : undefined,
  page: page.value,
  limit: PAGE_SIZE
}))

const { data, status, refresh, error } = await useAsyncData('admin-orders', () =>
  adminFetch<OrderListResult>(`/api/admin/orders${toQuery(apiQuery.value)}`), { watch: [apiQuery] })

const result = computed<OrderListResult>(() => data.value ?? { items: [], total: 0, page: 1, pages: 0, limit: PAGE_SIZE, counts: { all: 0 } })
const loading = computed(() => status.value === 'pending')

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

const tabs = computed(() => [
  { value: 'all', label: 'All orders', count: result.value.counts.all ?? 0 },
  ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s], count: result.value.counts[s] ?? 0 }))
])

const hasFilters = computed(() => !!(q.value.q || q.value.status !== 'all' || q.value.payment !== 'all'))

function clearFilters() {
  searchInput.value = ''
  router.push({ path: '/admin/orders' })
}

function setPage(p: number) {
  set({ page: p > 1 ? p : undefined }, { resetPage: false })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function itemCount(o: Order): number {
  return (o.items ?? []).reduce((sum, i) => sum + i.quantity, 0)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Sales"
      title="Orders"
      description="Online and assisted orders placed through the storefront. Confirm payments, move orders through fulfilment and print receipts for customers."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
      </template>
    </AdminPageHeader>

    <!-- Status tabs -->
    <div class="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter orders by status">
      <button
        v-for="t in tabs"
        :key="t.value"
        type="button"
        role="tab"
        :aria-selected="q.status === t.value"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-medium whitespace-nowrap transition"
        :class="
          q.status === t.value
            ? 'border-night bg-night text-white shadow-sm'
            : 'border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink'
        "
        @click="set({ status: t.value })"
      >
        {{ t.label }}
        <span
          class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
          :class="q.status === t.value ? 'bg-white/15 text-white' : t.count > 0 ? 'bg-slate-100 text-slate-600' : 'bg-slate-50 text-slate-400'"
        >{{ t.count }}</span>
      </button>
    </div>

    <!-- Search & payment filter -->
    <div class="admin-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div class="relative w-full sm:max-w-md">
        <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
          <DynamicIcon name="Search" :size="16" />
        </span>
        <input
          v-model="searchInput"
          type="search"
          class="input pl-10"
          placeholder="Search order number, customer name, email or phone…"
          aria-label="Search orders"
        />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <select class="select input-sm w-auto" :value="q.payment" aria-label="Filter by payment status" @change="set({ payment: ($event.target as HTMLSelectElement).value })">
          <option value="all">Any payment status</option>
          <option v-for="s in PAYMENT_STATUSES" :key="s" :value="s">{{ PAYMENT_LABELS[s] }}</option>
        </select>
        <button v-if="hasFilters" type="button" class="btn btn-ghost btn-sm" @click="clearFilters">
          <DynamicIcon name="X" :size="14" /> Clear filters
        </button>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the orders</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- Table -->
    <div v-else class="admin-card overflow-hidden">
      <div class="relative overflow-x-auto">
        <div v-if="loading" class="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-100">
          <div class="h-full w-1/3 animate-pulse rounded-full bg-brand" />
        </div>
        <table class="w-full min-w-[900px]">
          <thead class="border-b border-line bg-surface">
            <tr>
              <th class="admin-th">Order</th>
              <th class="admin-th">Customer</th>
              <th class="admin-th">Items</th>
              <th class="admin-th">Total</th>
              <th class="admin-th">Payment</th>
              <th class="admin-th">Status</th>
              <th class="admin-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody v-if="result.items.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
            <tr v-for="o in result.items" :key="o.id" class="align-top transition hover:bg-slate-50/70">
              <td class="admin-td">
                <NuxtLink :to="`/admin/orders/${o.id}`" class="font-mono text-[13px] font-semibold text-brand hover:underline">
                  {{ o.order_number }}
                </NuxtLink>
                <p class="mt-0.5 text-[11px] text-slate-400" :title="formatDateTime(o.created_at)">{{ timeAgo(o.created_at) }}</p>
              </td>
              <td class="admin-td">
                <p class="font-semibold text-ink">{{ o.customer_name }}</p>
                <p class="mt-0.5 truncate text-xs text-slate-500">{{ o.email }}</p>
                <p class="text-xs text-slate-400">{{ o.phone }}</p>
              </td>
              <td class="admin-td">
                <p class="text-[13px] font-medium text-ink">{{ itemCount(o) }} item{{ itemCount(o) === 1 ? '' : 's' }}</p>
                <p class="mt-0.5 line-clamp-1 max-w-[190px] text-xs text-slate-500">
                  {{ (o.items ?? []).map((i) => i.name).join(', ') || '—' }}
                </p>
                <p class="mt-0.5 text-[11px] text-slate-400">
                  <DynamicIcon :name="o.fulfilment_method === 'delivery' ? 'Truck' : 'Store'" :size="11" class="mr-0.5 inline" />
                  {{ o.fulfilment_method === 'delivery' ? 'Delivery' : 'Pickup' }}
                </p>
              </td>
              <td class="admin-td whitespace-nowrap">
                <span class="font-semibold text-ink">{{ formatMoney(o.total) }}</span>
                <span v-if="o.shipping_fee > 0" class="mt-0.5 block text-[11px] text-slate-400">incl. {{ formatMoney(o.shipping_fee) }} delivery</span>
              </td>
              <td class="admin-td">
                <span class="badge" :class="paymentStatusBadge(o.payment_status)">{{ PAYMENT_LABELS[o.payment_status] || o.payment_status }}</span>
                <p class="mt-1 text-[11px] text-slate-500">{{ PAYMENT_METHOD_LABELS[o.payment_method as PaymentMethod] || o.payment_method }}</p>
              </td>
              <td class="admin-td">
                <span class="badge" :class="orderStatusBadge(o.status)">{{ ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status }}</span>
              </td>
              <td class="admin-td text-right">
                <NuxtLink :to="`/admin/orders/${o.id}`" class="btn btn-outline btn-sm">
                  Manage <DynamicIcon name="ChevronRight" :size="14" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty -->
        <div v-if="!loading && !result.items.length" class="flex flex-col items-center px-6 py-14 text-center">
          <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <DynamicIcon :name="hasFilters ? 'Search' : 'ShoppingCart'" :size="24" />
          </span>
          <template v-if="hasFilters">
            <h3 class="mt-4 text-base font-semibold text-ink">No orders match those filters</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Try a different search term, order status or payment status.</p>
            <button type="button" class="btn btn-outline mt-5" @click="clearFilters"><DynamicIcon name="RotateCcw" :size="15" /> Clear filters</button>
          </template>
          <template v-else>
            <h3 class="mt-4 text-base font-semibold text-ink">No orders yet</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">When customers check out on the storefront, their orders will appear here for you to confirm and fulfil.</p>
          </template>
        </div>
      </div>

      <div v-if="result.items.length" class="border-t border-line px-4 py-4 sm:px-5">
        <PaginationBar :page="result.page" :pages="result.pages" :total="result.total" @update:page="setPage" />
      </div>
    </div>
  </div>
</template>
