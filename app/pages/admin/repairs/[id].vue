<script setup lang="ts">
import { REPAIR_STATUSES, REPAIR_STATUS_LABELS, type RepairRequest, type RepairStatus } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'repairs:manage' })

interface RepairResponse {
  repair: RepairRequest
  message?: string
}

const route = useRoute()
const router = useRouter()
const toast = useToast()
const id = computed(() => String(route.params.id || ''))

const { data, error, refresh } = await useAsyncData(`admin-repair-${id.value}`, () => adminFetch<RepairResponse>(`/api/admin/repairs/${id.value}`), {
  watch: [id]
})

const repair = computed<RepairRequest | null>(() => data.value?.repair ?? null)

const notFoundError = computed(() => {
  const e = error.value as { statusCode?: number; status?: number; data?: { statusCode?: number } } | null
  if (!e) return false
  return (e.statusCode ?? e.status ?? e.data?.statusCode) === 404
})

useHead(() => ({
  title: repair.value ? `${repair.value.reference} — Repair — Yomlinks Admin` : 'Repair request — Yomlinks Admin'
}))

/* ---------- Update form ---------- */
const form = reactive({
  status: 'received' as RepairStatus,
  technician: '',
  estimated_completion: '',
  customerNote: '',
  internal_notes: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)
const savedStatus = ref<RepairStatus>('received')

function toDateInput(value: string | null | undefined): string {
  if (!value) return ''
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : value.slice(0, 10)
}

function hydrate(r: RepairRequest) {
  form.status = r.status
  savedStatus.value = r.status
  form.technician = r.technician || ''
  form.estimated_completion = toDateInput(r.estimated_completion)
  form.customerNote = ''
  form.internal_notes = r.internal_notes || ''
  errors.value = {}
  formError.value = ''
}

watch(
  repair,
  (r) => {
    if (r) hydrate(r)
  },
  { immediate: true }
)

const statusChanged = computed(() => !!repair.value && form.status !== repair.value.status)
const hasChanges = computed(() => {
  const r = repair.value
  if (!r) return false
  return (
    form.status !== r.status ||
    (form.technician || '').trim() !== (r.technician || '') ||
    form.estimated_completion !== toDateInput(r.estimated_completion) ||
    (form.internal_notes || '').trim() !== (r.internal_notes || '') ||
    form.customerNote.trim().length > 0
  )
})

/** Exactly what the customer will see on the tracking timeline if we save now. */
const customerPreview = computed(() => {
  const note = form.customerNote.trim()
  if (note) return { status: form.status, text: note, custom: true }
  if (statusChanged.value) {
    return { status: form.status, text: `Status updated to: ${REPAIR_STATUS_LABELS[form.status]}.`, custom: false }
  }
  return null
})

const statusHistory = computed(() => [...(repair.value?.history ?? [])].reverse())

async function save() {
  if (saving.value || !repair.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  if (!REPAIR_STATUSES.includes(form.status)) fields.status = 'Choose a valid repair status.'
  if (form.estimated_completion && !/^\d{4}-\d{2}-\d{2}$/.test(form.estimated_completion)) fields.estimated_completion = 'Enter a valid date.'
  if (form.technician.trim().length > 100) fields.technician = 'Technician name is too long.'
  if (form.customerNote.trim().length > 1500) fields.customerNote = 'Keep customer updates under 1,500 characters.'
  if (form.internal_notes.trim().length > 5000) fields.internal_notes = 'Internal notes are too long.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  if (!hasChanges.value) {
    toast.info('Nothing to save', 'Change the status, note or details before saving.')
    return
  }
  saving.value = true
  try {
    const res = await adminFetch<RepairResponse & { ok: boolean }>(`/api/admin/repairs/${repair.value.id}`, {
      method: 'PUT',
      body: {
        status: form.status,
        customerNote: form.customerNote.trim(),
        internal_notes: form.internal_notes.trim(),
        technician: form.technician.trim(),
        estimated_completion: form.estimated_completion
      }
    })
    toast.success('Repair updated', res.message || 'The repair request was saved.')
    // Apply the fresh record locally so the form resets without losing scroll position, then sync.
    if (res.repair) {
      data.value = { repair: res.repair }
      hydrate(res.repair)
    }
    await refresh()
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}

function resetForm() {
  if (repair.value) hydrate(repair.value)
}

/* ---------- Helpers ---------- */
function deviceLabel(r: RepairRequest): string {
  return [r.device_brand, r.device_model].filter(Boolean).join(' ') || r.device_type || 'Device'
}

const trackUrl = computed(() => {
  if (!repair.value) return ''
  const base = import.meta.client ? window.location.origin : ''
  return `${base}/repairs/track?reference=${encodeURIComponent(repair.value.reference)}`
})

async function copyTrackLink() {
  if (!trackUrl.value) return
  try {
    await navigator.clipboard.writeText(trackUrl.value)
    toast.success('Tracking link copied', 'Share it with the customer so they can follow this repair.')
  } catch {
    toast.error('Could not copy link', 'Copy it manually from the address bar of the tracking page.')
  }
}

const lightbox = ref('')
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Repairs & Services"
      :title="repair ? `Repair ${repair.reference}` : 'Repair request'"
      :description="repair ? `Received ${formatDateTime(repair.created_at)} · last updated ${timeAgo(repair.updated_at)}` : 'Review the request and keep the customer informed of progress.'"
    >
      <template #meta>
        <div v-if="repair" class="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span class="badge" :class="repairStatusBadge(repair.status)">{{ REPAIR_STATUS_LABELS[repair.status] || repair.status }}</span>
          <span v-if="repair.estimated_completion" class="badge badge-blue">
            <DynamicIcon name="Calendar" :size="12" /> ETA {{ formatDate(repair.estimated_completion) }}
          </span>
          <span v-if="repair.technician" class="badge badge-slate">
            <DynamicIcon name="UserCog" :size="12" /> {{ repair.technician }}
          </span>
        </div>
      </template>
      <template #actions>
        <NuxtLink to="/admin/repairs" class="btn btn-outline btn-sm">
          <DynamicIcon name="ArrowLeft" :size="15" /> All repairs
        </NuxtLink>
        <button type="button" class="btn btn-outline btn-sm" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" /> Refresh
        </button>
      </template>
    </AdminPageHeader>

    <!-- Load error -->
    <div v-if="error && !repair" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl" :class="notFoundError ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'">
        <DynamicIcon :name="notFoundError ? 'Wrench' : 'AlertCircle'" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">{{ notFoundError ? 'This repair request no longer exists' : "We couldn't load this repair request" }}</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">
        {{ notFoundError ? 'It may have been deleted. Go back to the list to find other requests.' : apiError(error).message }}
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-2.5">
        <NuxtLink to="/admin/repairs" class="btn btn-primary"><DynamicIcon name="ArrowLeft" :size="16" /> Back to repairs</NuxtLink>
        <button v-if="!notFoundError" type="button" class="btn btn-outline" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
      </div>
    </div>

    <!-- Skeleton -->
    <div v-else-if="!repair" class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div class="space-y-5">
        <div class="admin-card h-64 animate-pulse" />
        <div class="admin-card h-80 animate-pulse" />
      </div>
      <div class="admin-card h-[520px] animate-pulse" />
    </div>

    <!-- Content -->
    <div v-else class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <!-- Left column -->
      <div class="space-y-5">
        <!-- Customer & device -->
        <section class="admin-card p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="eyebrow !text-[10px]">Customer</p>
              <h3 class="mt-1 text-lg font-semibold tracking-[-0.02em] text-ink">{{ repair.full_name }}</h3>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <a :href="telLink(repair.phone)" class="btn btn-outline btn-sm"><DynamicIcon name="Phone" :size="14" /> Call</a>
              <a :href="`mailto:${repair.email}`" class="btn btn-outline btn-sm"><DynamicIcon name="Mail" :size="14" /> Email</a>
              <a
                :href="whatsappLink(repair.phone, `Hello ${repair.full_name}, regarding your repair ${repair.reference} (${repair.device_type} ${deviceLabel(repair)})…`)"
                target="_blank"
                rel="noopener"
                class="btn btn-outline btn-sm text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50"
              >
                <DynamicIcon name="MessageCircle" :size="14" /> WhatsApp
              </a>
            </div>
          </div>

          <dl class="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs font-medium text-slate-500">Phone</dt>
              <dd class="mt-0.5 font-medium text-ink">{{ repair.phone || '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Email</dt>
              <dd class="mt-0.5 font-medium break-all text-ink">{{ repair.email || '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Preferred date</dt>
              <dd class="mt-0.5 font-medium text-ink">{{ repair.preferred_date ? formatDate(repair.preferred_date) : 'No preference' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Reference</dt>
              <dd class="mt-0.5 font-mono text-[13px] font-semibold text-ink">{{ repair.reference }}</dd>
            </div>
          </dl>
        </section>

        <!-- Reported problem -->
        <section class="admin-card p-5">
          <p class="eyebrow !text-[10px]">Reported problem</p>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <span class="badge badge-slate">{{ repair.device_type }}</span>
            <span class="badge badge-blue">{{ deviceLabel(repair) }}</span>
            <span class="badge badge-amber">{{ repair.problem_category || 'Uncategorised' }}</span>
          </div>
          <p class="mt-3.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ repair.problem_description || 'The customer did not add a description.' }}</p>

          <div v-if="repair.notes" class="mt-4 rounded-xl border border-line bg-surface p-3.5">
            <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Customer notes</p>
            <p class="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ repair.notes }}</p>
          </div>

          <div v-if="repair.image_urls.length" class="mt-4">
            <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Photos from the customer ({{ repair.image_urls.length }})</p>
            <div class="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              <button
                v-for="(url, i) in repair.image_urls"
                :key="url + i"
                type="button"
                class="group relative aspect-square overflow-hidden rounded-xl border border-line bg-slate-50"
                :aria-label="`Open photo ${i + 1} in a new tab`"
                @click="lightbox = url"
              >
                <img :src="url" :alt="`Photo ${i + 1} of the reported issue`" class="h-full w-full object-cover transition group-hover:scale-[1.03]" />
                <span class="absolute inset-0 grid place-items-center bg-night/0 text-white opacity-0 transition group-hover:bg-night/35 group-hover:opacity-100">
                  <DynamicIcon name="ZoomIn" :size="20" />
                </span>
              </button>
            </div>
          </div>
        </section>

        <!-- Status history -->
        <section class="admin-card p-5">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="eyebrow !text-[10px]">Timeline</p>
              <h3 class="mt-1 text-base font-semibold text-ink">Status history</h3>
            </div>
            <span class="badge badge-slate">{{ repair.history?.length ?? 0 }} update{{ (repair.history?.length ?? 0) === 1 ? '' : 's' }}</span>
          </div>

          <ol v-if="statusHistory.length" class="mt-4 space-y-0">
            <li v-for="(h, idx) in statusHistory" :key="h.id" class="relative flex gap-3.5 pb-5 last:pb-0">
              <span v-if="idx < statusHistory.length - 1" class="absolute top-3 bottom-0 left-[7px] w-px bg-line" aria-hidden="true" />
              <span
                class="relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-[3px] border-white ring-2"
                :class="idx === 0 ? 'bg-brand ring-brand/30' : 'bg-slate-300 ring-slate-200'"
              />
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p class="text-sm font-semibold text-ink">{{ REPAIR_STATUS_LABELS[h.status] || h.status }}</p>
                  <p class="text-[11px] whitespace-nowrap text-slate-400" :title="formatDateTime(h.created_at)">{{ formatDateTime(h.created_at) }}</p>
                </div>
                <p v-if="h.note" class="mt-1 text-[13px] leading-relaxed whitespace-pre-line text-slate-600">{{ h.note }}</p>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span class="badge" :class="h.is_customer_visible ? 'badge-green' : 'badge-slate'">
                    <DynamicIcon :name="h.is_customer_visible ? 'Eye' : 'EyeOff'" :size="11" />
                    {{ h.is_customer_visible ? 'Visible to customer' : 'Internal only' }}
                  </span>
                  <span v-if="!h.note" class="text-[11px] text-slate-400">Automatic status update</span>
                </div>
              </div>
            </li>
          </ol>
          <p v-else class="mt-3 text-sm text-muted">No history has been recorded yet.</p>
        </section>
      </div>

      <!-- Right column: update form -->
      <div class="space-y-5 xl:sticky xl:top-24">
        <form class="admin-card p-5" novalidate @submit.prevent="save">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="eyebrow !text-[10px]">Manage repair</p>
              <h3 class="mt-1 text-base font-semibold text-ink">Update progress</h3>
            </div>
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg"
              title="Copy customer tracking link"
              aria-label="Copy customer tracking link"
              @click="copyTrackLink"
            >
              <DynamicIcon name="Send" :size="15" />
            </button>
          </div>

          <div v-if="formError" class="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
            <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <div class="mt-4 space-y-4">
            <div>
              <label class="label" for="repair-status">Repair stage <span class="text-danger">*</span></label>
              <select id="repair-status" v-model="form.status" class="select" :class="errors.status ? 'input-invalid' : ''">
                <option v-for="s in REPAIR_STATUSES" :key="s" :value="s">{{ REPAIR_STATUS_LABELS[s] }}</option>
              </select>
              <p v-if="errors.status" class="field-error">{{ errors.status }}</p>
              <p v-else-if="statusChanged" class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-blue-700">
                <DynamicIcon name="Info" :size="13" /> Stage changes from “{{ REPAIR_STATUS_LABELS[savedStatus] }}” to “{{ REPAIR_STATUS_LABELS[form.status] }}”. The customer timeline is updated.
              </p>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label" for="repair-tech">Technician</label>
                <input
                  id="repair-tech"
                  v-model="form.technician"
                  type="text"
                  class="input"
                  :class="errors.technician ? 'input-invalid' : ''"
                  maxlength="100"
                  placeholder="Assigned to…"
                />
                <p v-if="errors.technician" class="field-error">{{ errors.technician }}</p>
              </div>
              <div>
                <label class="label" for="repair-eta">Est. completion</label>
                <input
                  id="repair-eta"
                  v-model="form.estimated_completion"
                  type="date"
                  class="input"
                  :class="errors.estimated_completion ? 'input-invalid' : ''"
                />
                <p v-if="errors.estimated_completion" class="field-error">{{ errors.estimated_completion }}</p>
              </div>
            </div>

            <div>
              <label class="label" for="repair-note">Customer update</label>
              <textarea
                id="repair-note"
                v-model="form.customerNote"
                class="textarea !min-h-[92px]"
                :class="errors.customerNote ? 'input-invalid' : ''"
                maxlength="1500"
                placeholder="e.g. Diagnosis complete — the charging port needs replacing. We've ordered the part and expect it by Friday."
              />
              <p v-if="errors.customerNote" class="field-error">{{ errors.customerNote }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Shown to the customer on their tracking page and added to the repair timeline. Leave blank to only change the stage.</p>
            </div>

            <!-- Customer preview -->
            <div v-if="customerPreview" class="rounded-xl border border-blue-200 bg-brand-soft/60 p-3.5">
              <p class="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-blue-800 uppercase">
                <DynamicIcon name="Eye" :size="13" /> Customer will see
              </p>
              <div class="mt-2 flex items-start gap-2.5 rounded-lg bg-white p-3">
                <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-ink">{{ REPAIR_STATUS_LABELS[customerPreview.status] }}</p>
                  <p class="mt-0.5 text-[13px] leading-relaxed whitespace-pre-line text-slate-600">{{ customerPreview.text }}</p>
                  <p class="mt-1 text-[11px] text-slate-400">Just now · {{ repair.reference }}</p>
                </div>
              </div>
            </div>

            <div>
              <label class="label" for="repair-internal">
                Internal notes
                <span class="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Staff only</span>
              </label>
              <textarea
                id="repair-internal"
                v-model="form.internal_notes"
                class="textarea !min-h-[110px]"
                :class="errors.internal_notes ? 'input-invalid' : ''"
                maxlength="5000"
                placeholder="Parts ordered, serial numbers, warranty status, supplier details, etc."
              />
              <p v-if="errors.internal_notes" class="field-error">{{ errors.internal_notes }}</p>
              <p v-else class="mt-1.5 flex items-start gap-1.5 text-xs text-muted">
                <DynamicIcon name="Lock" :size="13" class="mt-0.5 shrink-0" />
                Never shown on the customer tracking page or in emails.
              </p>
            </div>
          </div>

          <div class="mt-5 flex items-center gap-2">
            <button type="submit" class="btn btn-primary flex-1" :disabled="saving || !hasChanges">
              <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
              {{ saving ? 'Saving…' : 'Save update' }}
            </button>
            <button v-if="hasChanges" type="button" class="btn btn-outline" :disabled="saving" @click="resetForm">Discard</button>
          </div>
          <p v-if="!hasChanges" class="mt-2.5 text-center text-[11px] text-slate-400">Change a field to enable saving.</p>
        </form>

        <!-- Customer tracking link -->
        <div class="admin-card p-5">
          <p class="eyebrow !text-[10px]">Customer tracking</p>
          <p class="mt-1.5 text-[13px] leading-relaxed text-muted">Customers track progress with their reference number and phone or email at:</p>
          <div class="mt-2.5 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5">
            <span class="min-w-0 flex-1 truncate font-mono text-xs text-slate-600">/repairs/track?reference={{ repair.reference }}</span>
            <button type="button" class="btn btn-outline btn-sm shrink-0" @click="copyTrackLink">
              <DynamicIcon name="Copy" :size="13" /> Copy
            </button>
          </div>
          <NuxtLink :to="`/repairs/track?reference=${encodeURIComponent(repair.reference)}`" target="_blank" class="btn btn-ghost btn-sm mt-2 -ml-2 text-brand">
            <DynamicIcon name="ExternalLink" :size="14" /> Open tracking page
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Photo lightbox -->
    <AppModal :model-value="!!lightbox" size="xl" @update:model-value="lightbox = ''">
      <img v-if="lightbox" :src="lightbox" alt="Customer photo of the reported issue" class="mx-auto max-h-[75vh] rounded-xl object-contain" />
      <div class="mt-4 flex justify-between gap-2">
        <a :href="lightbox" target="_blank" rel="noopener" class="btn btn-outline btn-sm"><DynamicIcon name="ExternalLink" :size="14" /> Open original</a>
        <button type="button" class="btn btn-primary btn-sm" @click="lightbox = ''">Close</button>
      </div>
    </AppModal>
  </div>
</template>
