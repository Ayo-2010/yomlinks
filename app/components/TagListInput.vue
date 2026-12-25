<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string[]
    placeholder?: string
    max?: number
    error?: string
    hint?: string
    itemLabel?: string
    allowLineBreaks?: boolean
  }>(),
  { placeholder: 'Type and press Enter', max: 20, error: '', hint: '', itemLabel: 'item', allowLineBreaks: false }
)

const emit = defineEmits<{ 'update:modelValue': [string[]] }>()

const draft = ref('')
const inputEl = ref<HTMLInputElement | HTMLTextAreaElement | null>(null)

const atMax = computed(() => props.modelValue.length >= props.max)

function add(raw?: string) {
  const source = raw ?? draft.value
  const parts = source
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (!parts.length) {
    draft.value = ''
    return
  }
  const next = [...props.modelValue]
  for (const p of parts) {
    if (next.length >= props.max) break
    if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p.slice(0, 200))
  }
  draft.value = ''
  emit('update:modelValue', next)
}

function remove(i: number) {
  const next = [...props.modelValue]
  next.splice(i, 1)
  emit('update:modelValue', next)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && (!props.allowLineBreaks || !e.shiftKey)) {
    e.preventDefault()
    add()
  } else if (e.key === 'Backspace' && !draft.value && props.modelValue.length) {
    remove(props.modelValue.length - 1)
  }
}
</script>

<template>
  <div>
    <div
      class="flex flex-wrap items-center gap-1.5 rounded-xl border bg-white px-2 py-2 shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition focus-within:border-brand focus-within:ring-4 focus-within:ring-blue-500/10"
      :class="error ? 'border-danger' : 'border-line'"
    >
      <span
        v-for="(item, i) in modelValue"
        :key="`${item}-${i}`"
        class="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-brand-soft py-1 pr-1 pl-2.5 text-[13px] font-medium text-blue-800"
      >
        <span class="max-w-[260px] truncate" :title="item">{{ item }}</span>
        <button
          type="button"
          class="grid h-5 w-5 shrink-0 place-items-center rounded-md text-blue-500 transition hover:bg-blue-200/70 hover:text-blue-900"
          :aria-label="`Remove ${item}`"
          @click="remove(i)"
        >
          <DynamicIcon name="X" :size="12" />
        </button>
      </span>

      <input
        ref="inputEl"
        v-model="draft"
        type="text"
        class="min-w-[140px] flex-1 border-0 bg-transparent px-1.5 py-1 text-sm text-ink outline-none placeholder:text-slate-400"
        :placeholder="atMax ? `Limit of ${max} reached` : modelValue.length ? 'Add another…' : placeholder"
        :disabled="atMax"
        :aria-label="placeholder"
        @keydown="onKeydown"
        @blur="add()"
      />
    </div>

    <div class="mt-1.5 flex items-center justify-between gap-3">
      <p v-if="error" class="field-error !mt-0">{{ error }}</p>
      <p v-else-if="hint" class="text-xs text-muted">{{ hint }}</p>
      <p v-else class="text-xs text-muted">Press Enter or comma to add · Backspace removes the last one</p>
      <span class="shrink-0 text-[11px] font-medium text-slate-400">{{ modelValue.length }}/{{ max }}</span>
    </div>
  </div>
</template>
