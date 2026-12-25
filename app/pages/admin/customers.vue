<script setup lang="ts">
import {
  ENQUIRY_STATUS_LABELS,
  ENQUIRY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  REPAIR_STATUS_LABELS,
  type EnquiryStatus,
  type OrderStatus,
  type RepairStatus
} from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'customers:view' })
useHead({ title: 'Customers — Yomlinks Admin' })

interface CustomerOrder {
  id: string
  order_number: string
  total: number
  status: string
  payment_status: string
  created_at: string
}
interface CustomerRepair {
  id: string
  reference: string
  device: string
  status: string
  created_at: string
}
interface CustomerEnquiry {
  id: string
  reference: string
  type: string
  subject: string
  status: string
  created_at: string
}
interface CustomerRecord {
  key: string
  name: string
  email: string
  phone: string
  orders: CustomerOrder[]
  repairs: CustomerRepair[]
  enquiries: CustomerEnquiry[]
  total_spent: number
  last_activity: string
  created_at: string
}
interface CustomersResponse {
  customers: CustomerRecord[]
  summary: { total: number; with_orders: number; with_repairs: number; total_spent: number }
}

const auth = useAdminAuth()
const site = useSite()
const canOrders = computed(() => auth.can('orders:manage'))
const canRepairs = computed(() => auth.can('repairs:manage'))
const canEnquiries = computed(() => auth.can('enquiries:manage'))

const PAGE_SIZE = 10

const { query: q, set } = useAdminListQuery({ q: '', page: '1' })
const apiQuery = computed(() => ({ q: q.value.q.trim() || undefined }))

const { data, status, refresh, error } = await useAsyncData('admin-customers', () =>
  adminFetch<CustomersResponse>(`/api/admin/customers${toQuery(apiQuery.value)}`), { watch: [apiQuery] })

const customers = computed<CustomerRecord[]>(() => data.value?.customers ?? [])
const summary = computed(() => data.value?.summary ?? { total: 0, with_orders: 0, with_repairs: 0, total_spent: 0 })
const loading = computed(() => status.value === 'pending')

const searchInput = ref(q.value.q)
let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(searchInput, (v) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    if ((v || '').trim() !== q.value.q) set({ q: (v || '').trim() }, { resetPage: true })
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

const page = computed(() => {
  const total = Math.max(1, Math.ceil(customers.value.length / PAGE_SIZE))
  return Math.min(Math.max(1, parseInt(q.value.page || '1', 10) || 1), total)
})
const pages = computed(() => Math.max(1, Math.ceil(customers.value.length / PAGE_SIZE)))
const paged = computed(() => customers.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

function setPage(p: number) {
  set({ page: p > 1 ? p : undefined }, { resetPage: false })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function clearSearch() {
  searchInput.value = ''
  set({ q: '' }, { resetPage: true })
}

/* ---------- Detail modal ---------- */
const detailOpen = ref(false)
const selectedKey = ref('')
const selected = computed<CustomerRecord | null>(() => customers.value.find((c) => c.key === selectedKey.value) ?? null)

function openDetail(c: CustomerRecord) {
  selectedKey.value = c.key
  detailOpen.value = true
}

function displayName(c: CustomerRecord): string {
  return c.name || c.email || c.phone || 'Unnamed customer'
}

function waLink(c: CustomerRecord): string {
  const first = (displayName(c).split(' ')[0] || 'there').trim()
  return whatsappLink(c.phone, `Hello ${first}, thank you for choosing ${site.site.value.businessName || 'us'}.`)
}

const PAYMENT_LABELS: Record<string, string> = { unpaid: 'Unpaid', paid: 'Paid', failed: 'Failed', refunded: 'Refunded' }
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Customers"
      title="Customers"
      description="A directory built from real activity — every order, repair request and enquiry is matched by email address (or phone number when no email was given)."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
      </template>
    </AdminPageHeader>

    <!-- Summary -->
    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Customers</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.total }}</p>
        <p class="mt-0.5 text-xs text-muted">{{ q.q ? 'matching your search' : 'in the directory' }}</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">With orders</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.with_orders }}</p>
        <p class="mt-0.5 text-xs text-muted">have placed an order</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">With repairs</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.with_repairs }}</p>
        <p class="mt-0.5 text-xs text-muted">have booked a repair</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Total spent</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ formatMoney(summary.total_spent) }}</p>
        <p class="mt-0.5 text-xs text-muted">paid, non-cancelled orders</p>
      </div>
    </div>

    <!-- Search -->
    <div class="admin-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div class="relative w-full sm:max-w-md">
        <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
          <DynamicIcon name="Search" :size="16" />
        </span>
        <input
          v-model="searchInput"
          type="search"
          class="input pl-10"
          placeholder="Search by name, email address or phone number…"
          aria-label="Search customers"
        />
      </div>
      <div class="flex items-center gap-2">
        <p class="text-xs text-muted">
          <span class="font-semibold text-slate-700">{{ customers.length }}</span> customer{{ customers.length === 1 ? '' : 's' }}
          <template v-if="q.q"> match “{{ q.q }}”</template>
        </p>
        <button v-if="q.q" type="button" class="btn btn-ghost btn-sm" @click="clearSearch">
          <DynamicIcon name="X" :size="14" /> Clear search
        </button>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the customers</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- Table -->
    <div v-else class="admin-card overflow-hidden">
      <div class="relative overflow-x-auto">
        <div v-if="loading" class="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-100">
          <div class="h-full w-1/3 animate-pulse rounded-full bg-brand" />
        </div>
        <table class="w-full min-w-[880px]">
          <thead class="border-b border-line bg-surface">
            <tr>
              <th class="admin-th">Customer</th>
              <th class="admin-th">Activity</th>
              <th class="admin-th">Total spent</th>
              <th class="admin-th">Last activity</th>
              <th class="admin-th">Customer since</th>
              <th class="admin-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody v-if="paged.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
            <tr v-for="c in paged" :key="c.key" class="align-middle transition hover:bg-slate-50/70">
              <td class="admin-td">
                <div class="flex items-center gap-3">
                  <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-night text-xs font-semibold text-white">
                    {{ initials(displayName(c)) }}
                  </span>
                  <div class="min-w-0">
                    <button type="button" class="block max-w-[220px] truncate text-left font-semibold text-ink hover:text-brand" @click="openDetail(c)">
                      {{ displayName(c) }}
                    </button>
                    <p class="max-w-[240px] truncate text-xs text-slate-500">{{ c.email || 'No email address' }}</p>
                    <p v-if="c.phone" class="text-xs text-slate-400">{{ c.phone }}</p>
                  </div>
                </div>
              </td>
              <td class="admin-td">
                <div class="flex flex-wrap gap-1.5">
                  <span class="badge" :class="c.orders.length ? 'badge-blue' : 'badge-slate'">
                    <DynamicIcon name="ShoppingCart" :size="11" /> {{ c.orders.length }} order{{ c.orders.length === 1 ? '' : 's' }}
                  </span>
                  <span class="badge" :class="c.repairs.length ? 'badge-cyan' : 'badge-slate'">
                    <DynamicIcon name="Wrench" :size="11" /> {{ c.repairs.length }} repair{{ c.repairs.length === 1 ? '' : 's' }}
                  </span>
                  <span class="badge" :class="c.enquiries.length ? 'badge-violet' : 'badge-slate'">
                    <DynamicIcon name="MessageSquare" :size="11" /> {{ c.enquiries.length }} enquir{{ c.enquiries.length === 1 ? 'y' : 'ies' }}
                  </span>
                </div>
              </td>
              <td class="admin-td font-semibold whitespace-nowrap text-ink tabular-nums">{{ formatMoney(c.total_spent) }}</td>
              <td class="admin-td whitespace-nowrap">
                <span class="text-[13px] text-slate-700">{{ timeAgo(c.last_activity) }}</span>
                <span class="mt-0.5 block text-[11px] text-slate-400">{{ formatDate(c.last_activity) }}</span>
              </td>
              <td class="admin-td text-[13px] whitespace-nowrap text-slate-500">{{ formatDate(c.created_at) }}</td>
              <td class="admin-td text-right">
                <button type="button" class="btn btn-outline btn-sm" @click="openDetail(c)">
                  View <DynamicIcon name="ChevronRight" :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty -->
        <div v-if="!loading && !customers.length" class="flex flex-col items-center px-6 py-14 text-center">
          <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <DynamicIcon :name="q.q ? 'Search' : 'Users'" :size="24" />
          </span>
          <template v-if="q.q">
            <h3 class="mt-4 text-base font-semibold text-ink">No customers match “{{ q.q }}”</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Try part of a name, email address or phone number, or clear the search to see everyone.</p>
            <button type="button" class="btn btn-outline mt-5" @click="clearSearch"><DynamicIcon name="RotateCcw" :size="15" /> Clear search</button>
          </template>
          <template v-else>
            <h3 class="mt-4 text-base font-semibold text-ink">No customers yet</h3>
            <p class="mt-1.5 max-w-md text-sm text-muted">
              Customer records are created automatically from real activity. Once someone places an order, books a repair or sends an enquiry, they will appear here.
            </p>
          </template>
        </div>
      </div>

      <div v-if="customers.length" class="border-t border-line px-4 py-4 sm:px-5">
        <PaginationBar :page="page" :pages="pages" :total="customers.length" @update:page="setPage" />
      </div>
    </div>

    <!-- Detail modal -->
    <AppModal
      v-model="detailOpen"
      :title="selected ? displayName(selected) : 'Customer'"
      :description="selected ? `Customer since ${formatDate(selected.created_at)} · last active ${timeAgo(selected.last_activity)}` : ''"
      size="lg"
    >
      <div v-if="selected" class="space-y-5">
        <!-- Contact + totals -->
        <div class="rounded-xl border border-line bg-surface p-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-col gap-1 text-sm">
                <a v-if="selected.email" :href="`mailto:${selected.email}`" class="inline-flex items-center gap-1.5 break-all font-medium text-brand hover:underline">
                  <DynamicIcon name="Mail" :size="14" class="shrink-0" /> {{ selected.email }}
                </a>
                <span v-else class="text-slate-400">No email address on file</span>
                <a v-if="selected.phone" :href="telLink(selected.phone)" class="inline-flex items-center gap-1.5 text-slate-600 hover:text-ink">
                  <DynamicIcon name="Phone" :size="14" class="shrink-0" /> {{ selected.phone }}
                </a>
                <span v-else class="text-slate-400">No phone number on file</span>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <a v-if="selected.email" :href="`mailto:${selected.email}`" class="btn btn-primary btn-sm"><DynamicIcon name="Reply" :size="14" /> Email</a>
              <a v-if="selected.phone" :href="telLink(selected.phone)" class="btn btn-outline btn-sm"><DynamicIcon name="Phone" :size="14" /> Call</a>
              <a
                v-if="selected.phone"
                :href="waLink(selected)"
                target="_blank"
                rel="noopener"
                class="btn btn-outline btn-sm text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50"
              >
                <DynamicIcon name="MessageCircle" :size="14" /> WhatsApp
              </a>
            </div>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
            <div>
              <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Total spent</p>
              <p class="mt-0.5 text-lg font-semibold text-ink">{{ formatMoney(selected.total_spent) }}</p>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Orders</p>
              <p class="mt-0.5 text-lg font-semibold text-ink">{{ selected.orders.length }}</p>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Repairs</p>
              <p class="mt-0.5 text-lg font-semibold text-ink">{{ selected.repairs.length }}</p>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Enquiries</p>
              <p class="mt-0.5 text-lg font-semibold text-ink">{{ selected.enquiries.length }}</p>
            </div>
          </div>
        </div>

        <!-- Orders -->
        <div>
          <h4 class="flex items-center gap-2 text-sm font-semibold text-ink">
            <DynamicIcon name="ShoppingCart" :size="15" class="text-slate-400" /> Orders ({{ selected.orders.length }})
          </h4>
          <ul v-if="selected.orders.length" class="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li v-for="o in selected.orders" :key="o.id" class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 bg-white px-3.5 py-2.5">
              <div class="min-w-0">
                <NuxtLink v-if="canOrders" :to="`/admin/orders/${o.id}`" class="font-mono text-[13px] font-semibold text-brand hover:underline">
                  {{ o.order_number }}
                </NuxtLink>
                <span v-else class="font-mono text-[13px] font-semibold text-ink">{{ o.order_number }}</span>
                <p class="text-[11px] text-slate-400">{{ formatDate(o.created_at) }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="badge" :class="paymentStatusBadge(o.payment_status)">{{ PAYMENT_LABELS[o.payment_status] || o.payment_status }}</span>
                <span class="badge" :class="orderStatusBadge(o.status)">{{ ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status }}</span>
                <span class="ml-1 text-sm font-semibold text-ink tabular-nums">{{ formatMoney(o.total) }}</span>
              </div>
            </li>
          </ul>
          <p v-else class="mt-2 rounded-xl border border-dashed border-line px-4 py-4 text-center text-[13px] text-muted">No orders placed yet.</p>
        </div>

        <!-- Repairs -->
        <div>
          <h4 class="flex items-center gap-2 text-sm font-semibold text-ink">
            <DynamicIcon name="Wrench" :size="15" class="text-slate-400" /> Repair requests ({{ selected.repairs.length }})
          </h4>
          <ul v-if="selected.repairs.length" class="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li v-for="r in selected.repairs" :key="r.id" class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 bg-white px-3.5 py-2.5">
              <div class="min-w-0">
                <NuxtLink v-if="canRepairs" :to="`/admin/repairs/${r.id}`" class="font-mono text-[13px] font-semibold text-brand hover:underline">
                  {{ r.reference }}
                </NuxtLink>
                <span v-else class="font-mono text-[13px] font-semibold text-ink">{{ r.reference }}</span>
                <p class="truncate text-xs text-slate-500">{{ r.device }} · {{ formatDate(r.created_at) }}</p>
              </div>
              <span class="badge" :class="repairStatusBadge(r.status)">{{ REPAIR_STATUS_LABELS[r.status as RepairStatus] || r.status }}</span>
            </li>
          </ul>
          <p v-else class="mt-2 rounded-xl border border-dashed border-line px-4 py-4 text-center text-[13px] text-muted">No repair requests yet.</p>
        </div>

        <!-- Enquiries -->
        <div>
          <h4 class="flex items-center gap-2 text-sm font-semibold text-ink">
            <DynamicIcon name="MessageSquare" :size="15" class="text-slate-400" /> Enquiries ({{ selected.enquiries.length }})
          </h4>
          <ul v-if="selected.enquiries.length" class="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li v-for="e in selected.enquiries" :key="e.id" class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 bg-white px-3.5 py-2.5">
              <div class="min-w-0">
                <p class="flex flex-wrap items-center gap-1.5">
                  <span class="font-mono text-[13px] font-semibold text-ink">{{ e.reference }}</span>
                  <span class="badge badge-slate">{{ (ENQUIRY_TYPE_LABELS as Record<string, string>)[e.type] || e.type }}</span>
                </p>
                <p class="truncate text-xs text-slate-500">{{ e.subject || '(No subject)' }} · {{ formatDate(e.created_at) }}</p>
              </div>
              <span class="badge" :class="enquiryStatusBadge(e.status)">{{ ENQUIRY_STATUS_LABELS[e.status as EnquiryStatus] || e.status }}</span>
            </li>
          </ul>
          <p v-else class="mt-2 rounded-xl border border-dashed border-line px-4 py-4 text-center text-[13px] text-muted">No enquiries sent yet.</p>
        </div>

        <div v-if="canEnquiries || canOrders || canRepairs" class="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-xs text-muted">
          <DynamicIcon name="Info" :size="14" class="shrink-0" />
          Use the linked records above to manage this customer's orders, repairs and enquiries.
        </div>
      </div>

      <template #footer>
        <button type="button" class="btn btn-outline" @click="detailOpen = false">Close</button>
      </template>
    </AppModal>
  </div>
</template>
