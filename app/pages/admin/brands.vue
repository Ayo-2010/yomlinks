<script setup lang="ts">
import type { Brand } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'brands:manage' })
useHead({ title: 'Brands — Yomlinks Admin' })

const toast = useToast()

const { data, error, status, refresh } = await useAsyncData('admin-brands', async () => {
  const res = await adminFetch<{ brands: Brand[] }>('/api/admin/brands')
  return res.brands.map((b) => ({ ...b, is_active: !!b.is_active, product_count: Number(b.product_count || 0) }))
})

const brands = computed<Brand[]>(() => data.value ?? [])
const loading = computed(() => status.value === 'pending')
const term = ref('')

const filtered = computed(() => {
  const t = term.value.trim().toLowerCase()
  if (!t) return brands.value
  return brands.value.filter((b) => b.name.toLowerCase().includes(t) || b.slug.includes(t))
})

/* ---------- Modal ---------- */
const modalOpen = ref(false)
const editing = ref<Brand | null>(null)
const saving = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')
const slugTouched = ref(false)

const form = reactive({
  name: '',
  slug: '',
  logo_url: '',
  description: '',
  display_order: 0,
  is_active: true
})

function openCreate() {
  editing.value = null
  errors.value = {}
  formError.value = ''
  slugTouched.value = false
  form.name = ''
  form.slug = ''
  form.logo_url = ''
  form.description = ''
  form.display_order = brands.value.length ? Math.max(...brands.value.map((b) => b.display_order || 0)) + 1 : 0
  form.is_active = true
  modalOpen.value = true
}

function openEdit(brand: Brand) {
  editing.value = brand
  errors.value = {}
  formError.value = ''
  slugTouched.value = true
  form.name = brand.name
  form.slug = brand.slug
  form.logo_url = brand.logo_url || ''
  form.description = brand.description || ''
  form.display_order = brand.display_order || 0
  form.is_active = brand.is_active
  modalOpen.value = true
}

function onNameInput() {
  if (!slugTouched.value) form.slug = slugify(form.name)
}

async function save() {
  if (saving.value) return
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (form.name.trim().length < 2) fields.name = 'Brand name is required (at least 2 characters).'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  const body = {
    name: form.name.trim(),
    slug: form.slug.trim(),
    logo_url: (form.logo_url || '').trim(),
    description: form.description.trim(),
    display_order: Number(form.display_order) || 0,
    is_active: form.is_active
  }
  saving.value = true
  try {
    const res = editing.value
      ? await adminFetch<{ ok: boolean; id: string; message: string }>(`/api/admin/brands/${editing.value.id}`, { method: 'PUT', body })
      : await adminFetch<{ ok: boolean; id: string; message: string }>('/api/admin/brands', { method: 'POST', body })
    toast.success(editing.value ? 'Brand updated' : 'Brand created', res.message || 'Saved.')
    modalOpen.value = false
    await refresh()
    refreshNuxtData('public-bootstrap')
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}

/* ---------- Delete ---------- */
const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  loading: false,
  target: null as Brand | null
})

function askDelete(brand: Brand) {
  confirmState.target = brand
  confirmState.title = `Delete “${brand.name}”?`
  confirmState.message =
    brand.product_count && brand.product_count > 0
      ? `This brand is used by ${brand.product_count} published product${brand.product_count === 1 ? '' : 's'}. Reassign those products before deleting it.`
      : 'This permanently removes the brand from the storefront brand strip and product filters. Products assigned to it (including drafts) must be reassigned first.'
  confirmState.open = true
}

async function runDelete() {
  const brand = confirmState.target
  if (!brand) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/brands/${brand.id}`, { method: 'DELETE' })
    toast.success('Brand deleted', res.message || 'The brand was removed.')
    await refresh()
    refreshNuxtData('public-bootstrap')
  } catch (err) {
    toast.error('Brand not deleted', apiError(err).message)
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
      eyebrow="Catalogue"
      title="Brands"
      description="The manufacturer and brand names customers can browse and filter by. Logos appear in the storefront brand strip."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openCreate()">
          <DynamicIcon name="Plus" :size="15" /> Add brand
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="brands.length > 6" class="mb-4">
      <div class="relative max-w-sm">
        <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
          <DynamicIcon name="Search" :size="16" />
        </span>
        <input v-model="term" type="search" class="input pl-10" placeholder="Search brands…" aria-label="Search brands" />
      </div>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the brands</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- Grid -->
    <div v-else-if="filtered.length" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" :class="loading ? 'opacity-60' : ''">
      <article v-for="b in filtered" :key="b.id" class="admin-card flex flex-col p-4 sm:p-5">
        <div class="flex items-start gap-3">
          <span class="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white p-2">
            <img v-if="b.logo_url" :src="b.logo_url" :alt="`${b.name} logo`" class="max-h-full max-w-full object-contain" />
            <span v-else class="text-sm font-bold tracking-wide text-slate-400 uppercase">{{ b.name.slice(0, 3) }}</span>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <h3 class="truncate text-sm font-semibold text-ink">{{ b.name }}</h3>
              <span class="badge" :class="b.is_active ? 'badge-green' : 'badge-slate'">{{ b.is_active ? 'Visible' : 'Hidden' }}</span>
            </div>
            <p class="mt-0.5 truncate font-mono text-xs text-slate-500">{{ b.slug }}</p>
            <p class="mt-1 text-xs text-slate-500">
              {{ b.product_count || 0 }} published product{{ b.product_count === 1 ? '' : 's' }} · order #{{ b.display_order }}
            </p>
          </div>
        </div>

        <p class="mt-3 line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted">{{ b.description || 'No description added yet.' }}</p>

        <div class="mt-4 flex items-center justify-end gap-1.5 border-t border-line pt-3">
          <button type="button" class="btn btn-ghost btn-sm" @click="openEdit(b)">
            <DynamicIcon name="Pencil" :size="14" /> Edit
          </button>
          <button type="button" class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700" @click="askDelete(b)">
            <DynamicIcon name="Trash2" :size="14" /> Delete
          </button>
        </div>
      </article>
    </div>

    <!-- Empty -->
    <div v-else-if="!loading" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <DynamicIcon :name="brands.length ? 'Search' : 'Tags'" :size="24" />
      </span>
      <h3 class="mt-4 text-base font-semibold text-ink">{{ brands.length ? 'No brands match your search' : 'No brands yet' }}</h3>
      <p class="mt-1.5 max-w-sm text-sm text-muted">
        {{ brands.length ? 'Try a different name or clear the search.' : 'Add the brands you stock — HP, Dell, Lenovo, Apple and more — so customers can filter by them.' }}
      </p>
      <button v-if="brands.length" type="button" class="btn btn-outline mt-5" @click="term = ''">Clear search</button>
      <button v-else type="button" class="btn btn-primary mt-5" @click="openCreate()">
        <DynamicIcon name="Plus" :size="16" /> Add your first brand
      </button>
    </div>

    <!-- Modal -->
    <AppModal
      v-model="modalOpen"
      :title="editing ? `Edit “${editing.name}”` : 'Add brand'"
      :description="editing ? 'Update the brand name, logo and visibility.' : 'Brands power the storefront brand strip and shop filters.'"
      size="lg"
      :persistent="saving"
    >
      <form id="brand-form" class="space-y-4" novalidate @submit.prevent="save">
        <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
          <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="brand-name">Brand name <span class="text-danger">*</span></label>
            <input
              id="brand-name"
              v-model="form.name"
              type="text"
              class="input"
              :class="errors.name ? 'input-invalid' : ''"
              maxlength="80"
              placeholder="e.g. HP"
              @input="onNameInput"
            />
            <p v-if="errors.name" class="field-error">{{ errors.name }}</p>
          </div>
          <div>
            <label class="label" for="brand-slug">Slug</label>
            <input
              id="brand-slug"
              v-model="form.slug"
              type="text"
              class="input font-mono !text-[13px]"
              :class="errors.slug ? 'input-invalid' : ''"
              maxlength="80"
              placeholder="auto-generated"
              @input="slugTouched = true"
            />
            <p v-if="errors.slug" class="field-error">{{ errors.slug }}</p>
          </div>
        </div>

        <div>
          <ImageUploader
            :model-value="form.logo_url"
            :multiple="false"
            label="Brand logo"
            :error="errors.logo_url"
            hint="Transparent PNG, WEBP or SVG-like artwork works best. Shown on white backgrounds."
            @update:model-value="form.logo_url = String($event || '')"
          />
        </div>

        <div>
          <label class="label" for="brand-desc">Description</label>
          <textarea
            id="brand-desc"
            v-model="form.description"
            class="textarea !min-h-[76px]"
            :class="errors.description ? 'input-invalid' : ''"
            maxlength="600"
            placeholder="Optional short description of the brand."
          />
          <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div>
            <label class="label" for="brand-order">Display order</label>
            <input id="brand-order" v-model.number="form.display_order" type="number" step="1" class="input" />
          </div>
          <div class="rounded-xl border border-line bg-slate-50/60 p-3.5 sm:self-end">
            <AdminSwitch v-model="form.is_active" label="Visible on the storefront" description="Hidden brands are removed from the brand strip and filters." />
          </div>
        </div>
      </form>

      <template #footer>
        <button type="button" class="btn btn-outline" :disabled="saving" @click="modalOpen = false">Cancel</button>
        <button type="submit" form="brand-form" class="btn btn-primary" :disabled="saving">
          <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
          {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Create brand' }}
        </button>
      </template>
    </AppModal>

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      confirm-label="Delete brand"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
