<script setup lang="ts">
import type { Product, ProductInput } from '~~/shared/types'
import { PRODUCT_CONDITIONS, PRODUCT_TYPES } from '~~/shared/types'

interface CategoryOption {
  id: string
  parent_id: string | null
  name: string
  is_active?: boolean
}
interface BrandOption {
  id: string
  name: string
  is_active?: boolean
}

const props = withDefaults(
  defineProps<{
    productId?: string | null
    initial?: Product | null
    categories: CategoryOption[]
    brands: BrandOption[]
    defaultWarranty?: string
    defaultLowStock?: number
  }>(),
  { productId: null, initial: null, defaultWarranty: '', defaultLowStock: 3 }
)

const emit = defineEmits<{ saved: [Product] }>()
const toast = useToast()

interface FormState {
  name: string
  slug: string
  sku: string
  brand_id: string
  category_id: string
  product_type: string
  condition: string
  model_number: string
  manufacturer: string
  colour: string
  weight: string
  tags: string[]
  short_description: string
  description: string
  highlights: string[]
  price: number | string
  previous_price: number | string
  cost_price: number | string
  show_discount_badge: boolean
  stock_quantity: number | string
  min_stock_level: number | string
  allow_backorders: boolean
  warranty: string
  images: Array<{ url: string; alt: string }>
  specifications: Array<{ label: string; value: string }>
  related_product_ids: string[]
  is_published: boolean
  is_featured: boolean
  is_best_seller: boolean
  is_new_arrival: boolean
}

function initialForm(): FormState {
  const p = props.initial
  const images = (p?.images ?? [])
    .slice()
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((i) => ({ url: i.url, alt: i.alt || '' }))
  return {
    name: p?.name ?? '',
    slug: p?.slug ?? '',
    sku: p?.sku ?? '',
    brand_id: p?.brand_id ?? '',
    category_id: p?.category_id ?? '',
    product_type: p?.product_type ?? 'laptop',
    condition: p?.condition ?? 'New',
    model_number: p?.model_number ?? '',
    manufacturer: p?.manufacturer ?? '',
    colour: p?.colour ?? '',
    weight: p?.weight ?? '',
    tags: [...(p?.tags ?? [])],
    short_description: p?.short_description ?? '',
    description: p?.description ?? '',
    highlights: [...(p?.highlights ?? [])],
    price: p?.price ?? '',
    previous_price: p?.previous_price ?? '',
    cost_price: p?.cost_price ?? '',
    show_discount_badge: p?.show_discount_badge ?? true,
    stock_quantity: p?.stock_quantity ?? 0,
    min_stock_level: p?.min_stock_level ?? props.defaultLowStock,
    allow_backorders: p?.allow_backorders ?? false,
    warranty: p?.warranty ?? props.defaultWarranty,
    images,
    specifications: (p?.specifications ?? []).map((s) => ({ label: s.label, value: s.value })),
    related_product_ids: [...(p?.related_product_ids ?? [])],
    is_published: p?.is_published ?? false,
    is_featured: p?.is_featured ?? false,
    is_best_seller: p?.is_best_seller ?? false,
    is_new_arrival: p?.is_new_arrival ?? false
  }
}

const form = reactive<FormState>(initialForm())
const slugTouched = ref(!!props.initial)
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)
const leaving = ref(false)

const SECTIONS = [
  { id: 'basic', label: 'Basic information', icon: 'FileText' },
  { id: 'descriptions', label: 'Descriptions & highlights', icon: 'ClipboardList' },
  { id: 'pricing', label: 'Pricing', icon: 'Banknote' },
  { id: 'inventory', label: 'Stock & warranty', icon: 'Warehouse' },
  { id: 'images', label: 'Images', icon: 'ImagePlus' },
  { id: 'specs', label: 'Specifications', icon: 'ListFilter' },
  { id: 'related', label: 'Related products', icon: 'Layers' }
]

const FIELD_SECTION: Record<string, string> = {
  name: 'basic',
  slug: 'basic',
  sku: 'basic',
  brand_id: 'basic',
  category_id: 'basic',
  product_type: 'basic',
  condition: 'basic',
  model_number: 'basic',
  manufacturer: 'basic',
  colour: 'basic',
  weight: 'basic',
  tags: 'basic',
  short_description: 'descriptions',
  description: 'descriptions',
  highlights: 'descriptions',
  price: 'pricing',
  previous_price: 'pricing',
  cost_price: 'pricing',
  show_discount_badge: 'pricing',
  stock_quantity: 'inventory',
  min_stock_level: 'inventory',
  allow_backorders: 'inventory',
  warranty: 'inventory',
  images: 'images',
  specifications: 'specs',
  related_product_ids: 'related'
}

/* ---------- Category select options (ordered as a tree) ---------- */
const categoryOptions = computed(() => {
  const children = new Map<string, CategoryOption[]>()
  for (const c of props.categories) {
    const key = c.parent_id || ''
    const list = children.get(key)
    if (list) list.push(c)
    else children.set(key, [c])
  }
  const out: Array<{ id: string; label: string }> = []
  const walk = (parent: string, depth: number) => {
    for (const c of children.get(parent) ?? []) {
      out.push({ id: c.id, label: `${'— '.repeat(depth)}${c.name}${c.is_active === false ? ' (hidden)' : ''}` })
      if (depth < 3) walk(c.id, depth + 1)
    }
  }
  walk('', 0)
  return out
})

const brandOptions = computed(() => [...props.brands].sort((a, b) => Number(b.is_active === false) - Number(a.is_active === false) || a.name.localeCompare(b.name)))

/* ---------- Helpers ---------- */
function toNum(v: number | string | null | undefined): number | null {
  if (v === '' || v === null || v === undefined) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function buildPayload(): ProductInput {
  const price = toNum(form.price) ?? 0
  return {
    name: form.name.trim(),
    slug: form.slug.trim(),
    sku: form.sku.trim().toUpperCase().replace(/\s+/g, '-'),
    brand_id: form.brand_id || null,
    category_id: form.category_id || null,
    product_type: form.product_type,
    short_description: form.short_description.trim(),
    description: form.description.trim(),
    price,
    previous_price: toNum(form.previous_price),
    cost_price: toNum(form.cost_price),
    stock_quantity: toNum(form.stock_quantity) ?? 0,
    min_stock_level: toNum(form.min_stock_level) ?? 0,
    allow_backorders: form.allow_backorders,
    warranty: form.warranty.trim(),
    condition: form.condition,
    weight: form.weight.trim(),
    colour: form.colour.trim(),
    model_number: form.model_number.trim(),
    manufacturer: form.manufacturer.trim(),
    tags: form.tags.map((t) => t.trim()).filter(Boolean),
    related_product_ids: [...form.related_product_ids],
    is_published: form.is_published,
    is_featured: form.is_featured,
    is_best_seller: form.is_best_seller,
    is_new_arrival: form.is_new_arrival,
    show_discount_badge: form.show_discount_badge,
    images: form.images.filter((i) => i.url).map((img, idx) => ({ url: img.url, alt: img.alt.trim(), display_order: idx })),
    specifications: form.specifications
      .filter((s) => s.label.trim() || s.value.trim())
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() })),
    highlights: form.highlights.map((h) => h.trim()).filter(Boolean)
  }
}

function validate(payload: ProductInput): Record<string, string> {
  const e: Record<string, string> = {}
  if (payload.name.length < 2) e.name = 'Product name is required (at least 2 characters).'
  if (!payload.sku) e.sku = 'SKU is required.'
  else if (!/^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(payload.sku)) e.sku = 'SKU may contain letters, numbers, dots, dashes and underscores (2–40 characters).'
  if (!payload.category_id) e.category_id = 'Select a category.'
  if (payload.short_description.length < 10) e.short_description = 'Short description should be at least 10 characters.'
  if (payload.description.length < 20) e.description = 'Full description should be at least 20 characters.'

  const price = toNum(form.price)
  if (price === null || price <= 0) e.price = 'Enter a selling price greater than zero.'
  else if (!Number.isInteger(price)) e.price = 'Price must be a whole number.'
  const prev = toNum(form.previous_price)
  if (prev !== null) {
    if (prev <= 0) e.previous_price = 'Previous price must be greater than zero.'
    else if (price !== null && prev <= price) e.previous_price = 'Previous price must be higher than the selling price.'
  }
  const cost = toNum(form.cost_price)
  if (cost !== null && cost < 0) e.cost_price = 'Cost price cannot be negative.'

  const stock = toNum(form.stock_quantity)
  if (stock === null || stock < 0 || !Number.isInteger(stock)) e.stock_quantity = 'Enter a valid stock quantity (0 or more).'
  const minStock = toNum(form.min_stock_level)
  if (minStock === null || minStock < 0 || !Number.isInteger(minStock)) e.min_stock_level = 'Enter a valid reorder level (0 or more).'

  if (!payload.images.length) e.images = 'Add at least one product image (main image).'
  if (form.specifications.some((s) => (s.label.trim() && !s.value.trim()) || (!s.label.trim() && s.value.trim()))) {
    e.specifications = 'Each specification needs both a label and a value.'
  }
  if (payload.highlights.length > 12) e.highlights = 'Add up to 12 highlights.'
  return e
}

/* ---------- Live feedback ---------- */
const snapshot = ref(JSON.stringify(buildPayload()))
const dirty = computed(() => JSON.stringify(buildPayload()) !== snapshot.value)

const priceNumber = computed(() => toNum(form.price))
const costNumber = computed(() => toNum(form.cost_price))
const previousNumber = computed(() => toNum(form.previous_price))

const marginHint = computed(() => {
  if (priceNumber.value === null || costNumber.value === null || priceNumber.value <= 0) return ''
  const profit = priceNumber.value - costNumber.value
  const pct = Math.round((profit / priceNumber.value) * 100)
  return `${profit >= 0 ? 'Profit' : 'Loss'} of ${formatMoney(Math.abs(profit))} per unit (${pct}% margin)`
})

const discountHint = computed(() => {
  if (priceNumber.value === null || previousNumber.value === null || previousNumber.value <= priceNumber.value) return ''
  return `Customers see a ${Math.round(((previousNumber.value - priceNumber.value) / previousNumber.value) * 100)}% discount badge.`
})

const shortDescLeft = computed(() => Math.max(0, 400 - form.short_description.length))

/* ---------- Behaviour ---------- */
function onNameInput() {
  if (!slugTouched.value) form.slug = slugify(form.name)
}

function normalizeSku() {
  form.sku = form.sku.trim().toUpperCase().replace(/\s+/g, '-')
}

function goToSection(id: string) {
  if (!import.meta.client) return
  document.getElementById(`product-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function focusFirstError() {
  nextTick(() => {
    const first = Object.keys(errors.value)[0]
    const sectionId = first ? FIELD_SECTION[first] : undefined
    if (!sectionId) return
    const el = document.getElementById(`product-${sectionId}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => {
      const input = el?.querySelector<HTMLElement>('.input-invalid')
      input?.focus({ preventScroll: true })
    }, 350)
  })
}

async function save() {
  if (saving.value) return
  formError.value = ''
  errors.value = {}
  const payload = buildPayload()
  const clientErrors = validate(payload)
  if (Object.keys(clientErrors).length) {
    errors.value = clientErrors
    formError.value = `Please fix ${Object.keys(clientErrors).length} highlighted field${Object.keys(clientErrors).length === 1 ? '' : 's'} before saving.`
    focusFirstError()
    return
  }

  saving.value = true
  try {
    if (props.productId) {
      const res = await adminFetch<{ ok: boolean; id: string; product: Product; message: string }>(`/api/admin/products/${props.productId}`, {
        method: 'PUT',
        body: payload
      })
      if (res.product) {
        form.sku = res.product.sku
        form.slug = res.product.slug
      }
      snapshot.value = JSON.stringify(buildPayload())
      toast.success('Product saved', res.message || 'Your changes have been saved.')
      emit('saved', res.product)
    } else {
      const res = await adminFetch<{ ok: boolean; id: string; product: Product; message: string }>('/api/admin/products', {
        method: 'POST',
        body: payload
      })
      leaving.value = true
      toast.success(form.is_published ? 'Product published' : 'Draft saved', res.message || 'Product created.')
      await navigateTo(`/admin/products/${res.id}`)
    }
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
    if (Object.keys(errors.value).length) focusFirstError()
  } finally {
    saving.value = false
  }
}

/* ---------- Unsaved changes guards ---------- */
function beforeUnload(e: BeforeUnloadEvent) {
  if (!dirty.value || saving.value || leaving.value) return
  e.preventDefault()
  e.returnValue = ''
}

onMounted(() => window.addEventListener('beforeunload', beforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))

onBeforeRouteLeave(() => {
  if (leaving.value || saving.value || !dirty.value) return true
  return window.confirm('You have unsaved changes to this product. Leave the page without saving?')
})
</script>

<template>
  <div>
    <!-- Action bar -->
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="badge" :class="form.is_published ? 'badge-green' : 'badge-slate'">
          {{ form.is_published ? 'Published' : 'Draft' }}
        </span>
        <span v-if="form.is_featured" class="badge badge-blue">Featured</span>
        <span v-if="form.is_best_seller" class="badge badge-dark">Best seller</span>
        <span v-if="form.is_new_arrival" class="badge badge-cyan">New arrival</span>
        <span v-if="dirty" class="badge badge-amber">Unsaved changes</span>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <a
          v-if="props.initial?.is_published"
          :href="`/products/${props.initial.slug}`"
          target="_blank"
          rel="noopener"
          class="btn btn-outline btn-sm"
        >
          <DynamicIcon name="ExternalLink" :size="14" /> View in store
        </a>
        <button type="button" class="btn btn-primary btn-sm" :disabled="saving" @click="save">
          <DynamicIcon v-if="saving" name="LoaderCircle" :size="15" class="animate-spin" />
          <DynamicIcon v-else name="Save" :size="15" />
          {{ saving ? 'Saving…' : props.productId ? 'Save changes' : form.is_published ? 'Publish product' : 'Save draft' }}
        </button>
      </div>
    </div>

    <!-- Error summary -->
    <div
      v-if="formError"
      class="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      role="alert"
    >
      <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
      <div>
        <p class="font-semibold">We couldn't save the product yet</p>
        <p class="mt-0.5">{{ formError }}</p>
      </div>
    </div>

    <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_310px]">
      <!-- Main column -->
      <div class="min-w-0 space-y-5">
        <!-- 1. Basic information -->
        <section id="product-basic" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <DynamicIcon name="FileText" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Basic information</h2>
              <p class="mt-0.5 text-[13px] text-muted">Name, identifiers and how the product is grouped in the catalogue.</p>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="label" for="p-name">Product name <span class="text-danger">*</span></label>
              <input
                id="p-name"
                v-model="form.name"
                type="text"
                class="input"
                :class="errors.name ? 'input-invalid' : ''"
                maxlength="180"
                placeholder="e.g. HP ProBook 450 G10 — Intel Core i7, 16GB RAM, 512GB SSD"
                @input="onNameInput"
              />
              <p v-if="errors.name" class="field-error">{{ errors.name }}</p>
            </div>

            <div>
              <label class="label" for="p-slug">URL slug</label>
              <input
                id="p-slug"
                v-model="form.slug"
                type="text"
                class="input font-mono !text-[13px]"
                :class="errors.slug ? 'input-invalid' : ''"
                maxlength="120"
                placeholder="auto-generated-from-name"
                @input="slugTouched = true"
              />
              <p v-if="errors.slug" class="field-error">{{ errors.slug }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Leave as suggested or customise. A duplicate slug gets a numeric suffix automatically.</p>
            </div>

            <div>
              <label class="label" for="p-sku">SKU <span class="text-danger">*</span></label>
              <input
                id="p-sku"
                v-model="form.sku"
                type="text"
                class="input font-mono !text-[13px] uppercase"
                :class="errors.sku ? 'input-invalid' : ''"
                maxlength="40"
                placeholder="e.g. YL-HP-PB450-I7"
                @blur="normalizeSku"
              />
              <p v-if="errors.sku" class="field-error">{{ errors.sku }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Unique stock code. Letters, numbers, dots, dashes and underscores.</p>
            </div>

            <div>
              <label class="label" for="p-category">Category <span class="text-danger">*</span></label>
              <select id="p-category" v-model="form.category_id" class="select" :class="errors.category_id ? 'input-invalid' : ''">
                <option value="" disabled>Select a category…</option>
                <option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ c.label }}</option>
              </select>
              <p v-if="errors.category_id" class="field-error">{{ errors.category_id }}</p>
            </div>

            <div>
              <label class="label" for="p-brand">Brand</label>
              <select id="p-brand" v-model="form.brand_id" class="select" :class="errors.brand_id ? 'input-invalid' : ''">
                <option value="">No brand / generic</option>
                <option v-for="b in brandOptions" :key="b.id" :value="b.id">{{ b.name }}{{ b.is_active === false ? ' (hidden)' : '' }}</option>
              </select>
              <p v-if="errors.brand_id" class="field-error">{{ errors.brand_id }}</p>
            </div>

            <div>
              <label class="label" for="p-type">Product type <span class="text-danger">*</span></label>
              <select id="p-type" v-model="form.product_type" class="select" :class="errors.product_type ? 'input-invalid' : ''">
                <option v-for="t in PRODUCT_TYPES" :key="t" :value="t">{{ t.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) }}</option>
              </select>
              <p v-if="errors.product_type" class="field-error">{{ errors.product_type }}</p>
            </div>

            <div>
              <label class="label" for="p-condition">Condition</label>
              <select id="p-condition" v-model="form.condition" class="select" :class="errors.condition ? 'input-invalid' : ''">
                <option v-for="c in PRODUCT_CONDITIONS" :key="c" :value="c">{{ c }}</option>
              </select>
              <p v-if="errors.condition" class="field-error">{{ errors.condition }}</p>
            </div>

            <div>
              <label class="label" for="p-model">Model number</label>
              <input id="p-model" v-model="form.model_number" type="text" class="input" :class="errors.model_number ? 'input-invalid' : ''" maxlength="100" placeholder="e.g. 8A5F1EA" />
              <p v-if="errors.model_number" class="field-error">{{ errors.model_number }}</p>
            </div>

            <div>
              <label class="label" for="p-manufacturer">Manufacturer</label>
              <input id="p-manufacturer" v-model="form.manufacturer" type="text" class="input" :class="errors.manufacturer ? 'input-invalid' : ''" maxlength="100" placeholder="e.g. HP Inc." />
              <p v-if="errors.manufacturer" class="field-error">{{ errors.manufacturer }}</p>
            </div>

            <div>
              <label class="label" for="p-colour">Colour</label>
              <input id="p-colour" v-model="form.colour" type="text" class="input" :class="errors.colour ? 'input-invalid' : ''" maxlength="60" placeholder="e.g. Silver" />
              <p v-if="errors.colour" class="field-error">{{ errors.colour }}</p>
            </div>

            <div>
              <label class="label" for="p-weight">Weight / dimensions</label>
              <input id="p-weight" v-model="form.weight" type="text" class="input" :class="errors.weight ? 'input-invalid' : ''" maxlength="40" placeholder="e.g. 1.79 kg" />
              <p v-if="errors.weight" class="field-error">{{ errors.weight }}</p>
            </div>

            <div class="sm:col-span-2">
              <label class="label" for="p-tags">Search tags</label>
              <TagListInput
                v-model="form.tags"
                :max="20"
                placeholder="e.g. business laptop, core i7, 16gb ram — press Enter to add"
                :error="errors.tags"
                hint="Tags help customers find this product through shop search. Up to 20."
              />
            </div>
          </div>
        </section>

        <!-- 2. Descriptions & highlights -->
        <section id="product-descriptions" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600">
              <DynamicIcon name="ClipboardList" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Descriptions &amp; highlights</h2>
              <p class="mt-0.5 text-[13px] text-muted">What the product is, who it suits and the key selling points.</p>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <div class="flex items-center justify-between">
                <label class="label" for="p-short">Short description <span class="text-danger">*</span></label>
                <span class="mb-1.5 text-[11px] font-medium" :class="shortDescLeft < 20 ? 'text-amber-600' : 'text-slate-400'">{{ form.short_description.length }}/400</span>
              </div>
              <textarea
                id="p-short"
                v-model="form.short_description"
                class="textarea !min-h-[76px]"
                :class="errors.short_description ? 'input-invalid' : ''"
                maxlength="400"
                placeholder="One or two sentences shown on product cards, listings and search results."
              />
              <p v-if="errors.short_description" class="field-error">{{ errors.short_description }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Shown on product cards and in search results — keep it clear and specific.</p>
            </div>

            <div>
              <label class="label" for="p-desc">Full description <span class="text-danger">*</span></label>
              <textarea
                id="p-desc"
                v-model="form.description"
                class="textarea !min-h-[170px]"
                :class="errors.description ? 'input-invalid' : ''"
                rows="8"
                placeholder="Describe the product in detail: performance, build quality, ports, what's in the box, who it is best for…"
              />
              <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Separate paragraphs with a blank line. At least 20 characters; aim for 2–4 helpful paragraphs.</p>
            </div>

            <div>
              <label class="label">Key highlights</label>
              <TagListInput
                v-model="form.highlights"
                :max="12"
                placeholder="e.g. 13th Gen Intel Core i7 processor — press Enter to add"
                :error="errors.highlights"
                hint="Short benefit-led bullet points shown beside the product image on the product page. Up to 12."
              />
            </div>
          </div>
        </section>

        <!-- 3. Pricing -->
        <section id="product-pricing" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <DynamicIcon name="Banknote" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Pricing</h2>
              <p class="mt-0.5 text-[13px] text-muted">Selling price, optional “was” price for promotions, and your internal cost price.</p>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label class="label" for="p-price">Selling price ({{ '₦' }}) <span class="text-danger">*</span></label>
              <input
                id="p-price"
                v-model.number="form.price"
                type="number"
                min="1"
                step="1"
                inputmode="numeric"
                class="input"
                :class="errors.price ? 'input-invalid' : ''"
                placeholder="0"
              />
              <p v-if="errors.price" class="field-error">{{ errors.price }}</p>
            </div>
            <div>
              <label class="label" for="p-prev">Previous price (optional)</label>
              <input
                id="p-prev"
                v-model.number="form.previous_price"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                class="input"
                :class="errors.previous_price ? 'input-invalid' : ''"
                placeholder="e.g. 950000"
              />
              <p v-if="errors.previous_price" class="field-error">{{ errors.previous_price }}</p>
            </div>
            <div>
              <label class="label" for="p-cost">Cost price (internal)</label>
              <input
                id="p-cost"
                v-model.number="form.cost_price"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                class="input"
                :class="errors.cost_price ? 'input-invalid' : ''"
                placeholder="What it cost you"
              />
              <p v-if="errors.cost_price" class="field-error">{{ errors.cost_price }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Never shown to customers. Used for stock valuation.</p>
            </div>
          </div>

          <div v-if="marginHint || discountHint" class="mt-4 space-y-1.5 rounded-xl bg-slate-50 px-3.5 py-3 text-[13px]">
            <p v-if="marginHint" class="flex items-center gap-2 text-slate-600">
              <DynamicIcon name="TrendingUp" :size="15" class="shrink-0 text-emerald-600" /> {{ marginHint }}
            </p>
            <p v-if="discountHint" class="flex items-center gap-2 text-slate-600">
              <DynamicIcon name="BadgePercent" :size="15" class="shrink-0 text-brand" /> {{ discountHint }}
            </p>
          </div>

          <div class="mt-4 border-t border-line pt-4">
            <AdminSwitch
              v-model="form.show_discount_badge"
              label="Show discount badge when a previous price is set"
              description="Displays the saving percentage on the product card and product page."
            />
          </div>
        </section>

        <!-- 4. Stock & warranty -->
        <section id="product-inventory" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <DynamicIcon name="Warehouse" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Stock &amp; warranty</h2>
              <p class="mt-0.5 text-[13px] text-muted">Availability, reorder alerts and the warranty you offer with this product.</p>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="p-stock">Stock quantity</label>
              <input
                id="p-stock"
                v-model.number="form.stock_quantity"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                class="input"
                :class="errors.stock_quantity ? 'input-invalid' : ''"
              />
              <p v-if="errors.stock_quantity" class="field-error">{{ errors.stock_quantity }}</p>
              <p v-else-if="props.productId" class="mt-1.5 text-xs text-muted">Changes here are recorded as a stock adjustment. Use Inventory to add a reason and note.</p>
              <p v-else class="mt-1.5 text-xs text-muted">Opening stock is recorded as an “Initial stock” movement.</p>
            </div>
            <div>
              <label class="label" for="p-minstock">Low stock alert level</label>
              <input
                id="p-minstock"
                v-model.number="form.min_stock_level"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                class="input"
                :class="errors.min_stock_level ? 'input-invalid' : ''"
              />
              <p v-if="errors.min_stock_level" class="field-error">{{ errors.min_stock_level }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">You'll see a low-stock warning when stock is at or below this number.</p>
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="p-warranty">Warranty</label>
              <input
                id="p-warranty"
                v-model="form.warranty"
                type="text"
                class="input"
                :class="errors.warranty ? 'input-invalid' : ''"
                maxlength="120"
                placeholder="e.g. 12 months warranty"
              />
              <p v-if="errors.warranty" class="field-error">{{ errors.warranty }}</p>
            </div>
            <div class="rounded-xl border border-line bg-slate-50/60 p-4 sm:col-span-2">
              <AdminSwitch
                v-model="form.allow_backorders"
                label="Allow backorders when out of stock"
                description="Customers can still place an order while stock reads zero. Leave off to show the product as out of stock and block adding to cart."
              />
            </div>
          </div>
        </section>

        <!-- 5. Images -->
        <section id="product-images" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-600">
              <DynamicIcon name="ImagePlus" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Product images</h2>
              <p class="mt-0.5 text-[13px] text-muted">Upload up to 10 images. The first image is the main photo used on cards and listings.</p>
            </div>
          </div>

          <ProductImagesEditor
            v-model="form.images"
            :default-alt="form.name"
            :error="errors.images"
          />
        </section>

        <!-- 6. Specifications -->
        <section id="product-specs" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
              <DynamicIcon name="ListFilter" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Specifications</h2>
              <p class="mt-0.5 text-[13px] text-muted">Technical details shown in the specification table on the product page.</p>
            </div>
          </div>

          <SpecEditor v-model="form.specifications" :error="errors.specifications" />
        </section>

        <!-- 7. Related products -->
        <section id="product-related" class="admin-card scroll-mt-24 p-5 sm:p-6">
          <div class="mb-5 flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-brand">
              <DynamicIcon name="Layers" :size="19" />
            </span>
            <div>
              <h2 class="text-base font-semibold text-ink">Related products</h2>
              <p class="mt-0.5 text-[13px] text-muted">Products to suggest alongside this one — accessories, alternatives or upgrades.</p>
            </div>
          </div>

          <RelatedProductsPicker
            v-model="form.related_product_ids"
            :exclude-id="props.productId || ''"
            :error="errors.related_product_ids"
          />
        </section>
      </div>

      <!-- Sidebar -->
      <aside class="min-w-0 space-y-5 xl:sticky xl:top-24 xl:self-start">
        <div class="admin-card p-5">
          <div class="flex items-center gap-2.5">
            <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <DynamicIcon name="Eye" :size="17" />
            </span>
            <h3 class="text-sm font-semibold text-ink">Publishing</h3>
          </div>
          <div class="mt-4 space-y-3.5">
            <div class="rounded-xl border border-line bg-slate-50/60 p-3.5">
              <AdminSwitch
                v-model="form.is_published"
                label="Published"
                :description="form.is_published ? 'Visible and purchasable on the storefront.' : 'Saved as a draft — only staff can see it.'"
              />
            </div>
            <AdminSwitch v-model="form.is_featured" label="Featured product" description="Appears in the homepage featured section." />
            <AdminSwitch v-model="form.is_best_seller" label="Best seller" description="Shows a “Best Seller” badge and boosts ranking." />
            <AdminSwitch v-model="form.is_new_arrival" label="New arrival" description="Shows a “New Arrival” badge and the homepage new-arrivals strip." />
          </div>

          <div v-if="errors.is_published || errors.is_featured || errors.is_best_seller || errors.is_new_arrival" class="field-error">
            {{ errors.is_published || errors.is_featured || errors.is_best_seller || errors.is_new_arrival }}
          </div>

          <button type="button" class="btn btn-primary mt-5 w-full" :disabled="saving" @click="save">
            <DynamicIcon v-if="saving" name="LoaderCircle" :size="16" class="animate-spin" />
            <DynamicIcon v-else name="Save" :size="16" />
            {{ saving ? 'Saving…' : props.productId ? 'Save changes' : form.is_published ? 'Publish product' : 'Save draft' }}
          </button>
          <p class="mt-2 text-center text-[11px] text-muted">
            {{ form.is_published ? 'Changes go live on the storefront immediately.' : 'Drafts are hidden from customers until published.' }}
          </p>
        </div>

        <nav class="admin-card hidden p-3 xl:block" aria-label="Product form sections">
          <p class="px-2.5 pt-1.5 pb-2 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">On this page</p>
          <ul class="space-y-0.5">
            <li v-for="s in SECTIONS" :key="s.id">
              <a
                :href="`#product-${s.id}`"
                class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-ink"
                @click.prevent="goToSection(s.id)"
              >
                <DynamicIcon :name="s.icon" :size="15" class="text-slate-400" />
                {{ s.label }}
              </a>
            </li>
          </ul>
        </nav>

        <div v-if="!props.productId" class="rounded-2xl border border-blue-100 bg-brand-soft p-4 text-[13px] leading-relaxed text-blue-900">
          <p class="flex items-center gap-2 font-semibold"><DynamicIcon name="Info" :size="15" /> Tips for a strong listing</p>
          <ul class="mt-2 list-disc space-y-1 pl-5 text-blue-800/90">
            <li>Lead with the brand, model and key spec in the name.</li>
            <li>Add real photos or clean product artwork as the main image.</li>
            <li>Fill the specifications table — customers compare on them.</li>
            <li>Save as a draft to finish later; publish when everything is ready.</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>
