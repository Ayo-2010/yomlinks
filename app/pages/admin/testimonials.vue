<script setup lang="ts">
import type { Testimonial } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'testimonials:manage' })
useHead({ title: 'Testimonials — Yomlinks Admin' })

interface TestimonialsResponse {
  testimonials: Testimonial[]
  counts: Record<string, number>
}

const toast = useToast()

const { query: q, set } = useAdminListQuery({ status: 'all' })

const apiQuery = computed(() => ({ status: q.value.status !== 'all' ? q.value.status : undefined }))

const { data, status, refresh, error } = await useAsyncData('admin-testimonials', () =>
  adminFetch<TestimonialsResponse>(`/api/admin/testimonials${toQuery(apiQuery.value)}`), { watch: [apiQuery] })

const testimonials = computed<Testimonial[]>(() => data.value?.testimonials ?? [])
const counts = computed(() => data.value?.counts ?? { all: 0, pending: 0, approved: 0, rejected: 0 })
const loading = computed(() => status.value === 'pending')

const TABS = [
  { value: 'all', label: 'All reviews' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' }
]

/* ---------- Add ---------- */
const addOpen = ref(false)

/* ---------- Row actions ---------- */
const busy = ref('')

async function update(t: Testimonial, body: { status?: string; is_featured?: boolean }, actionKey: string, successTitle: string) {
  if (busy.value) return
  busy.value = `${t.id}:${actionKey}`
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/testimonials/${t.id}`, { method: 'PUT', body })
    toast.success(successTitle, res.message || 'Saved.')
    await refresh()
  } catch (err) {
    toast.error('Could not update testimonial', apiError(err).message)
  } finally {
    busy.value = ''
  }
}

function approve(t: Testimonial) {
  update(t, { status: 'approved', is_featured: t.status === 'approved' ? t.is_featured : false }, 'approve', 'Review approved')
}

function reject(t: Testimonial) {
  update(t, { status: 'rejected', is_featured: false }, 'reject', 'Review rejected')
}

function toggleFeatured(t: Testimonial) {
  update(t, { status: t.status, is_featured: !t.is_featured }, 'feature', t.is_featured ? 'Removed from featured' : 'Marked as featured')
}

/* ---------- Delete ---------- */
const confirmState = reactive({
  open: false,
  loading: false,
  target: null as Testimonial | null
})

function askDelete(t: Testimonial) {
  confirmState.target = t
  confirmState.open = true
}

const deleteMessage = computed(() => {
  const t = confirmState.target
  if (!t) return ''
  return `The ${t.rating}-star review from ${t.customer_name} will be permanently deleted from the storefront and admin. If you only want to hide it, reject it instead.`
})

async function runDelete() {
  const t = confirmState.target
  if (!t) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' })
    toast.success('Testimonial deleted', res.message || 'The review was removed.')
    await refresh()
  } catch (err) {
    toast.error('Testimonial not deleted', apiError(err).message)
  } finally {
    confirmState.open = false
    confirmState.loading = false
    confirmState.target = null
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Content & Trust"
      title="Testimonials"
      description="Moderate reviews customers submit from the storefront. Only approved reviews appear on the homepage, so nothing goes live without your say-so."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="addOpen = true">
          <DynamicIcon name="Plus" :size="15" /> Add testimonial
        </button>
      </template>
    </AdminPageHeader>

    <!-- Authenticity note -->
    <div class="mb-4 flex items-start gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-[13px] leading-relaxed text-slate-600">
      <DynamicIcon name="ShieldCheck" :size="17" class="mt-0.5 shrink-0 text-brand" />
      <p>
        The storefront only shows reviews that are approved here. Keep it honest — publish genuine feedback from real customers, and reject spam, abusive content or anything you cannot verify.
      </p>
    </div>

    <!-- Tabs -->
    <div class="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter testimonials by status">
      <button
        v-for="t in TABS"
        :key="t.value"
        type="button"
        role="tab"
        :aria-selected="q.status === t.value"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-medium transition"
        :class="q.status === t.value ? 'border-night bg-night text-white shadow-sm' : 'border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink'"
        @click="set({ status: t.value })"
      >
        {{ t.label }}
        <span
          class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
          :class="q.status === t.value ? 'bg-white/15 text-white' : (counts[t.value] ?? 0) > 0 ? 'bg-slate-100 text-slate-600' : 'bg-slate-50 text-slate-400'"
        >{{ counts[t.value] ?? 0 }}</span>
      </button>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the testimonials</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- List -->
    <div v-else-if="testimonials.length" class="grid gap-4 lg:grid-cols-2" :class="loading ? 'opacity-60' : ''">
      <article v-for="t in testimonials" :key="t.id" class="admin-card flex flex-col p-4 sm:p-5">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
              <img v-if="t.image_url" :src="t.image_url" :alt="t.customer_name" class="h-full w-full object-cover" />
              <template v-else>{{ initials(t.customer_name) }}</template>
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <h3 class="truncate text-sm font-semibold text-ink">{{ t.customer_name }}</h3>
                <span class="badge" :class="testimonialStatusBadge(t.status)">{{ t.status }}</span>
                <span v-if="t.is_featured && t.status === 'approved'" class="badge badge-amber"><DynamicIcon name="Star" :size="11" /> Featured</span>
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-2">
                <StarRating :rating="t.rating" :size="13" />
                <span class="text-[11px] text-slate-400" :title="formatDateTime(t.created_at)">Submitted {{ timeAgo(t.created_at) }}</span>
              </div>
            </div>
          </div>
          <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-300">
            <DynamicIcon name="Quote" :size="16" />
          </span>
        </div>

        <p class="mt-3.5 flex-1 text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ t.review }}</p>

        <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span v-if="t.product_service" class="inline-flex items-center gap-1 font-medium text-slate-600">
            <DynamicIcon name="Package" :size="12" /> {{ t.product_service }}
          </span>
          <span v-if="t.email" class="inline-flex items-center gap-1 break-all">
            <DynamicIcon name="Mail" :size="12" /> {{ t.email }}
          </span>
          <span v-else class="text-slate-400">No email provided</span>
        </div>

        <!-- Actions -->
        <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <template v-if="t.status !== 'approved'">
              <button type="button" class="btn btn-primary btn-sm" :disabled="!!busy" @click="approve(t)">
                <DynamicIcon :name="busy === `${t.id}:approve` ? 'LoaderCircle' : 'Check'" :size="14" :class="busy === `${t.id}:approve` ? 'animate-spin' : ''" /> Approve
              </button>
            </template>
            <template v-else>
              <button type="button" class="btn btn-outline btn-sm" :disabled="!!busy" @click="toggleFeatured(t)">
                <DynamicIcon :name="busy === `${t.id}:feature` ? 'LoaderCircle' : 'Star'" :size="14" :class="busy === `${t.id}:feature` ? 'animate-spin' : ''" />
                {{ t.is_featured ? 'Unfeature' : 'Feature' }}
              </button>
            </template>
            <button
              v-if="t.status !== 'rejected'"
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="!!busy"
              @click="reject(t)"
            >
              <DynamicIcon :name="busy === `${t.id}:reject` ? 'LoaderCircle' : 'Ban'" :size="14" :class="busy === `${t.id}:reject` ? 'animate-spin' : ''" /> Reject
            </button>
            <button v-if="t.status === 'rejected'" type="button" class="btn btn-ghost btn-sm" :disabled="!!busy" @click="approve(t)">
              <DynamicIcon name="RotateCcw" :size="14" /> Restore &amp; approve
            </button>
          </div>
          <button
            type="button"
            class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
            title="Delete testimonial"
            :aria-label="`Delete testimonial from ${t.customer_name}`"
            @click="askDelete(t)"
          >
            <DynamicIcon name="Trash2" :size="15" />
          </button>
        </div>
      </article>
    </div>

    <!-- Empty -->
    <div v-else-if="!loading" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <DynamicIcon name="MessageSquareQuote" :size="24" />
      </span>
      <template v-if="q.status === 'pending'">
        <h3 class="mt-4 text-base font-semibold text-ink">Nothing waiting for moderation</h3>
        <p class="mt-1.5 max-w-sm text-sm text-muted">New reviews submitted by customers will appear here for you to approve or reject.</p>
      </template>
      <template v-else-if="q.status === 'approved'">
        <h3 class="mt-4 text-base font-semibold text-ink">No approved reviews yet</h3>
        <p class="mt-1.5 max-w-sm text-sm text-muted">Approve genuine reviews from real customers — or add one you received in store — to show social proof on the storefront.</p>
      </template>
      <template v-else-if="q.status === 'rejected'">
        <h3 class="mt-4 text-base font-semibold text-ink">No rejected reviews</h3>
        <p class="mt-1.5 max-w-sm text-sm text-muted">Reviews you reject are kept here in case you change your mind.</p>
      </template>
      <template v-else>
        <h3 class="mt-4 text-base font-semibold text-ink">No testimonials yet</h3>
        <p class="mt-1.5 max-w-md text-sm text-muted">
          The storefront will not invent reviews — it only shows feedback you have approved. When customers share their experience, approve it here, or add a review you received in person.
        </p>
        <button type="button" class="btn btn-primary mt-5" @click="addOpen = true"><DynamicIcon name="Plus" :size="16" /> Add a testimonial</button>
      </template>
      <button v-if="q.status !== 'all'" type="button" class="btn btn-outline mt-3" @click="set({ status: 'all' })">View all reviews</button>
    </div>

    <TestimonialFormModal v-model="addOpen" @saved="refresh()" />

    <ConfirmDialog
      v-model="confirmState.open"
      title="Delete this testimonial?"
      :message="deleteMessage"
      confirm-label="Delete testimonial"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
