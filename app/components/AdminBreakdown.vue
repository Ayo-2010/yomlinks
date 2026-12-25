<script setup lang="ts">
export interface BreakdownItem {
  label: string
  value: number
  color?: string
  icon?: string
  hint?: string
}

const props = withDefaults(
  defineProps<{
    title: string
    icon?: string
    items: BreakdownItem[]
    emptyText?: string
    format?: 'number' | 'money'
    symbol?: string
  }>(),
  { icon: 'ChartPie', emptyText: 'No data yet.', format: 'number', symbol: '₦' }
)

const total = computed(() => props.items.reduce((sum, i) => sum + (Number(i.value) || 0), 0))
const max = computed(() => Math.max(1, ...props.items.map((i) => Number(i.value) || 0)))

function fmt(n: number): string {
  if (props.format === 'money') return formatMoney(n, props.symbol)
  return Number(n || 0).toLocaleString('en-NG')
}

function pct(v: number): string {
  if (total.value <= 0) return '0%'
  const p = (Number(v) / total.value) * 100
  return `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`
}
</script>

<template>
  <div class="admin-card flex flex-col p-5 sm:p-6">
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600">
          <DynamicIcon :name="icon" :size="17" />
        </span>
        <h3 class="text-sm font-semibold text-ink">{{ title }}</h3>
      </div>
      <span v-if="items.length" class="text-xs font-medium text-muted">{{ fmt(total) }} total</span>
    </div>

    <ul v-if="items.length" class="mt-5 space-y-4">
      <li v-for="item in items" :key="item.label">
        <div class="flex items-center justify-between gap-3 text-sm">
          <span class="flex min-w-0 items-center gap-2 text-slate-600">
            <span class="h-2 w-2 shrink-0 rounded-full" :class="item.color || 'bg-brand'" aria-hidden="true" />
            <span class="truncate">{{ item.label }}</span>
          </span>
          <span class="shrink-0 font-semibold text-ink">
            {{ fmt(item.value) }}
            <span class="ml-1 text-[11px] font-medium text-slate-400">{{ pct(item.value) }}</span>
          </span>
        </div>
        <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            class="h-full rounded-full transition-[width] duration-500"
            :class="item.color || 'bg-brand'"
            :style="{ width: `${Math.max(2, (Number(item.value) / max) * 100)}%` }"
          />
        </div>
        <p v-if="item.hint" class="mt-1 text-[11px] text-slate-400">{{ item.hint }}</p>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-center justify-center py-8 text-center">
      <span class="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400">
        <DynamicIcon :name="icon" :size="20" />
      </span>
      <p class="mt-3 text-sm text-muted">{{ emptyText }}</p>
    </div>
  </div>
</template>
