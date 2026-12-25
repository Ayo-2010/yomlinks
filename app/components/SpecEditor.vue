<script setup lang="ts">
interface SpecRow {
  label: string
  value: string
}

const props = withDefaults(
  defineProps<{
    modelValue: SpecRow[]
    error?: string
    max?: number
  }>(),
  { error: '', max: 40 }
)

const emit = defineEmits<{ 'update:modelValue': [SpecRow[]] }>()

const rows = ref<SpecRow[]>(props.modelValue.map((r) => ({ ...r })))

watch(
  () => props.modelValue,
  (v) => {
    if (JSON.stringify(v) !== JSON.stringify(rows.value)) rows.value = v.map((r) => ({ ...r }))
  }
)

function sync() {
  emit(
    'update:modelValue',
    rows.value.map((r) => ({ label: r.label, value: r.value }))
  )
}

function addRow() {
  if (rows.value.length >= props.max) return
  rows.value.push({ label: '', value: '' })
  sync()
  nextTick(() => {
    const el = document.getElementById(`spec-label-${rows.value.length - 1}`) as HTMLInputElement | null
    el?.focus()
  })
}

function removeRow(i: number) {
  rows.value.splice(i, 1)
  sync()
}

function move(i: number, dir: -1 | 1) {
  const j = i + dir
  if (j < 0 || j >= rows.value.length) return
  const copy = [...rows.value]
  const tmp = copy[i]!
  copy[i] = copy[j]!
  copy[j] = tmp
  rows.value = copy
  sync()
}

function onInput() {
  sync()
}

/** Common specification labels to speed up data entry. */
const SUGGESTIONS = ['Processor', 'RAM', 'Storage', 'Display', 'Graphics', 'Operating System', 'Battery', 'Ports', 'Connectivity', 'Warranty', 'Print speed', 'Colour output']
function suggest(rowIndex: number, label: string) {
  const row = rows.value[rowIndex]
  if (!row) return
  row.label = label
  sync()
}
</script>

<template>
  <div>
    <div v-if="rows.length" class="space-y-2.5">
      <div
        v-for="(row, i) in rows"
        :key="i"
        class="group flex flex-col gap-2 rounded-xl border border-line bg-slate-50/60 p-2.5 sm:flex-row sm:items-center"
      >
        <span class="grid h-7 w-7 shrink-0 place-items-center self-start rounded-lg bg-white text-[11px] font-semibold text-slate-400 ring-1 ring-line sm:self-auto">
          {{ i + 1 }}
        </span>
        <div class="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <input
            :id="`spec-label-${i}`"
            v-model="row.label"
            type="text"
            class="input input-sm"
            list="spec-label-suggestions"
            placeholder="Label (e.g. Processor)"
            aria-label="Specification label"
            maxlength="80"
            @input="onInput"
          />
          <input
            v-model="row.value"
            type="text"
            class="input input-sm"
            placeholder="Value (e.g. Intel Core i7-1355U)"
            aria-label="Specification value"
            maxlength="400"
            @input="onInput"
          />
        </div>
        <div class="flex shrink-0 items-center gap-1 self-end sm:self-auto">
          <button
            type="button"
            class="btn-icon h-8 w-8 rounded-lg"
            :disabled="i === 0"
            :aria-label="`Move specification ${i + 1} up`"
            @click="move(i, -1)"
          >
            <DynamicIcon name="ArrowUp" :size="14" />
          </button>
          <button
            type="button"
            class="btn-icon h-8 w-8 rounded-lg"
            :disabled="i === rows.length - 1"
            :aria-label="`Move specification ${i + 1} down`"
            @click="move(i, 1)"
          >
            <DynamicIcon name="ArrowDown" :size="14" />
          </button>
          <button
            type="button"
            class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
            :aria-label="`Remove specification ${i + 1}`"
            @click="removeRow(i)"
          >
            <DynamicIcon name="Trash2" :size="14" />
          </button>
        </div>
      </div>
      <datalist id="spec-label-suggestions">
        <option v-for="s in SUGGESTIONS" :key="s" :value="s" />
      </datalist>
    </div>

    <div v-else class="rounded-xl border border-dashed border-line bg-slate-50/60 px-4 py-6 text-center">
      <span class="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-400 ring-1 ring-line">
        <DynamicIcon name="ClipboardList" :size="18" />
      </span>
      <p class="mt-2.5 text-sm font-medium text-slate-600">No specifications yet</p>
      <p class="mt-0.5 text-xs text-muted">Add the technical details customers care about — processor, memory, display, ports.</p>
    </div>

    <p v-if="error" class="field-error">{{ error }}</p>

    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" class="btn btn-outline btn-sm" :disabled="rows.length >= max" @click="addRow">
        <DynamicIcon name="Plus" :size="14" /> Add specification
      </button>
      <span class="text-xs text-muted">{{ rows.length }}/{{ max }} rows</span>
    </div>
  </div>
</template>
