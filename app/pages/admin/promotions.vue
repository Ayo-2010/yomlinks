<script setup lang="ts">
import type { Promotion } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'promotions:manage' })
useHead({ title: 'Promotions — Yomlinks Admin' })

const toast = useToast()

const { data, error, status, refresh } = await useAsyncData('admin-promotions', async () => {
  const res = await adminFetch<{ promotions: Promotion[] }>('/api/admin/promotions')
  return res.promotions.map((p) => ({ ...p, is_active: !!p.is_active }))
})

const promotions = computed<Promotion[]>(() => data.value ?? [])
const loading = computed(() => status.value === 'pending')

type PromoState = 'live' | 'scheduled' | 'expired' | 'inactive'

/** Mirrors the storefront rule: active = 1, starts_at <= today, ends_at >= today (date part only). */
function stateOf(p: Promotion): PromoState {
  if (!p.is_active) return 'inactive'
  const today = todayInputValue()
  const start = (p.starts_at || '').slice(0, 10)
  const end = (p.ends_at || '').slice(0, 10)
  if (start && start > today) return 'scheduled'
  if (end && end < today) return 'expired'
  return 'live'
}

const STATE_META: Record<PromoState, { label: string; badge: string; hint: string }> = {
  live: { label: 'Live', badge: 'badge-green', hint: 'Visible on the homepage right now.' },
  scheduled: { label: 'Scheduled', badge: 'badge-blue', hint: 'Will appear automatically once the start date arrives.' },
  expired: { label: 'Expired', badge: 'badge-slate', hint: 'Past its end date — hidden from the storefront.' },
  inactive: { label: 'Inactive', badge: 'badge-slate', hint: 'Switched off — hidden from the storefront.' }
}

const THEME_GRADIENT: Record<string, string> = {
  blue: 'from-brand via-blue-500 to-cyan',
  dark: 'from-night via-slate-800 to-slate-700',
  cyan: 'from-cyan via-sky-500 to-blue-500',
  amber: 'from-amber-500 via-orange-500 to-rose-500'
}

const rows = computed(() =>
  promotions.value.map((p) => ({ promotion: p, state: stateOf(p), meta: STATE_META[stateOf(p)] }))
)

const stats = computed(() => {
  const counts: Record<PromoState, number> = { live: 0, scheduled: 0, expired: 0, inactive: 0 }
  for (const r of rows.value) counts[r.state]++
  return counts
})

/* ---------- Create / edit ---------- */
const modalOpen = ref(false)
const editing = ref<Promotion | null>(null)

function openCreate() {
  editing.value = null
  modalOpen.value = true
}
function openEdit(p: Promotion) {
  editing.value = p
  modalOpen.value = true
}

/* ---------- Quick active toggle ---------- */
const togglingId = ref('')

async function toggleActive(p: Promotion) {
  if (togglingId.value) return
  togglingId.value = p.id
  try {
    const body = {
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      badge: p.badge,
      discount_text: p.discount_text,
      image_url: p.image_url,
      cta_label: p.cta_label,
      cta_url: p.cta_url,
      theme: p.theme,
      display_order: p.display_order,
      is_active: !p.is_active,
      starts_at: p.starts_at,
      ends_at: p.ends_at
    }
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/promotions/${p.id}`, { method: 'PUT', body })
    toast.success(p.is_active ? 'Promotion deactivated' : 'Promotion activated', res.message || 'Saved.')
    await refresh()
  } catch (err) {
    toast.error('Could not update promotion', apiError(err).message)
  } finally {
    togglingId.value = ''
  }
}

/* ---------- Delete ---------- */
const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  loading: false,
  target: null as Promotion | null
})

function askDelete(p: Promotion) {
  confirmState.target = p
  confirmState.title = `Delete “${p.title}”?`
  confirmState.message = 'This permanently removes the promotion from the homepage and admin. This cannot be undone. To hide it temporarily, deactivate it instead.'
  confirmState.open = true
}

async function runDelete() {
  const p = confirmState.target
  if (!p) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/promotions/${p.id}`, { method: 'DELETE' })
    toast.success('Promotion deleted', res.message || 'The promotion was removed.')
    await refresh()
  } catch (err) {
    toast.error('Promotion not deleted', apiError(err).message)
  } finally {
    confirmState.open = false
    confirmState.loading = false
    confirmState.target = null
  }
}

function dateRange(p: Promotion): string {
  const start = (p.starts_at || '').slice(0, 10)
  const end = (p.ends_at || '').slice(0, 10)
  if (start && end) return `${formatDate(start)} – ${formatDate(end)}`
  if (start) return `From ${formatDate(start)}`
  if (end) return `Until ${formatDate(end)}`
  return 'Always on'
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Marketing"
      title="Promotions"
      description="Seasonal offers, price drops and announcements shown in the homepage promotions section. Promotions outside their start and end dates are hidden automatically."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <NuxtLink to="/" target="_blank" class="btn btn-outline btn-sm">
          <DynamicIcon name="ExternalLink" :size="15" /> View homepage
        </NuxtLink>
        <button type="button" class="btn btn-primary btn-sm" @click="openCreate()">
          <DynamicIcon name="Plus" :size="15" /> Add promotion
        </button>
      </template>
    </AdminPageHeader>

    <!-- Stats -->
    <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Live now</p>
        <p class="mt-0.5 text-xl font-semibold text-emerald-600">{{ stats.live }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Scheduled</p>
        <p class="mt-0.5 text-xl font-semibold text-brand">{{ stats.scheduled }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Expired</p>
        <p class="mt-0.5 text-xl font-semibold text-slate-500">{{ stats.expired }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Inactive</p>
        <p class="mt-0.5 text-xl font-semibold text-slate-500">{{ stats.inactive }}</p>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the promotions</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- List -->
    <div v-else-if="rows.length" class="grid gap-4 lg:grid-cols-2" :class="loading ? 'opacity-60' : ''">
      <article v-for="r in rows" :key="r.promotion.id" class="admin-card flex flex-col overflow-hidden">
        <!-- Preview banner -->
        <div class="relative flex h-36 items-end overflow-hidden bg-gradient-to-br p-4" :class="THEME_GRADIENT[r.promotion.theme] || THEME_GRADIENT.blue">
          <img v-if="r.promotion.image_url" :src="r.promotion.image_url" alt="" class="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
          <div class="relative min-w-0 text-white">
            <div class="flex flex-wrap items-center gap-1.5">
              <span v-if="r.promotion.badge" class="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase backdrop-blur-sm">{{ r.promotion.badge }}</span>
              <span v-if="r.promotion.discount_text" class="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-ink">{{ r.promotion.discount_text }}</span>
            </div>
            <h3 class="mt-1.5 truncate text-lg font-semibold tracking-[-0.02em]">{{ r.promotion.title }}</h3>
            <p v-if="r.promotion.subtitle" class="truncate text-xs text-white/80">{{ r.promotion.subtitle }}</p>
          </div>
          <span class="badge absolute top-3 right-3 !bg-white/95" :class="r.meta.badge">{{ r.meta.label }}</span>
        </div>

        <div class="flex flex-1 flex-col p-4 sm:p-5">
          <p class="line-clamp-2 text-[13px] leading-relaxed text-muted">{{ r.promotion.description }}</p>

          <dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div class="flex items-center gap-1.5 text-slate-500">
              <DynamicIcon name="Calendar" :size="13" class="shrink-0" />
              <span class="truncate">{{ dateRange(r.promotion) }}</span>
            </div>
            <div class="flex items-center gap-1.5 text-slate-500">
              <DynamicIcon name="BadgePercent" :size="13" class="shrink-0" />
              <span class="truncate">{{ r.promotion.cta_label }} → <span class="font-mono">{{ r.promotion.cta_url }}</span></span>
            </div>
            <div class="flex items-center gap-1.5 text-slate-500">
              <DynamicIcon name="Palette" :size="13" class="shrink-0" />
              <span class="truncate capitalize">{{ r.promotion.theme }} theme · order #{{ r.promotion.display_order }}</span>
            </div>
            <div class="flex items-center gap-1.5 text-slate-500">
              <DynamicIcon name="Info" :size="13" class="shrink-0" />
              <span class="truncate">{{ r.meta.hint }}</span>
            </div>
          </dl>

          <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="togglingId === r.promotion.id" @click="toggleActive(r.promotion)">
              <DynamicIcon :name="togglingId === r.promotion.id ? 'LoaderCircle' : r.promotion.is_active ? 'EyeOff' : 'Eye'" :size="14" :class="togglingId === r.promotion.id ? 'animate-spin' : ''" />
              {{ r.promotion.is_active ? 'Deactivate' : 'Activate' }}
            </button>
            <div class="flex items-center gap-1">
              <button type="button" class="btn btn-outline btn-sm" @click="openEdit(r.promotion)">
                <DynamicIcon name="Pencil" :size="14" /> Edit
              </button>
              <button
                type="button"
                class="btn-icon h-9 w-9 rounded-lg hover:bg-red-50 hover:text-red-600"
                title="Delete promotion"
                :aria-label="`Delete ${r.promotion.title}`"
                @click="askDelete(r.promotion)"
              >
                <DynamicIcon name="Trash2" :size="15" />
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- Empty -->
    <div v-else-if="!loading" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <DynamicIcon name="Megaphone" :size="24" />
      </span>
      <h3 class="mt-4 text-base font-semibold text-ink">No promotions yet</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">
        Create a promotion to highlight a price drop, a new arrival or a seasonal offer. Only advertise discounts you are actually running — the homepage section is hidden until a promotion is live.
      </p>
      <button type="button" class="btn btn-primary mt-5" @click="openCreate()">
        <DynamicIcon name="Plus" :size="16" /> Add your first promotion
      </button>
    </div>

    <PromotionFormModal v-model="modalOpen" :promotion="editing" @saved="refresh()" />

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      confirm-label="Delete promotion"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
