<script setup lang="ts">
const props = withDefaults(defineProps<{ page: number; pages: number; total?: number }>(), { total: undefined })
const emit = defineEmits<{ 'update:page': [number] }>()

/** Compact page list with ellipses, e.g. 1 … 4 5 6 … 12 */
const items = computed<Array<number | '…'>>(() => {
  const pages = Math.max(1, props.pages)
  const current = Math.min(Math.max(1, props.page), pages)
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const out: Array<number | '…'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(pages - 1, current + 1)
  if (start > 2) out.push('…')
  for (let i = start; i <= end; i++) out.push(i)
  if (end < pages - 1) out.push('…')
  out.push(pages)
  return out
})

function go(p: number) {
  const next = Math.min(Math.max(1, p), props.pages)
  if (next !== props.page) emit('update:page', next)
}
</script>

<template>
  <nav v-if="pages > 1" class="flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
    <p v-if="total !== undefined" class="text-sm text-muted">
      Page <span class="font-semibold text-ink">{{ page }}</span> of {{ pages }} · {{ total.toLocaleString('en-NG') }} results
    </p>
    <div class="flex items-center gap-1.5">
      <button type="button" class="btn btn-outline btn-sm" :disabled="page <= 1" aria-label="Previous page" @click="go(page - 1)">
        <DynamicIcon name="ChevronLeft" :size="16" />
        <span class="hidden sm:inline">Previous</span>
      </button>
      <template v-for="(it, i) in items" :key="`${it}-${i}`">
        <span v-if="it === '…'" class="px-1.5 text-sm text-slate-400" aria-hidden="true">…</span>
        <button
          v-else
          type="button"
          class="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-sm font-semibold transition"
          :class="it === page ? 'bg-brand text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
          :aria-current="it === page ? 'page' : undefined"
          :aria-label="`Page ${it}`"
          @click="go(it)"
        >
          {{ it }}
        </button>
      </template>
      <button type="button" class="btn btn-outline btn-sm" :disabled="page >= pages" aria-label="Next page" @click="go(page + 1)">
        <span class="hidden sm:inline">Next</span>
        <DynamicIcon name="ChevronRight" :size="16" />
      </button>
    </div>
  </nav>
</template>
