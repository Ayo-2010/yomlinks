<script setup lang="ts">
import { REPAIR_STATUSES, REPAIR_STATUS_LABELS, type RepairRequest, type RepairStatus } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'repairs:manage' })
useHead({ title: 'Repair requests — Yomlinks Admin' })

interface RepairListResult {
  items: RepairRequest[]
  total: number
  page: number
  pages: number
  limit: number
  counts: Record<string, number>
}

const router = useRouter()
const PAGE_SIZE = 12

const { query: q, set } = useAdminListQuery({
  q: '',
  status: 'all',
  page: '1'
})

const page = computed(() => Math.max(1, parseInt(q.value.page || '1', 10) || 1))
const apiQuery = computed(() => ({
  q: q.value.q.trim() || undefined,
  status: q.value.status !== 'all' ? q.value.status : undefined,
  page: page.value,
  limit: PAGE_SIZE
}))

const { data, status, refresh, error } = await useAsyncData('admin-repairs', () =>
  adminFetch<RepairListResult>(`/api/admin/repairs${toQuery(apiQuery.value)}`), { watch: [apiQuery] })

const result = computed<RepairListResult>(() => data.value ?? { items: [], total: 0, page: 1, pages: 0, limit: PAGE_SIZE, counts: { all: 0 } })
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
  { value: 'all', label: 'All requests', count: result.value.counts.all ?? 0 },
  ...REPAIR_STATUSES.map((s) => ({ value: s, label: REPAIR_STATUS_LABELS[s], count: result.value.counts[s] ?? 0 }))
])

const activeTabLabel = computed(() => tabs.value.find((t) => t.value === q.value.status)?.label || 'All requests')
const hasFilters = computed(() => !!(q.value.q || q.value.status !== 'all'))

function clearFilters() {
  searchInput.value = ''
  router.push({ path: '/admin/repairs' })
}

function setPage(p: number) {
  set({ page: p > 1 ? p : undefined }, { resetPage: false })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function deviceLabel(r: RepairRequest): string {
  return [r.device_brand, r.device_model].filter(Boolean).join(' ') || r.device_type || 'Device'
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Repairs & Services"
      title="Repair requests"
      description="Bookings submitted from the repair page. Open a request to update its stage, message the customer, assign a technician and record a completion date."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <NuxtLink to="/repairs" target="_blank" class="btn btn-outline btn-sm">
          <DynamicIcon name="ExternalLink" :size="15" /> Repair page
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Status tabs -->
    <div class="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter repairs by status">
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
          placeholder="Search reference, name, phone, email, device or fault…"
          aria-label="Search repair requests"
        />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-xs text-muted">
          <span class="font-semibold text-slate-700">{{ result.total }}</span>
          request{{ result.total === 1 ? '' : 's' }}<template v-if="hasFilters"> · {{ activeTabLabel }}</template>
          <template v-if="result.pages > 1"> · page {{ result.page }} of {{ result.pages }}</template>
        </p>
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
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the repair requests</h3>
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
              <th class="admin-th">Reference</th>
              <th class="admin-th">Customer</th>
              <th class="admin-th">Device &amp; fault</th>
              <th class="admin-th">Stage</th>
              <th class="admin-th">Technician / ETA</th>
              <th class="admin-th">Received</th>
              <th class="admin-th text-right">Open</th>
            </tr>
          </thead>
          <tbody v-if="result.items.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
            <tr v-for="r in result.items" :key="r.id" class="align-top transition hover:bg-slate-50/70">
              <td class="admin-td">
                <NuxtLink :to="`/admin/repairs/${r.id}`" class="font-mono text-[13px] font-semibold text-brand hover:underline">
                  {{ r.reference }}
                </NuxtLink>
                <p class="mt-0.5 text-[11px] text-slate-400">{{ timeAgo(r.created_at) }}</p>
              </td>
              <td class="admin-td">
                <p class="font-semibold text-ink">{{ r.full_name }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ r.phone }}</p>
                <p class="truncate text-xs text-slate-400">{{ r.email }}</p>
              </td>
              <td class="admin-td max-w-[250px]">
                <p class="font-medium text-ink">{{ r.device_type }} · {{ deviceLabel(r) }}</p>
                <p class="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{{ r.problem_category }}<template v-if="r.problem_description"> — {{ r.problem_description }}</template></p>
              </td>
              <td class="admin-td">
                <span class="badge" :class="repairStatusBadge(r.status)">{{ REPAIR_STATUS_LABELS[r.status as RepairStatus] || r.status }}</span>
                <p v-if="r.estimated_completion" class="mt-1.5 text-[11px] text-slate-500">
                  <DynamicIcon name="Calendar" :size="11" class="mr-0.5 inline" /> ETA {{ formatDate(r.estimated_completion) }}
                </p>
              </td>
              <td class="admin-td text-[13px]">
                <template v-if="r.technician">
                  <span class="inline-flex items-center gap-1.5 text-slate-700">
                    <DynamicIcon name="UserCog" :size="13" class="text-slate-400" /> {{ r.technician }}
                  </span>
                </template>
                <span v-else class="text-slate-400">Unassigned</span>
              </td>
              <td class="admin-td whitespace-nowrap text-[13px] text-slate-500">{{ formatDate(r.created_at) }}</td>
              <td class="admin-td text-right">
                <NuxtLink :to="`/admin/repairs/${r.id}`" class="btn btn-outline btn-sm">
                  Manage <DynamicIcon name="ChevronRight" :size="14" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty -->
        <div v-if="!loading && !result.items.length" class="flex flex-col items-center px-6 py-14 text-center">
          <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <DynamicIcon :name="hasFilters ? 'Search' : 'Wrench'" :size="24" />
          </span>
          <template v-if="hasFilters">
            <h3 class="mt-4 text-base font-semibold text-ink">
              {{ q.q ? 'No repair requests match your search' : `No requests are “${activeTabLabel}”` }}
            </h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Try a different search term or switch to another stage to see more requests.</p>
            <button type="button" class="btn btn-outline mt-5" @click="clearFilters">
              <DynamicIcon name="RotateCcw" :size="15" /> Clear filters
            </button>
          </template>
          <template v-else>
            <h3 class="mt-4 text-base font-semibold text-ink">No repair requests yet</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">When a customer books a repair from the repair page, the request will appear here for you to manage.</p>
          </template>
        </div>
      </div>

      <div v-if="result.items.length" class="border-t border-line px-4 py-4 sm:px-5">
        <PaginationBar :page="result.page" :pages="result.pages" :total="result.total" @update:page="setPage" />
      </div>
    </div>
  </div>
</template>
