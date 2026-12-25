<script setup lang="ts">
import type { Service } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'services:manage' })
useHead({ title: 'Services — Yomlinks Admin' })

const toast = useToast()

const { data, error, status, refresh } = await useAsyncData('admin-services', async () => {
  const res = await adminFetch<{ services: Service[] }>('/api/admin/services')
  return res.services.map((s) => ({ ...s, is_published: !!s.is_published, problems: s.problems ?? [], benefits: s.benefits ?? [] }))
})

const services = computed<Service[]>(() => data.value ?? [])
const loading = computed(() => status.value === 'pending')

const stats = computed(() => ({
  total: services.value.length,
  published: services.value.filter((s) => s.is_published).length,
  drafts: services.value.filter((s) => !s.is_published).length
}))

/* ---------- Create / edit ---------- */
const modalOpen = ref(false)
const editing = ref<Service | null>(null)

function openCreate() {
  editing.value = null
  modalOpen.value = true
}
function openEdit(service: Service) {
  editing.value = service
  modalOpen.value = true
}

/* ---------- Quick publish toggle ---------- */
const togglingId = ref('')

async function togglePublished(service: Service) {
  if (togglingId.value) return
  togglingId.value = service.id
  try {
    const body = {
      name: service.name,
      slug: service.slug,
      summary: service.summary,
      description: service.description,
      image_url: service.image_url,
      icon: service.icon,
      problems: service.problems,
      benefits: service.benefits,
      turnaround: service.turnaround,
      display_order: service.display_order,
      is_published: !service.is_published
    }
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/services/${service.id}`, { method: 'PUT', body })
    toast.success(service.is_published ? 'Service unpublished' : 'Service published', res.message || 'Saved.')
    await refresh()
  } catch (err) {
    toast.error('Could not update service', apiError(err).message)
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
  target: null as Service | null
})

function askDelete(service: Service) {
  confirmState.target = service
  confirmState.title = `Delete “${service.name}”?`
  confirmState.message =
    'This permanently removes the service from the storefront, the services page and any service enquiry form. This cannot be undone. If you only want to hide it, unpublish it instead.'
  confirmState.open = true
}

async function runDelete() {
  const service = confirmState.target
  if (!service) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/services/${service.id}`, { method: 'DELETE' })
    toast.success('Service deleted', res.message || 'The service was removed.')
    await refresh()
  } catch (err) {
    toast.error('Service not deleted', apiError(err).message)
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
      eyebrow="Repairs & Services"
      title="Services"
      description="The technical services your business offers — screen repairs, upgrades, setup, maintenance and more. Published services appear on the storefront."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openCreate()">
          <DynamicIcon name="Plus" :size="15" /> Add service
        </button>
      </template>
    </AdminPageHeader>

    <!-- Stats -->
    <div class="mb-4 grid grid-cols-3 gap-3">
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Total services</p>
        <p class="mt-0.5 text-xl font-semibold text-ink">{{ stats.total }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Published</p>
        <p class="mt-0.5 text-xl font-semibold text-emerald-600">{{ stats.published }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Unpublished</p>
        <p class="mt-0.5 text-xl font-semibold text-slate-500">{{ stats.drafts }}</p>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the services</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- List -->
    <div v-else-if="services.length" class="grid gap-4 lg:grid-cols-2" :class="loading ? 'opacity-60' : ''">
      <article v-for="s in services" :key="s.id" class="admin-card flex flex-col overflow-hidden">
        <div class="flex gap-4 p-4 sm:p-5">
          <span class="hidden h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-slate-50 sm:grid">
            <img v-if="s.image_url" :src="s.image_url" alt="" class="h-full w-full object-cover" />
            <DynamicIcon v-else :name="s.icon || 'Wrench'" :size="26" class="text-slate-400" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                <DynamicIcon :name="s.icon || 'Wrench'" :size="15" />
              </span>
              <h3 class="text-[15px] font-semibold text-ink">{{ s.name }}</h3>
              <span class="badge" :class="s.is_published ? 'badge-green' : 'badge-slate'">{{ s.is_published ? 'Published' : 'Unpublished' }}</span>
            </div>
            <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{{ s.summary }}</p>
            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span class="font-mono">/services/{{ s.slug }}</span>
              <span v-if="s.turnaround"><DynamicIcon name="Clock" :size="12" class="mr-0.5 inline" /> {{ s.turnaround }}</span>
              <span>Order #{{ s.display_order }}</span>
            </div>
          </div>
        </div>

        <div class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2.5 sm:px-5">
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span class="badge badge-slate">{{ s.problems.length }} problem{{ s.problems.length === 1 ? '' : 's' }}</span>
            <span class="badge badge-slate">{{ s.benefits.length }} benefit{{ s.benefits.length === 1 ? '' : 's' }}</span>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="togglingId === s.id" @click="togglePublished(s)">
              <DynamicIcon :name="togglingId === s.id ? 'LoaderCircle' : s.is_published ? 'EyeOff' : 'Eye'" :size="14" :class="togglingId === s.id ? 'animate-spin' : ''" />
              {{ s.is_published ? 'Unpublish' : 'Publish' }}
            </button>
            <a v-if="s.is_published" :href="`/services/${s.slug}`" target="_blank" rel="noopener" class="btn-icon h-8 w-8 rounded-lg" title="View on storefront" :aria-label="`View ${s.name} on storefront`">
              <DynamicIcon name="ExternalLink" :size="15" />
            </a>
            <button type="button" class="btn-icon h-8 w-8 rounded-lg" title="Edit service" :aria-label="`Edit ${s.name}`" @click="openEdit(s)">
              <DynamicIcon name="Pencil" :size="15" />
            </button>
            <button type="button" class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600" title="Delete service" :aria-label="`Delete ${s.name}`" @click="askDelete(s)">
              <DynamicIcon name="Trash2" :size="15" />
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- Empty -->
    <div v-else-if="!loading" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <DynamicIcon name="Wrench" :size="24" />
      </span>
      <h3 class="mt-4 text-base font-semibold text-ink">No services yet</h3>
      <p class="mt-1.5 max-w-sm text-sm text-muted">Add the services you offer — such as laptop screen replacement or software installation — so customers know what you can fix.</p>
      <button type="button" class="btn btn-primary mt-5" @click="openCreate()">
        <DynamicIcon name="Plus" :size="16" /> Add your first service
      </button>
    </div>

    <ServiceFormModal v-model="modalOpen" :service="editing" @saved="refresh()" />

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      confirm-label="Delete service"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
