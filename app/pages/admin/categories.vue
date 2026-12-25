<script setup lang="ts">
import type { Category } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'categories:manage' })
useHead({ title: 'Categories — Yomlinks Admin' })

interface FlatCategory {
  id: string
  parent_id: string | null
  name: string
  slug: string
  description: string
  image_url: string
  display_order: number
  is_active: boolean
  product_count: number
  created_at: string
  updated_at: string
}

const toast = useToast()

const { data, error, status, refresh } = await useAsyncData('admin-categories', async () => {
  const res = await adminFetch<{ categories: Category[]; flat: FlatCategory[] }>('/api/admin/categories')
  // flat items may come without product_count defaults; normalise defensively
  return res.flat.map((c) => ({ ...c, is_active: !!c.is_active, product_count: Number(c.product_count || 0) }))
})

const flat = computed<FlatCategory[]>(() => data.value ?? [])
const loading = computed(() => status.value === 'pending')

/** Flat list ordered as a depth-first tree, each item tagged with its depth. */
const rows = computed<Array<FlatCategory & { depth: number }>>(() => {
  const all = flat.value
  const byParent = new Map<string, FlatCategory[]>()
  const ids = new Set(all.map((c) => c.id))
  for (const c of all) {
    const key = c.parent_id && ids.has(c.parent_id) ? c.parent_id : ''
    const list = byParent.get(key)
    if (list) list.push(c)
    else byParent.set(key, [c])
  }
  const out: Array<FlatCategory & { depth: number }> = []
  const walk = (parent: string, depth: number) => {
    for (const c of byParent.get(parent) ?? []) {
      out.push({ ...c, depth })
      if (depth < 5) walk(c.id, depth + 1)
    }
  }
  walk('', 0)
  return out
})

const stats = computed(() => ({
  total: flat.value.length,
  active: flat.value.filter((c) => c.is_active).length,
  hidden: flat.value.filter((c) => !c.is_active).length,
  products: flat.value.reduce((sum, c) => sum + c.product_count, 0)
}))

/* ---------- Create / edit modal ---------- */
const modalOpen = ref(false)
const editing = ref<FlatCategory | null>(null)
const saving = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')
const slugTouched = ref(false)

const form = reactive({
  name: '',
  slug: '',
  parent_id: '',
  image_url: '',
  description: '',
  display_order: 0,
  is_active: true
})

function openCreate(parentId = '') {
  editing.value = null
  errors.value = {}
  formError.value = ''
  slugTouched.value = false
  form.name = ''
  form.slug = ''
  form.parent_id = parentId
  form.image_url = ''
  form.description = ''
  form.display_order = 0
  form.is_active = true
  modalOpen.value = true
}

function openEdit(cat: FlatCategory) {
  editing.value = cat
  errors.value = {}
  formError.value = ''
  slugTouched.value = true
  form.name = cat.name
  form.slug = cat.slug
  form.parent_id = cat.parent_id || ''
  form.image_url = cat.image_url || ''
  form.description = cat.description || ''
  form.display_order = cat.display_order || 0
  form.is_active = cat.is_active
  modalOpen.value = true
}

function onNameInput() {
  if (!slugTouched.value) form.slug = slugify(form.name)
}

const parentOptions = computed(() => {
  const excluded = new Set<string>()
  if (editing.value) {
    excluded.add(editing.value.id)
    let changed = true
    while (changed) {
      changed = false
      for (const c of flat.value) {
        if (c.parent_id && excluded.has(c.parent_id) && !excluded.has(c.id)) {
          excluded.add(c.id)
          changed = true
        }
      }
    }
  }
  return rows.value.filter((r) => !excluded.has(r.id)).map((r) => ({ id: r.id, label: `${'— '.repeat(r.depth)}${r.name}${r.is_active ? '' : ' (hidden)'}` }))
})

async function save() {
  if (saving.value) return
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (form.name.trim().length < 2) fields.name = 'Category name is required (at least 2 characters).'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  const body = {
    name: form.name.trim(),
    slug: form.slug.trim(),
    parent_id: form.parent_id || null,
    image_url: (form.image_url || '').trim(),
    description: form.description.trim(),
    display_order: Number(form.display_order) || 0,
    is_active: form.is_active
  }
  saving.value = true
  try {
    const res = editing.value
      ? await adminFetch<{ ok: boolean; id: string; message: string }>(`/api/admin/categories/${editing.value.id}`, { method: 'PUT', body })
      : await adminFetch<{ ok: boolean; id: string; message: string }>('/api/admin/categories', { method: 'POST', body })
    toast.success(editing.value ? 'Category updated' : 'Category created', res.message || 'Saved.')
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
  target: null as FlatCategory | null
})

function askDelete(cat: FlatCategory) {
  confirmState.target = cat
  confirmState.title = `Delete “${cat.name}”?`
  confirmState.message =
    cat.product_count > 0
      ? `This category still has ${cat.product_count} product${cat.product_count === 1 ? '' : 's'} assigned to it. Move or delete those products first, then try again.`
      : 'This permanently removes the category. It can only be deleted if it has no subcategories or products.'
  confirmState.open = true
}

async function runDelete() {
  const cat = confirmState.target
  if (!cat) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/categories/${cat.id}`, { method: 'DELETE' })
    toast.success('Category deleted', res.message || 'The category was removed.')
    confirmState.open = false
    await refresh()
    refreshNuxtData('public-bootstrap')
  } catch (err) {
    const e = apiError(err)
    toast.error('Category not deleted', e.message)
    confirmState.open = false
  } finally {
    confirmState.loading = false
    confirmState.target = null
  }
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Catalogue"
      title="Categories"
      description="Organise the catalogue into a clear hierarchy. Hidden categories and their products are removed from storefront navigation."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openCreate()">
          <DynamicIcon name="Plus" :size="15" /> Add category
        </button>
      </template>
    </AdminPageHeader>

    <!-- Stats -->
    <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Categories</p>
        <p class="mt-0.5 text-xl font-semibold text-ink">{{ stats.total }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Visible</p>
        <p class="mt-0.5 text-xl font-semibold text-emerald-600">{{ stats.active }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Hidden</p>
        <p class="mt-0.5 text-xl font-semibold text-slate-500">{{ stats.hidden }}</p>
      </div>
      <div class="admin-card px-4 py-3">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Products assigned</p>
        <p class="mt-0.5 text-xl font-semibold text-ink">{{ stats.products }}</p>
      </div>
    </div>

    <!-- List -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the categories</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <div v-else class="admin-card overflow-hidden">
      <div v-if="rows.length" class="flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5 text-[11px] font-semibold tracking-[0.08em] text-slate-500 uppercase sm:px-5">
        <span class="flex-1">Category</span>
        <span class="hidden w-24 text-center sm:block">Products</span>
        <span class="hidden w-20 text-center md:block">Order</span>
        <span class="w-[132px] text-right">Actions</span>
      </div>

      <ul v-if="rows.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
        <li v-for="row in rows" :key="row.id" class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition hover:bg-slate-50/70 sm:px-5">
          <div class="flex min-w-0 flex-1 basis-56 items-center gap-3" :style="{ paddingLeft: `${row.depth * 22}px` }">
            <DynamicIcon v-if="row.depth > 0" name="CornerDownRight" :size="15" class="shrink-0 text-slate-300" />
            <span class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-slate-50">
              <img v-if="row.image_url" :src="row.image_url" alt="" class="h-full w-full object-cover" />
              <DynamicIcon v-else :name="categoryIcon(row.slug)" :size="18" class="text-slate-400" />
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="truncate text-sm font-semibold text-ink">{{ row.name }}</p>
                <span v-if="!row.is_active" class="badge badge-slate">Hidden</span>
                <span v-if="row.depth === 0 && rows.some((r) => r.parent_id === row.id)" class="badge badge-blue">Parent</span>
              </div>
              <p class="truncate text-xs text-slate-500">
                /categories/<span class="font-mono">{{ row.slug }}</span>
                <template v-if="row.description"> · {{ row.description }}</template>
              </p>
            </div>
          </div>

          <div class="hidden w-24 text-center sm:block">
            <span class="badge" :class="row.product_count > 0 ? 'badge-blue' : 'badge-slate'">{{ row.product_count }} →</span>
          </div>
          <div class="hidden w-20 text-center text-xs font-medium text-slate-500 md:block">#{{ row.display_order }}</div>

          <div class="ml-auto flex w-[132px] shrink-0 items-center justify-end gap-1">
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg"
              title="Add subcategory"
              :aria-label="`Add subcategory under ${row.name}`"
              @click="openCreate(row.id)"
            >
              <DynamicIcon name="Plus" :size="15" />
            </button>
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg"
              title="Edit category"
              :aria-label="`Edit ${row.name}`"
              @click="openEdit(row)"
            >
              <DynamicIcon name="Pencil" :size="15" />
            </button>
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
              title="Delete category"
              :aria-label="`Delete ${row.name}`"
              @click="askDelete(row)"
            >
              <DynamicIcon name="Trash2" :size="15" />
            </button>
          </div>
        </li>
      </ul>

      <div v-else-if="!loading" class="flex flex-col items-center px-6 py-14 text-center">
        <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <DynamicIcon name="FolderTree" :size="24" />
        </span>
        <h3 class="mt-4 text-base font-semibold text-ink">No categories yet</h3>
        <p class="mt-1.5 max-w-sm text-sm text-muted">Create top-level categories like “Computers”, then add subcategories such as “Business Laptops”.</p>
        <button type="button" class="btn btn-primary mt-5" @click="openCreate()">
          <DynamicIcon name="Plus" :size="16" /> Add your first category
        </button>
      </div>
    </div>

    <!-- Modal -->
    <AppModal
      v-model="modalOpen"
      :title="editing ? `Edit “${editing.name}”` : 'Add category'"
      :description="editing ? 'Update how this category appears in storefront navigation.' : 'Group related products under a clear, customer-friendly name.'"
      size="lg"
      :persistent="saving"
    >
      <form id="category-form" class="space-y-4" novalidate @submit.prevent="save">
        <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
          <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="cat-name">Name <span class="text-danger">*</span></label>
            <input
              id="cat-name"
              v-model="form.name"
              type="text"
              class="input"
              :class="errors.name ? 'input-invalid' : ''"
              maxlength="100"
              placeholder="e.g. Business Laptops"
              @input="onNameInput"
            />
            <p v-if="errors.name" class="field-error">{{ errors.name }}</p>
          </div>
          <div>
            <label class="label" for="cat-slug">Slug</label>
            <input
              id="cat-slug"
              v-model="form.slug"
              type="text"
              class="input font-mono !text-[13px]"
              :class="errors.slug ? 'input-invalid' : ''"
              maxlength="100"
              placeholder="auto-generated"
              @input="slugTouched = true"
            />
            <p v-if="errors.slug" class="field-error">{{ errors.slug }}</p>
            <p v-else class="mt-1.5 text-xs text-muted">Used in the page address: /categories/{{ form.slug || 'slug' }}</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="cat-parent">Parent category</label>
            <select id="cat-parent" v-model="form.parent_id" class="select" :class="errors.parent_id ? 'input-invalid' : ''">
              <option value="">None — this is a top-level category</option>
              <option v-for="p in parentOptions" :key="p.id" :value="p.id">{{ p.label }}</option>
            </select>
            <p v-if="errors.parent_id" class="field-error">{{ errors.parent_id }}</p>
          </div>
          <div>
            <label class="label" for="cat-order">Display order</label>
            <input id="cat-order" v-model.number="form.display_order" type="number" step="1" class="input" :class="errors.display_order ? 'input-invalid' : ''" />
            <p v-if="errors.display_order" class="field-error">{{ errors.display_order }}</p>
            <p v-else class="mt-1.5 text-xs text-muted">Lower numbers appear first in menus.</p>
          </div>
        </div>

        <div>
          <ImageUploader
            :model-value="form.image_url"
            :multiple="false"
            label="Category image"
            :error="errors.image_url"
            hint="Shown on the categories page and homepage category cards. Optional — a matching icon is used if left empty."
            @update:model-value="form.image_url = String($event || '')"
          />
        </div>

        <div>
          <label class="label" for="cat-desc">Description</label>
          <textarea
            id="cat-desc"
            v-model="form.description"
            class="textarea !min-h-[84px]"
            :class="errors.description ? 'input-invalid' : ''"
            maxlength="600"
            placeholder="A short sentence introducing this category to customers."
          />
          <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
        </div>

        <div class="rounded-xl border border-line bg-slate-50/60 p-3.5">
          <AdminSwitch v-model="form.is_active" label="Visible on the storefront" description="Turn off to hide this category and its products from navigation and the shop." />
        </div>
      </form>

      <template #footer>
        <button type="button" class="btn btn-outline" :disabled="saving" @click="modalOpen = false">Cancel</button>
        <button type="submit" form="category-form" class="btn btn-primary" :disabled="saving">
          <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
          {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Create category' }}
        </button>
      </template>
    </AppModal>

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      confirm-label="Delete category"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
