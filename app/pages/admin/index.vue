<script setup lang="ts">
import type { RepairRequest } from '~~/shared/types'
import { ENQUIRY_TYPE_LABELS, ORDER_STATUS_LABELS, REPAIR_STATUS_LABELS, type EnquiryType, type OrderStatus, type RepairStatus } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'dashboard:view' })
useHead({ title: 'Dashboard — Yomlinks Admin' })

interface DashboardData {
  metrics: {
    products_total: number
    products_published: number
    products_available: number
    products_out_of_stock: number
    products_low_stock: number
    categories_total: number
    brands_total: number
    enquiries_total: number
    enquiries_new: number
    repairs_pending: number
    repairs_active: number
    repairs_completed: number
    repairs_total: number
    orders_total: number
    orders_pending: number
    revenue_paid: number
    testimonials_pending: number
  }
  charts: {
    salesByMonth: Array<{ key: string; label: string; revenue: number; orders: number }>
    categoryDistribution: Array<{ name: string; c: number }>
    repairStats: Array<{ status: string; count: number }>
    orderStats: Array<{ status: string; count: number }>
  }
  recentOrders: Array<{ id: string; order_number: string; customer_name: string; total: number; status: string; payment_status: string; created_at: string }>
  recentEnquiries: Array<{ id: string; reference: string; type: string; full_name: string; subject: string; status: string; created_at: string }>
  recentRepairs: RepairRequest[]
  lowStock: Array<{ id: string; name: string; sku: string; stock_quantity: number; min_stock_level: number; image_url: string | null; is_published: boolean }>
  generatedAt: string
}

const route = useRoute()
const auth = useAdminAuth()
const { symbol } = useSite()
const toast = useToast()

const { data, status, error, refresh } = await useAsyncData('admin-dashboard', () =>
  adminFetch<DashboardData>('/api/admin/dashboard')
)

const loading = computed(() => status.value === 'pending')
const d = computed(() => data.value ?? null)
const m = computed(() => d.value?.metrics ?? null)
const money = (v: number) => formatMoney(v, symbol.value || '₦')
const denied = computed(() => route.query.denied === '1')
const refreshing = ref(false)

const firstName = computed(() => (auth.user.value?.name || 'there').split(/\s+/)[0])

async function reload() {
  refreshing.value = true
  try {
    await refresh()
  } finally {
    refreshing.value = false
  }
}

const ORDER_COLORS: Record<string, string> = {
  pending: 'bg-amber-500',
  confirmed: 'bg-brand',
  processing: 'bg-brand-bright',
  ready_for_pickup: 'bg-violet-500',
  shipped: 'bg-accent',
  delivered: 'bg-emerald-500',
  cancelled: 'bg-red-500'
}
const REPAIR_COLORS: Record<string, string> = {
  received: 'bg-slate-400',
  under_review: 'bg-amber-500',
  device_received: 'bg-brand-bright',
  diagnosing: 'bg-cyan-500',
  awaiting_approval: 'bg-orange-500',
  repairing: 'bg-brand',
  ready_for_collection: 'bg-violet-500',
  completed: 'bg-emerald-500',
  cancelled: 'bg-red-500'
}
const CAT_COLORS = ['bg-brand', 'bg-accent', 'bg-violet-500', 'bg-amber-500', 'bg-emerald-500', 'bg-rose-500', 'bg-slate-400']

const orderBreakdown = computed(() =>
  (d.value?.charts.orderStats ?? [])
    .slice()
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      label: ORDER_STATUS_LABELS[s.status as OrderStatus] || s.status,
      value: s.count,
      color: ORDER_COLORS[s.status] || 'bg-slate-400'
    }))
)

const repairBreakdown = computed(() =>
  (d.value?.charts.repairStats ?? [])
    .slice()
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      label: REPAIR_STATUS_LABELS[s.status as RepairStatus] || s.status,
      value: s.count,
      color: REPAIR_COLORS[s.status] || 'bg-slate-400'
    }))
)

const categoryBreakdown = computed(() =>
  (d.value?.charts.categoryDistribution ?? []).map((c, i) => ({
    label: c.name,
    value: c.c,
    color: CAT_COLORS[i % CAT_COLORS.length] || 'bg-brand'
  }))
)

function enquiryTypeLabel(type: string): string {
  return (ENQUIRY_TYPE_LABELS as Record<string, string>)[type] || type
}

function stockPercent(item: { stock_quantity: number; min_stock_level: number }): number {
  if (item.stock_quantity <= 0) return 0
  return Math.min(100, Math.round((item.stock_quantity / Math.max(1, item.min_stock_level * 2)) * 100))
}

onMounted(() => {
  if (route.query.denied === '1') {
    toast.warning('Access restricted', 'Your role does not have permission to open that page, so we brought you back to the dashboard.')
  }
})
</script>

<template>
  <div>
    <AdminPageHeader
      :eyebrow="`Signed in as ${auth.user.value?.name || 'Administrator'}`"
      :title="`Welcome back, ${firstName}`"
      description="A live snapshot of your storefront, orders, repairs and stock — everything here is calculated from real records."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="refreshing || loading" @click="reload">
          <DynamicIcon name="RefreshCw" :size="15" :class="refreshing ? 'animate-spin' : ''" /> Refresh
        </button>
        <NuxtLink v-if="auth.can('products:manage')" to="/admin/products/new" class="btn btn-primary btn-sm">
          <DynamicIcon name="Plus" :size="15" /> Add product
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <div
      v-if="denied"
      class="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
      role="status"
    >
      <DynamicIcon name="AlertTriangle" :size="17" class="mt-0.5 shrink-0" />
      <span>You don't have permission to view that section. The menu only shows the areas available to your role.</span>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading && !d" class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="i in 4" :key="i" class="admin-card h-[116px] animate-pulse p-5">
          <div class="skeleton h-4 w-24" />
          <div class="skeleton mt-3 h-7 w-32" />
          <div class="skeleton mt-2 h-3 w-40" />
        </div>
      </div>
      <div class="grid gap-5 lg:grid-cols-3">
        <div class="admin-card h-80 animate-pulse lg:col-span-2" />
        <div class="admin-card h-80 animate-pulse" />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error && !d" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the dashboard</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" :disabled="refreshing" @click="reload">
        <DynamicIcon name="RefreshCw" :size="16" :class="refreshing ? 'animate-spin' : ''" /> Try again
      </button>
    </div>

    <template v-else-if="d && m">
      <!-- Headline stats -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Revenue (paid orders)"
          :value="money(m.revenue_paid)"
          icon="HandCoins"
          tone="green"
          :hint="`${m.orders_total} order${m.orders_total === 1 ? '' : 's'} placed in total`"
          :to="auth.can('orders:manage') ? '/admin/orders?payment=paid' : ''"
        />
        <AdminStatCard
          label="Open orders"
          :value="m.orders_pending"
          icon="ShoppingCart"
          tone="brand"
          :hint="`${m.orders_total} order${m.orders_total === 1 ? '' : 's'} in total`"
          :to="auth.can('orders:manage') ? '/admin/orders' : ''"
        />
        <AdminStatCard
          label="New enquiries"
          :value="m.enquiries_new"
          icon="MessageSquare"
          tone="cyan"
          :hint="`${m.enquiries_total} enquir${m.enquiries_total === 1 ? 'y' : 'ies'} received in total`"
          :to="auth.can('enquiries:manage') ? '/admin/enquiries?status=new' : ''"
        />
        <AdminStatCard
          label="Active repairs"
          :value="m.repairs_active"
          icon="Wrench"
          tone="violet"
          :hint="`${m.repairs_pending} awaiting review · ${m.repairs_completed} completed`"
          :to="auth.can('repairs:manage') ? '/admin/repairs' : ''"
        />
      </div>

      <div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Published products"
          :value="m.products_published"
          icon="Package"
          tone="slate"
          :hint="`${m.products_total} product${m.products_total === 1 ? '' : 's'} in the catalogue`"
          :to="auth.can('products:manage') ? '/admin/products' : ''"
        />
        <AdminStatCard
          label="Low stock"
          :value="m.products_low_stock"
          icon="AlertTriangle"
          tone="amber"
          hint="At or below reorder level — restock soon"
          :to="auth.can('inventory:manage') ? '/admin/inventory?filter=low' : ''"
        />
        <AdminStatCard
          label="Out of stock"
          :value="m.products_out_of_stock"
          icon="Ban"
          tone="red"
          hint="Published products customers cannot buy right now"
          :to="auth.can('inventory:manage') ? '/admin/inventory?filter=out' : ''"
        />
        <AdminStatCard
          label="Pending testimonials"
          :value="m.testimonials_pending"
          icon="MessageSquareQuote"
          tone="brand"
          hint="Reviews waiting for moderation"
          :to="auth.can('testimonials:manage') ? '/admin/testimonials?status=pending' : ''"
        />
      </div>

      <!-- Charts -->
      <div class="mt-5 grid gap-5 lg:grid-cols-3">
        <div class="lg:col-span-2">
          <AdminSalesChart :months="d.charts.salesByMonth" :symbol="symbol" />
        </div>
        <AdminBreakdown title="Orders by status" icon="ShoppingCart" :items="orderBreakdown" empty-text="No orders have been placed yet." />
      </div>

      <div class="mt-5 grid gap-5 lg:grid-cols-3">
        <AdminBreakdown title="Repairs by stage" icon="Wrench" :items="repairBreakdown" empty-text="No repair requests yet." />
        <AdminBreakdown title="Products by category" icon="FolderTree" :items="categoryBreakdown" empty-text="No published products yet." />
        <div class="admin-card flex flex-col p-5 sm:p-6">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
                <DynamicIcon name="AlertTriangle" :size="17" />
              </span>
              <h3 class="text-sm font-semibold text-ink">Low stock watchlist</h3>
            </div>
            <NuxtLink v-if="auth.can('inventory:manage')" to="/admin/inventory" class="text-xs font-semibold text-brand hover:underline">
              Inventory
            </NuxtLink>
          </div>

          <ul v-if="d.lowStock.length" class="mt-4 flex-1 space-y-3.5">
            <li v-for="p in d.lowStock" :key="p.id" class="flex items-center gap-3">
              <img
                :src="p.image_url || '/images/categories/computers.svg'"
                alt=""
                class="h-10 w-10 shrink-0 rounded-lg border border-line bg-white object-cover"
              />
              <div class="min-w-0 flex-1">
                <p class="truncate text-[13px] font-medium text-ink">{{ p.name }}</p>
                <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full rounded-full"
                    :class="p.stock_quantity <= 0 ? 'bg-red-500' : 'bg-amber-500'"
                    :style="{ width: `${stockPercent(p)}%` }"
                  />
                </div>
              </div>
              <span class="shrink-0 text-right">
                <span class="block text-sm font-semibold" :class="p.stock_quantity <= 0 ? 'text-red-600' : 'text-amber-600'">
                  {{ p.stock_quantity }}
                </span>
                <span class="block text-[10px] text-slate-400">min {{ p.min_stock_level }}</span>
              </span>
            </li>
          </ul>
          <div v-else class="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <DynamicIcon name="BadgeCheck" :size="20" />
            </span>
            <p class="mt-3 text-sm text-muted">Stock levels look healthy right now.</p>
          </div>
        </div>
      </div>

      <!-- Recent activity -->
      <div class="mt-5 grid gap-5 lg:grid-cols-2">
        <!-- Recent orders -->
        <div class="admin-card flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <DynamicIcon name="ShoppingCart" :size="17" />
              </span>
              <h3 class="text-sm font-semibold text-ink">Recent orders</h3>
            </div>
            <NuxtLink v-if="auth.can('orders:manage')" to="/admin/orders" class="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              View all <DynamicIcon name="ArrowRight" :size="13" />
            </NuxtLink>
          </div>
          <div v-if="d.recentOrders.length" class="overflow-x-auto">
            <table class="w-full min-w-[520px]">
              <thead class="border-y border-line bg-surface">
                <tr>
                  <th class="admin-th">Order</th>
                  <th class="admin-th">Customer</th>
                  <th class="admin-th">Status</th>
                  <th class="admin-th text-right">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-for="o in d.recentOrders" :key="o.id" class="transition hover:bg-slate-50/70">
                  <td class="admin-td">
                    <component
                      :is="auth.can('orders:manage') ? resolveComponent('NuxtLink') : 'span'"
                      :to="auth.can('orders:manage') ? `/admin/orders/${o.id}` : undefined"
                      class="font-semibold text-brand hover:underline"
                    >
                      {{ o.order_number }}
                    </component>
                    <p class="text-[11px] text-slate-400">{{ timeAgo(o.created_at) }}</p>
                  </td>
                  <td class="admin-td max-w-[160px] truncate">{{ o.customer_name }}</td>
                  <td class="admin-td">
                    <span class="badge" :class="orderStatusBadge(o.status)">{{ ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status }}</span>
                  </td>
                  <td class="admin-td text-right font-semibold text-ink">{{ money(o.total) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400">
              <DynamicIcon name="ShoppingCart" :size="20" />
            </span>
            <p class="mt-3 text-sm text-muted">No orders yet. Orders placed on the storefront will appear here.</p>
          </div>
        </div>

        <!-- Recent repairs -->
        <div class="admin-card flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600">
                <DynamicIcon name="Wrench" :size="17" />
              </span>
              <h3 class="text-sm font-semibold text-ink">Latest repair requests</h3>
            </div>
            <NuxtLink v-if="auth.can('repairs:manage')" to="/admin/repairs" class="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              View all <DynamicIcon name="ArrowRight" :size="13" />
            </NuxtLink>
          </div>
          <ul v-if="d.recentRepairs.length" class="flex-1 divide-y divide-line border-t border-line">
            <li v-for="r in d.recentRepairs" :key="r.id" class="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50/70 sm:px-6">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
                <DynamicIcon name="Laptop" :size="17" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <component
                    :is="auth.can('repairs:manage') ? resolveComponent('NuxtLink') : 'span'"
                    :to="auth.can('repairs:manage') ? `/admin/repairs/${r.id}` : undefined"
                    class="text-[13px] font-semibold text-ink hover:text-brand"
                  >
                    {{ r.reference }}
                  </component>
                  <span class="truncate text-xs text-muted">{{ r.full_name }} · {{ [r.device_brand, r.device_model].filter(Boolean).join(' ') || r.device_type }}</span>
                </div>
                <p class="mt-0.5 truncate text-xs text-slate-500">{{ r.problem_category }}</p>
              </div>
              <div class="shrink-0 text-right">
                <span class="badge" :class="repairStatusBadge(r.status)">{{ REPAIR_STATUS_LABELS[r.status] || r.status }}</span>
                <p class="mt-1 text-[11px] text-slate-400">{{ timeAgo(r.created_at) }}</p>
              </div>
            </li>
          </ul>
          <div v-else class="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400">
              <DynamicIcon name="Wrench" :size="20" />
            </span>
            <p class="mt-3 text-sm text-muted">No repair requests yet. Bookings from the repairs page will show up here.</p>
          </div>
        </div>

        <!-- Recent enquiries -->
        <div class="admin-card flex flex-col overflow-hidden lg:col-span-2">
          <div class="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 place-items-center rounded-xl bg-cyan-50 text-cyan-600">
                <DynamicIcon name="MessageSquare" :size="17" />
              </span>
              <h3 class="text-sm font-semibold text-ink">Recent enquiries &amp; quote requests</h3>
            </div>
            <NuxtLink v-if="auth.can('enquiries:manage')" to="/admin/enquiries" class="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              View all <DynamicIcon name="ArrowRight" :size="13" />
            </NuxtLink>
          </div>
          <div v-if="d.recentEnquiries.length" class="overflow-x-auto border-t border-line">
            <table class="w-full min-w-[640px]">
              <thead class="bg-surface">
                <tr>
                  <th class="admin-th">Reference</th>
                  <th class="admin-th">From</th>
                  <th class="admin-th">Type</th>
                  <th class="admin-th">Subject</th>
                  <th class="admin-th">Status</th>
                  <th class="admin-th">Received</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-for="e in d.recentEnquiries" :key="e.id" class="transition hover:bg-slate-50/70">
                  <td class="admin-td font-semibold text-ink">{{ e.reference }}</td>
                  <td class="admin-td">{{ e.full_name }}</td>
                  <td class="admin-td"><span class="badge badge-slate">{{ enquiryTypeLabel(e.type) }}</span></td>
                  <td class="admin-td max-w-[280px] truncate">{{ e.subject }}</td>
                  <td class="admin-td">
                    <span class="badge" :class="enquiryStatusBadge(e.status)">{{ e.status.replace('_', ' ') }}</span>
                  </td>
                  <td class="admin-td whitespace-nowrap text-xs text-slate-500">{{ timeAgo(e.created_at) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400">
              <DynamicIcon name="Inbox" :size="20" />
            </span>
            <p class="mt-3 text-sm text-muted">No enquiries yet. Messages from the contact and quote forms will appear here.</p>
          </div>
        </div>
      </div>

      <p class="mt-5 text-right text-[11px] text-slate-400">Figures generated {{ formatDateTime(d.generatedAt) }}</p>
    </template>
  </div>
</template>
