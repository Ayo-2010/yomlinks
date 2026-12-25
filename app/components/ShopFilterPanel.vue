<script setup lang="ts">
import type { Brand, Category, ShopFilterState } from '~~/shared/types'
import { PRODUCT_CONDITIONS } from '~~/shared/types'

const props = defineProps<{
  categories: Category[]
  brands: Brand[]
  filters: ShopFilterState
  selectedCategoryName?: string
}>()

const emit = defineEmits<{ change: [patch: Record<string, string | undefined>] }>()

const { money } = useSite()

/* ---------- Categories ---------- */
const openGroups = ref<Record<string, boolean>>({})

watch(
  () => props.filters.category,
  (slug) => {
    if (!slug) return
    for (const top of props.categories) {
      if (top.slug === slug || top.children?.some((c) => c.slug === slug)) openGroups.value[top.id] = true
    }
  },
  { immediate: true }
)

function toggleGroup(id: string) {
  openGroups.value[id] = !openGroups.value[id]
}
function selectCategory(slug: string) {
  emit('change', { category: props.filters.category === slug ? undefined : slug })
}

/* ---------- Brands ---------- */
const showAllBrands = ref(false)
const brandOptions = computed(() =>
  [...props.brands]
    .filter((b) => (b.product_count ?? 0) > 0 || props.filters.brands.includes(b.slug))
    .sort((a, b) => (b.product_count ?? 0) - (a.product_count ?? 0) || a.name.localeCompare(b.name))
)
const visibleBrands = computed(() => {
  const list = brandOptions.value
  if (showAllBrands.value || list.length <= 8) return list
  const first = list.slice(0, 8)
  for (const b of list.slice(8)) if (props.filters.brands.includes(b.slug) && !first.includes(b)) first.push(b)
  return first
})

function toggleBrand(slug: string) {
  const next = props.filters.brands.includes(slug)
    ? props.filters.brands.filter((s) => s !== slug)
    : [...props.filters.brands, slug]
  emit('change', { brand: next.length ? next.join(',') : undefined })
}

/* ---------- Price ---------- */
const ranges = computed(() => [
  { label: `Under ${money(50000)}`, min: 0, max: 50000 },
  { label: `${money(50000)} – ${money(150000)}`, min: 50000, max: 150000 },
  { label: `${money(150000)} – ${money(500000)}`, min: 150000, max: 500000 },
  { label: `${money(500000)} – ${money(1500000)}`, min: 500000, max: 1500000 },
  { label: `Above ${money(1500000)}`, min: 1500000, max: null as number | null }
])

const minInput = ref('')
const maxInput = ref('')
const priceError = ref('')

watch(
  () => [props.filters.min, props.filters.max],
  () => {
    minInput.value = props.filters.min !== null ? String(props.filters.min) : ''
    maxInput.value = props.filters.max !== null ? String(props.filters.max) : ''
    priceError.value = ''
  },
  { immediate: true }
)

function isActiveRange(r: { min: number; max: number | null }) {
  return props.filters.min === r.min && props.filters.max === r.max
}

function pickRange(r: { min: number; max: number | null }) {
  if (isActiveRange(r)) {
    emit('change', { min: undefined, max: undefined })
    return
  }
  emit('change', { min: r.min > 0 ? String(r.min) : undefined, max: r.max !== null ? String(r.max) : undefined })
}

function applyPrice() {
  const parse = (v: string) => {
    const cleaned = v.replace(/[^\d]/g, '')
    return cleaned === '' ? null : Number(cleaned)
  }
  let min = parse(minInput.value)
  let max = parse(maxInput.value)
  if (min !== null && max !== null && min > max) {
    priceError.value = 'Minimum price cannot be higher than maximum price.'
    return
  }
  priceError.value = ''
  if (min !== null && min < 0) min = 0
  emit('change', {
    min: min !== null && min > 0 ? String(min) : undefined,
    max: max !== null ? String(max) : undefined
  })
}

function clearAll() {
  emit('change', {
    category: undefined,
    brand: undefined,
    condition: undefined,
    min: undefined,
    max: undefined,
    availability: undefined,
    on_sale: undefined,
    featured: undefined
  })
}

const activeCount = computed(() => {
  const f = props.filters
  return (
    (f.category ? 1 : 0) +
    f.brands.length +
    (f.condition ? 1 : 0) +
    (f.min !== null || f.max !== null ? 1 : 0) +
    (f.availability ? 1 : 0) +
    (f.onSale ? 1 : 0) +
    (f.featured ? 1 : 0)
  )
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between gap-3">
      <h2 class="text-base font-semibold tracking-[-0.01em]">Filters</h2>
      <button v-if="activeCount" type="button" class="cursor-pointer text-xs font-semibold text-brand hover:underline" @click="clearAll">
        Clear all ({{ activeCount }})
      </button>
    </div>

    <!-- Category -->
    <section>
      <h3 class="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Category</h3>
      <ul class="space-y-0.5">
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition"
            :class="!filters.category ? 'bg-brand-soft text-brand' : 'text-slate-700 hover:bg-slate-50'"
            @click="emit('change', { category: undefined })"
          >
            All categories
          </button>
        </li>
        <li v-for="top in categories" :key="top.id">
          <div class="flex items-center gap-0.5">
            <button
              type="button"
              class="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition"
              :class="filters.category === top.slug ? 'bg-brand-soft text-brand' : 'text-slate-700 hover:bg-slate-50'"
              @click="selectCategory(top.slug)"
            >
              <span class="truncate">{{ top.name }}</span>
              <span class="shrink-0 text-[11px] font-normal text-slate-400">{{ top.product_count ?? 0 }}</span>
            </button>
            <button
              v-if="top.children?.length"
              type="button"
              class="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-ink"
              :aria-expanded="!!openGroups[top.id]"
              :aria-label="`Toggle ${top.name} subcategories`"
              @click="toggleGroup(top.id)"
            >
              <DynamicIcon name="ChevronDown" :size="14" :class="['transition-transform', openGroups[top.id] ? 'rotate-180' : '']" />
            </button>
          </div>
          <ul v-if="openGroups[top.id] && top.children?.length" class="mt-0.5 ml-3 space-y-0.5 border-l border-line pl-2">
            <li v-for="child in top.children" :key="child.id">
              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition"
                :class="filters.category === child.slug ? 'bg-brand-soft font-medium text-brand' : 'text-slate-600 hover:bg-slate-50 hover:text-ink'"
                @click="selectCategory(child.slug)"
              >
                <span class="truncate">{{ child.name }}</span>
                <span class="shrink-0 text-[11px] text-slate-400">{{ child.product_count ?? 0 }}</span>
              </button>
            </li>
          </ul>
        </li>
      </ul>
    </section>

    <!-- Price -->
    <section class="border-t border-line pt-5">
      <h3 class="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Price</h3>
      <div class="space-y-1.5">
        <button
          v-for="r in ranges"
          :key="r.label"
          type="button"
          class="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition"
          :class="isActiveRange(r) ? 'bg-brand-soft font-medium text-brand' : 'text-slate-700 hover:bg-slate-50'"
          @click="pickRange(r)"
        >
          <span class="grid h-4 w-4 shrink-0 place-items-center rounded-full border" :class="isActiveRange(r) ? 'border-brand' : 'border-slate-300'">
            <span v-if="isActiveRange(r)" class="h-2 w-2 rounded-full bg-brand" />
          </span>
          {{ r.label }}
        </button>
      </div>
      <form class="mt-3" novalidate @submit.prevent="applyPrice">
        <div class="flex items-center gap-2">
          <input v-model="minInput" type="text" inputmode="numeric" class="input input-sm min-w-0" :placeholder="`Min (${money(0).replace(/[\d,]/g, '')})`" aria-label="Minimum price" />
          <span class="text-slate-400">–</span>
          <input v-model="maxInput" type="text" inputmode="numeric" class="input input-sm min-w-0" :placeholder="`Max (${money(0).replace(/[\d,]/g, '')})`" aria-label="Maximum price" />
        </div>
        <p v-if="priceError" class="field-error">{{ priceError }}</p>
        <button type="submit" class="btn btn-outline btn-sm mt-2 w-full">Apply price range</button>
      </form>
    </section>

    <!-- Brand -->
    <section v-if="brandOptions.length" class="border-t border-line pt-5">
      <h3 class="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Brand</h3>
      <ul class="space-y-0.5">
        <li v-for="b in visibleBrands" :key="b.id">
          <label class="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-700 transition hover:bg-slate-50">
            <span class="flex min-w-0 items-center gap-2.5">
              <input type="checkbox" class="checkbox shrink-0" :checked="filters.brands.includes(b.slug)" @change="toggleBrand(b.slug)" />
              <span class="truncate">{{ b.name }}</span>
            </span>
            <span class="shrink-0 text-[11px] text-slate-400">{{ b.product_count ?? 0 }}</span>
          </label>
        </li>
      </ul>
      <button v-if="brandOptions.length > 8" type="button" class="mt-1.5 cursor-pointer px-2.5 text-xs font-semibold text-brand hover:underline" @click="showAllBrands = !showAllBrands">
        {{ showAllBrands ? 'Show fewer brands' : `Show all ${brandOptions.length} brands` }}
      </button>
    </section>

    <!-- Condition -->
    <section class="border-t border-line pt-5">
      <h3 class="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Condition</h3>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="c in PRODUCT_CONDITIONS"
          :key="c"
          type="button"
          class="chip"
          :class="filters.condition === c ? 'chip-active' : ''"
          :aria-pressed="filters.condition === c"
          @click="emit('change', { condition: filters.condition === c ? undefined : c })"
        >
          {{ c }}
        </button>
      </div>
    </section>

    <!-- Availability & offers -->
    <section class="border-t border-line pt-5">
      <h3 class="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Availability &amp; offers</h3>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="chip"
          :class="filters.availability === 'in_stock' ? 'chip-active' : ''"
          :aria-pressed="filters.availability === 'in_stock'"
          @click="emit('change', { availability: filters.availability === 'in_stock' ? undefined : 'in_stock' })"
        >
          In stock
        </button>
        <button
          type="button"
          class="chip"
          :class="filters.availability === 'out_of_stock' ? 'chip-active' : ''"
          :aria-pressed="filters.availability === 'out_of_stock'"
          @click="emit('change', { availability: filters.availability === 'out_of_stock' ? undefined : 'out_of_stock' })"
        >
          Out of stock
        </button>
      </div>
      <div class="mt-3 space-y-1">
        <label class="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-700 transition hover:bg-slate-50">
          <input type="checkbox" class="checkbox" :checked="filters.onSale" @change="emit('change', { on_sale: filters.onSale ? undefined : '1' })" />
          On sale / discounted
        </label>
        <label class="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-700 transition hover:bg-slate-50">
          <input type="checkbox" class="checkbox" :checked="filters.featured" @change="emit('change', { featured: filters.featured ? undefined : '1' })" />
          Featured products
        </label>
      </div>
    </section>
  </div>
</template>
