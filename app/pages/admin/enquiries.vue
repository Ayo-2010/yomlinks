<script setup lang="ts">
import {
  ENQUIRY_STATUSES,
  ENQUIRY_STATUS_LABELS,
  ENQUIRY_TYPES,
  ENQUIRY_TYPE_LABELS,
  type Enquiry,
  type EnquiryStatus,
  type EnquiryType
} from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'enquiries:manage' })
useHead({ title: 'Enquiries — Yomlinks Admin' })

interface EnquiryListResult {
  items: Enquiry[]
  total: number
  page: number
  pages: number
  limit: number
  counts: Record<string, number>
}

const router = useRouter()
const toast = useToast()
const PAGE_SIZE = 12

const { query: q, set } = useAdminListQuery({
  q: '',
  status: 'all',
  type: 'all',
  page: '1'
})

const page = computed(() => Math.max(1, parseInt(q.value.page || '1', 10) || 1))
const apiQuery = computed(() => ({
  q: q.value.q.trim() || undefined,
  status: q.value.status !== 'all' ? q.value.status : undefined,
  type: q.value.type !== 'all' ? q.value.type : undefined,
  page: page.value,
  limit: PAGE_SIZE
}))

const { data, status, refresh, error } = await useAsyncData('admin-enquiries', () =>
  adminFetch<EnquiryListResult>(`/api/admin/enquiries${toQuery(apiQuery.value)}`), { watch: [apiQuery] })

const result = computed<EnquiryListResult>(() => data.value ?? { items: [], total: 0, page: 1, pages: 0, limit: PAGE_SIZE, counts: { all: 0 } })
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
  { value: 'all', label: 'All', count: result.value.counts.all ?? 0 },
  ...ENQUIRY_STATUSES.map((s) => ({ value: s, label: ENQUIRY_STATUS_LABELS[s], count: result.value.counts[s] ?? 0 }))
])

const TYPE_OPTIONS = ENQUIRY_TYPES.map((t) => ({ value: t, label: ENQUIRY_TYPE_LABELS[t] }))

const hasFilters = computed(() => !!(q.value.q || q.value.status !== 'all' || q.value.type !== 'all'))

function clearFilters() {
  searchInput.value = ''
  router.push({ path: '/admin/enquiries' })
}

function setPage(p: number) {
  set({ page: p > 1 ? p : undefined }, { resetPage: false })
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function typeLabel(type: string): string {
  return (ENQUIRY_TYPE_LABELS as Record<string, string>)[type] || type
}

const TYPE_BADGE: Record<string, string> = {
  general: 'badge-slate',
  product: 'badge-blue',
  quote: 'badge-violet',
  service: 'badge-cyan'
}

/* ---------- Detail modal ---------- */
const detailOpen = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const detail = ref<Enquiry | null>(null)

const detailForm = reactive({
  status: 'new' as EnquiryStatus,
  internal_notes: ''
})
const detailErrors = ref<Record<string, string>>({})
const savingDetail = ref(false)

function hydrateDetail(e: Enquiry) {
  detailForm.status = e.status
  detailForm.internal_notes = e.internal_notes || ''
  detailErrors.value = {}
}

async function openDetail(item: Enquiry) {
  detailOpen.value = true
  detail.value = null
  detailError.value = ''
  detailLoading.value = true
  try {
    const res = await adminFetch<{ enquiry: Enquiry }>(`/api/admin/enquiries/${item.id}`)
    detail.value = res.enquiry
    hydrateDetail(res.enquiry)
  } catch (err) {
    detailError.value = apiError(err).message
  } finally {
    detailLoading.value = false
  }
}

async function loadDetail() {
  if (!detail.value) return
  detailError.value = ''
  detailLoading.value = true
  try {
    const res = await adminFetch<{ enquiry: Enquiry }>(`/api/admin/enquiries/${detail.value.id}`)
    detail.value = res.enquiry
    hydrateDetail(res.enquiry)
  } catch (err) {
    detailError.value = apiError(err).message
  } finally {
    detailLoading.value = false
  }
}

const detailDirty = computed(() => {
  const e = detail.value
  if (!e) return false
  return detailForm.status !== e.status || (detailForm.internal_notes || '').trim() !== (e.internal_notes || '')
})

async function saveDetail() {
  const e = detail.value
  if (!e || savingDetail.value) return
  if (!detailDirty.value) {
    toast.info('Nothing to save', 'Change the status or notes before saving.')
    return
  }
  detailErrors.value = {}
  savingDetail.value = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/enquiries/${e.id}`, {
      method: 'PUT',
      body: { status: detailForm.status, internal_notes: detailForm.internal_notes.trim() }
    })
    toast.success('Enquiry updated', res.message || 'Saved.')
    await refresh()
    await loadDetail()
  } catch (err) {
    const ex = apiError(err)
    detailErrors.value = ex.fields || {}
    toast.error('Could not update enquiry', ex.message)
  } finally {
    savingDetail.value = false
  }
}

/** Quick status change from the table or modal dropdown. */
const quickBusy = ref('')
async function quickStatus(item: Enquiry, status: EnquiryStatus) {
  if (quickBusy.value || status === item.status) return
  quickBusy.value = item.id
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/enquiries/${item.id}`, {
      method: 'PUT',
      body: { status, internal_notes: item.internal_notes || '' }
    })
    toast.success('Status updated', res.message || `Marked as ${ENQUIRY_STATUS_LABELS[status]}.`)
    if (detail.value?.id === item.id) detailForm.status = status
    await refresh()
    if (detail.value?.id === item.id) await loadDetail()
  } catch (err) {
    toast.error('Could not update status', apiError(err).message)
  } finally {
    quickBusy.value = ''
  }
}

/* ---------- Delete ---------- */
const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  loading: false,
  target: null as Enquiry | null
})

function askDelete(e: Enquiry) {
  confirmState.target = e
  confirmState.title = `Delete enquiry ${e.reference}?`
  confirmState.message = `The enquiry from ${e.full_name} will be permanently removed. This cannot be undone — archive it instead if you only want to clear it from your active list.`
  confirmState.open = true
}

async function runDelete() {
  const e = confirmState.target
  if (!e) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/enquiries/${e.id}`, { method: 'DELETE' })
    toast.success('Enquiry deleted', res.message || 'The enquiry was removed.')
    if (detail.value?.id === e.id) detailOpen.value = false
    await refresh()
  } catch (err) {
    toast.error('Enquiry not deleted', apiError(err).message)
  } finally {
    confirmState.open = false
    confirmState.loading = false
    confirmState.target = null
  }
}

function waLink(e: Enquiry): string {
  const first = (e.full_name || '').split(' ')[0]
  return whatsappLink(e.phone, `Hello ${first}, thank you for contacting us about ${e.reference}${e.subject ? ` (${e.subject})` : ''}.`)
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Customers"
      title="Enquiries"
      description="Messages from the contact form, product questions, quote requests and service enquiries. Reply to the customer directly, then track the status here."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
      </template>
    </AdminPageHeader>

    <!-- Status tabs -->
    <div class="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter enquiries by status">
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

    <!-- Search & type filter -->
    <div class="admin-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div class="relative w-full sm:max-w-md">
        <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
          <DynamicIcon name="Search" :size="16" />
        </span>
        <input
          v-model="searchInput"
          type="search"
          class="input pl-10"
          placeholder="Search reference, name, email, phone, subject or message…"
          aria-label="Search enquiries"
        />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <select class="select input-sm w-auto" :value="q.type" aria-label="Filter by enquiry type" @change="set({ type: ($event.target as HTMLSelectElement).value })">
          <option value="all">All enquiry types</option>
          <option v-for="t in TYPE_OPTIONS" :key="t.value" :value="t.value">{{ t.label }}</option>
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
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the enquiries</h3>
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
              <th class="admin-th">Reference</th>
              <th class="admin-th">Customer</th>
              <th class="admin-th">Type</th>
              <th class="admin-th">Subject &amp; message</th>
              <th class="admin-th">Status</th>
              <th class="admin-th">Received</th>
              <th class="admin-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody v-if="result.items.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
            <tr v-for="e in result.items" :key="e.id" class="align-top transition hover:bg-slate-50/70">
              <td class="admin-td">
                <button type="button" class="font-mono text-[13px] font-semibold text-brand hover:underline" @click="openDetail(e)">
                  {{ e.reference }}
                </button>
                <p class="mt-0.5 text-[11px] text-slate-400">{{ timeAgo(e.created_at) }}</p>
              </td>
              <td class="admin-td">
                <p class="font-semibold text-ink">{{ e.full_name }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ e.email }}</p>
                <p class="text-xs text-slate-400">{{ e.phone }}</p>
              </td>
              <td class="admin-td">
                <span class="badge" :class="TYPE_BADGE[e.type] || 'badge-slate'">{{ typeLabel(e.type) }}</span>
              </td>
              <td class="admin-td max-w-[300px]">
                <p class="line-clamp-1 font-medium text-ink">{{ e.subject || '(No subject)' }}</p>
                <p class="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{{ e.message }}</p>
                <p v-if="e.product_name || e.service_name" class="mt-1 truncate text-[11px] text-slate-400">
                  <DynamicIcon name="Layers" :size="11" class="mr-0.5 inline" />
                  {{ e.product_name || e.service_name }}
                </p>
              </td>
              <td class="admin-td">
                <span class="badge" :class="enquiryStatusBadge(e.status)">{{ ENQUIRY_STATUS_LABELS[e.status as EnquiryStatus] || e.status }}</span>
              </td>
              <td class="admin-td whitespace-nowrap text-[13px] text-slate-500">{{ formatDate(e.created_at) }}</td>
              <td class="admin-td">
                <div class="flex items-center justify-end gap-1.5">
                  <button type="button" class="btn btn-outline btn-sm" @click="openDetail(e)">View</button>
                  <button
                    type="button"
                    class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
                    title="Delete enquiry"
                    :aria-label="`Delete enquiry ${e.reference}`"
                    @click="askDelete(e)"
                  >
                    <DynamicIcon name="Trash2" :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty -->
        <div v-if="!loading && !result.items.length" class="flex flex-col items-center px-6 py-14 text-center">
          <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <DynamicIcon :name="hasFilters ? 'Search' : 'Inbox'" :size="24" />
          </span>
          <template v-if="hasFilters">
            <h3 class="mt-4 text-base font-semibold text-ink">No enquiries match those filters</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Try a different search term, status or enquiry type.</p>
            <button type="button" class="btn btn-outline mt-5" @click="clearFilters"><DynamicIcon name="RotateCcw" :size="15" /> Clear filters</button>
          </template>
          <template v-else>
            <h3 class="mt-4 text-base font-semibold text-ink">No enquiries yet</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Messages sent from the contact form, product pages, service pages and quote requests will land here.</p>
          </template>
        </div>
      </div>

      <div v-if="result.items.length" class="border-t border-line px-4 py-4 sm:px-5">
        <PaginationBar :page="result.page" :pages="result.pages" :total="result.total" @update:page="setPage" />
      </div>
    </div>

    <!-- Detail modal -->
    <AppModal
      v-model="detailOpen"
      :title="detail ? `Enquiry ${detail.reference}` : 'Enquiry'"
      :description="detail ? `${ENQUIRY_TYPE_LABELS[detail.type as EnquiryType] || detail.type} · received ${formatDateTime(detail.created_at)}` : 'Loading the enquiry…'"
      size="lg"
      :persistent="savingDetail"
    >
      <!-- Loading -->
      <div v-if="detailLoading && !detail" class="space-y-4">
        <div class="h-24 animate-pulse rounded-xl bg-slate-100" />
        <div class="h-32 animate-pulse rounded-xl bg-slate-100" />
        <div class="h-40 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <!-- Load error -->
      <div v-else-if="detailError && !detail" class="flex flex-col items-center px-4 py-10 text-center">
        <span class="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600"><DynamicIcon name="AlertCircle" :size="20" /></span>
        <p class="mt-3 text-sm font-medium text-ink">We couldn't load this enquiry</p>
        <p class="mt-1 text-sm text-muted">{{ detailError }}</p>
        <button type="button" class="btn btn-outline btn-sm mt-4" @click="loadDetail"><DynamicIcon name="RefreshCw" :size="14" /> Try again</button>
      </div>

      <!-- Detail -->
      <div v-else-if="detail" class="space-y-5">
        <!-- Status + contact -->
        <div class="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
          <div>
            <p class="eyebrow !text-[10px]">From</p>
            <p class="mt-1 text-base font-semibold text-ink">{{ detail.full_name }}</p>
            <div class="mt-1.5 flex flex-col gap-1 text-sm">
              <a :href="`mailto:${detail.email}`" class="inline-flex items-center gap-1.5 break-all text-brand hover:underline">
                <DynamicIcon name="Mail" :size="14" class="shrink-0" /> {{ detail.email }}
              </a>
              <a v-if="detail.phone" :href="telLink(detail.phone)" class="inline-flex items-center gap-1.5 text-slate-600 hover:text-ink">
                <DynamicIcon name="Phone" :size="14" class="shrink-0" /> {{ detail.phone }}
              </a>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <a :href="`mailto:${detail.email}?subject=${encodeURIComponent('Re: ' + (detail.subject || 'Your enquiry ' + detail.reference))}`" class="btn btn-primary btn-sm">
              <DynamicIcon name="Reply" :size="14" /> Reply by email
            </a>
            <a v-if="detail.phone" :href="waLink(detail)" target="_blank" rel="noopener" class="btn btn-outline btn-sm text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50">
              <DynamicIcon name="MessageCircle" :size="14" /> WhatsApp
            </a>
          </div>
        </div>

        <!-- Message -->
        <div class="rounded-xl border border-line bg-surface p-4">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="badge" :class="TYPE_BADGE[detail.type] || 'badge-slate'">{{ typeLabel(detail.type) }}</span>
            <span class="badge" :class="enquiryStatusBadge(detail.status)">{{ ENQUIRY_STATUS_LABELS[detail.status] || detail.status }}</span>
            <span v-if="detail.product_name" class="badge badge-blue"><DynamicIcon name="Package" :size="11" /> {{ detail.product_name }}</span>
            <span v-if="detail.service_name" class="badge badge-cyan"><DynamicIcon name="Wrench" :size="11" /> {{ detail.service_name }}</span>
          </div>
          <h4 class="mt-3 text-sm font-semibold text-ink">{{ detail.subject || '(No subject)' }}</h4>
          <p class="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ detail.message }}</p>
        </div>

        <!-- Quote items -->
        <div v-if="detail.items && detail.items.length">
          <p class="eyebrow !text-[10px]">Requested items ({{ detail.items.length }})</p>
          <ul class="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li v-for="(it, idx) in detail.items" :key="idx" class="flex items-center justify-between gap-3 bg-white px-3.5 py-2.5 text-sm">
              <div class="min-w-0">
                <p class="truncate font-medium text-ink">{{ it.name }}</p>
                <p class="text-xs text-slate-500">
                  <template v-if="it.sku">SKU {{ it.sku }} · </template>Qty {{ it.quantity }}<template v-if="it.price"> · {{ formatMoney(it.price) }} each</template>
                </p>
              </div>
              <span v-if="it.price" class="shrink-0 font-semibold text-ink">{{ formatMoney(it.price * it.quantity) }}</span>
            </li>
          </ul>
        </div>

        <!-- Update status / notes -->
        <form id="enquiry-detail-form" class="space-y-4 border-t border-line pt-4" novalidate @submit.prevent="saveDetail">
          <div>
            <label class="label" for="enq-status">Status</label>
            <select id="enq-status" v-model="detailForm.status" class="select" :class="detailErrors.status ? 'input-invalid' : ''">
              <option v-for="s in ENQUIRY_STATUSES" :key="s" :value="s">{{ ENQUIRY_STATUS_LABELS[s] }}</option>
            </select>
            <p v-if="detailErrors.status" class="field-error">{{ detailErrors.status }}</p>
          </div>
          <div>
            <label class="label" for="enq-notes">
              Internal notes
              <span class="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Staff only</span>
            </label>
            <textarea
              id="enq-notes"
              v-model="detailForm.internal_notes"
              class="textarea !min-h-[100px]"
              :class="detailErrors.internal_notes ? 'input-invalid' : ''"
              maxlength="5000"
              placeholder="What did you quote? Who replied? Any follow-up needed?"
            />
            <p v-if="detailErrors.internal_notes" class="field-error">{{ detailErrors.internal_notes }}</p>
            <p v-else class="mt-1.5 text-xs text-muted">Only visible to staff — customers never see these notes.</p>
          </div>
        </form>

        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <button
            type="button"
            class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
            @click="askDelete(detail)"
          >
            <DynamicIcon name="Trash2" :size="14" /> Delete enquiry
          </button>
          <div class="flex items-center gap-2">
            <button type="button" class="btn btn-outline" @click="detailOpen = false">Close</button>
            <button type="submit" form="enquiry-detail-form" class="btn btn-primary" :disabled="savingDetail || !detailDirty">
              <DynamicIcon :name="savingDetail ? 'LoaderCircle' : 'Save'" :size="16" :class="savingDetail ? 'animate-spin' : ''" />
              {{ savingDetail ? 'Saving…' : 'Save changes' }}
            </button>
          </div>
        </div>
      </div>

      <template v-if="detail && !detailLoading" #footer>
        <div class="flex w-full flex-wrap items-center gap-2">
          <span class="mr-auto text-xs text-slate-500">Quick status:</span>
          <button
            v-for="s in ENQUIRY_STATUSES"
            :key="s"
            type="button"
            class="btn btn-sm border"
            :class="detail.status === s ? 'border-night bg-night text-white' : 'border-line bg-white text-slate-600 hover:border-slate-300'"
            :disabled="quickBusy === detail.id || detail.status === s"
            @click="quickStatus(detail, s)"
          >
            {{ ENQUIRY_STATUS_LABELS[s] }}
          </button>
        </div>
      </template>
    </AppModal>

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      confirm-label="Delete enquiry"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
