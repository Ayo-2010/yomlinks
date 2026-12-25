<script setup lang="ts">
import type { Product, ProductListResult } from '~~/shared/types'

interface PickedProduct {
  id: string
  name: string
  sku: string
  image: string
}

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    excludeId?: string
    error?: string
  }>(),
  { excludeId: '', error: '' }
)

const emit = defineEmits<{ 'update:modelValue': [string[]] }>()

const MAX_RELATED = 8
const picked = ref<PickedProduct[]>([])
const term = ref('')
const results = ref<Product[]>([])
const searching = ref(false)
const loadingPicked = ref(false)
const open = ref(false)
const root = ref<HTMLElement | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0

const atMax = computed(() => props.modelValue.length >= MAX_RELATED)
const available = computed(() =>
  results.value.filter((p) => p.id !== props.excludeId && !props.modelValue.includes(p.id))
)

function imageOf(p: Partial<Product>): string {
  return p.primary_image || p.images?.[0]?.url || '/images/categories/computers.svg'
}

/** Make sure every selected id has a display record (fetch any we don't know yet). */
async function ensurePicked() {
  const ids = props.modelValue
  picked.value = picked.value.filter((p) => ids.includes(p.id))
  const missing = ids.filter((id) => !picked.value.some((p) => p.id === id))
  if (!missing.length) return
  loadingPicked.value = true
  try {
    const fetched = await Promise.all(
      missing.map(async (id) => {
        try {
          const res = await adminFetch<{ product: Product }>(`/api/admin/products/${id}`)
          const p = res.product
          return { id: p.id, name: p.name, sku: p.sku, image: imageOf(p) } as PickedProduct
        } catch {
          return null
        }
      })
    )
    const valid = fetched.filter((x): x is PickedProduct => !!x)
    const known = new Set(picked.value.map((p) => p.id))
    picked.value = [...picked.value, ...valid.filter((p) => !known.has(p.id))]
    // Ids that no longer resolve (deleted products) are simply left out; the server drops invalid ids on save.
  } finally {
    loadingPicked.value = false
  }
}

watch(
  () => props.modelValue,
  () => {
    ensurePicked()
  },
  { immediate: true }
)

function runSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  const q = term.value.trim()
  if (!q) {
    results.value = []
    searching.value = false
    return
  }
  searching.value = true
  const seq = ++searchSeq
  searchTimer = setTimeout(async () => {
    try {
      const res = await adminFetch<ProductListResult>(`/api/admin/products${toQuery({ q, limit: 8 })}`)
      if (seq === searchSeq) {
        results.value = res.items
        open.value = true
      }
    } catch {
      if (seq === searchSeq) results.value = []
    } finally {
      if (seq === searchSeq) searching.value = false
    }
  }, 250)
}

watch(term, runSearch)

function add(p: Product) {
  if (atMax.value || props.modelValue.includes(p.id)) return
  picked.value.push({ id: p.id, name: p.name, sku: p.sku, image: imageOf(p) })
  emit('update:modelValue', [...props.modelValue, p.id])
  term.value = ''
  results.value = []
  open.value = false
}

function remove(id: string) {
  picked.value = picked.value.filter((p) => p.id !== id)
  emit('update:modelValue', props.modelValue.filter((x) => x !== id))
}

function onFocus() {
  if (term.value.trim() && results.value.length) open.value = true
}

function onDocClick(e: MouseEvent) {
  if (root.value && !root.value.contains(e.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div ref="root">
    <!-- Picked products -->
    <ul v-if="picked.length" class="mb-3 space-y-2">
      <li
        v-for="p in picked"
        :key="p.id"
        class="flex items-center gap-3 rounded-xl border border-line bg-slate-50/60 p-2"
      >
        <img :src="p.image" alt="" class="h-11 w-14 shrink-0 rounded-lg border border-line bg-white object-cover" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-ink">{{ p.name }}</p>
          <p class="text-xs text-muted">SKU: {{ p.sku }}</p>
        </div>
        <button
          type="button"
          class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
          :aria-label="`Remove ${p.name} from related products`"
          @click="remove(p.id)"
        >
          <DynamicIcon name="X" :size="15" />
        </button>
      </li>
    </ul>
    <p v-else-if="loadingPicked" class="mb-2 flex items-center gap-2 text-xs text-muted">
      <DynamicIcon name="LoaderCircle" :size="14" class="animate-spin" /> Loading selected products…
    </p>

    <!-- Search -->
    <div class="relative">
      <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400">
        <DynamicIcon name="Search" :size="16" />
      </span>
      <input
        v-model="term"
        type="search"
        class="input pl-9"
        :placeholder="atMax ? 'Maximum of 8 related products reached' : 'Search products by name, SKU or brand…'"
        :disabled="atMax"
        aria-label="Search products to add as related products"
        autocomplete="off"
        @focus="onFocus"
      />
      <span v-if="searching" class="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400">
        <DynamicIcon name="LoaderCircle" :size="15" class="animate-spin" />
      </span>

      <Transition name="drop">
        <div
          v-if="open && term.trim() && !atMax"
          class="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-line bg-white shadow-pop"
        >
          <ul v-if="available.length" class="max-h-72 overflow-y-auto py-1">
            <li v-for="p in available" :key="p.id">
              <button
                type="button"
                class="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-slate-50"
                @click="add(p)"
              >
                <img :src="imageOf(p)" alt="" class="h-10 w-12 shrink-0 rounded-lg border border-line bg-white object-cover" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium text-ink">{{ p.name }}</span>
                  <span class="block text-xs text-muted">{{ p.sku }} · {{ formatMoney(p.price) }}</span>
                </span>
                <DynamicIcon name="Plus" :size="16" class="shrink-0 text-brand" />
              </button>
            </li>
          </ul>
          <p v-else-if="!searching" class="px-4 py-4 text-center text-sm text-muted">
            No matching products found{{ term.trim() ? ` for “${term.trim()}”` : '' }}.
          </p>
        </div>
      </Transition>
    </div>

    <p v-if="error" class="field-error">{{ error }}</p>
    <p class="mt-1.5 text-xs text-muted">
      Hand-picked products appear in the “Related products” section on the storefront. Leave empty to fall back to products from the same category.
      <span class="font-medium text-slate-500">{{ modelValue.length }}/{{ MAX_RELATED }}</span>
    </p>
  </div>
</template>
