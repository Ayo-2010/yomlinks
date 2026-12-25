<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    months: Array<{ key: string; label: string; revenue: number; orders: number }>
    symbol?: string
  }>(),
  { symbol: '₦' }
)

const max = computed(() => Math.max(1, ...props.months.map((m) => Number(m.revenue) || 0)))
const totalRevenue = computed(() => props.months.reduce((s, m) => s + (Number(m.revenue) || 0), 0))
const totalOrders = computed(() => props.months.reduce((s, m) => s + (Number(m.orders) || 0), 0))
const hasData = computed(() => props.months.some((m) => m.revenue > 0))

function heightPct(revenue: number): string {
  if (!revenue || revenue <= 0) return '0%'
  return `${Math.max(4, (revenue / max.value) * 100)}%`
}

function compactMoney(n: number): string {
  if (n >= 1_000_000) return `${props.symbol}${(n / 1_000_000).toFixed(1)}m`
  if (n >= 1_000) return `${props.symbol}${Math.round(n / 1000)}k`
  return formatMoney(n, props.symbol)
}
</script>

<template>
  <div class="admin-card flex flex-col p-5 sm:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
          <DynamicIcon name="ChartColumn" :size="17" />
        </span>
        <div>
          <h3 class="text-sm font-semibold text-ink">Paid revenue</h3>
          <p class="text-xs text-muted">Last 6 months · confirmed paid orders only</p>
        </div>
      </div>
      <div class="flex items-center gap-5 text-right">
        <div>
          <p class="text-[11px] font-medium tracking-wide text-slate-500 uppercase">Revenue</p>
          <p class="text-lg font-semibold tracking-tight text-ink">{{ formatMoney(totalRevenue, symbol) }}</p>
        </div>
        <div>
          <p class="text-[11px] font-medium tracking-wide text-slate-500 uppercase">Orders</p>
          <p class="text-lg font-semibold tracking-tight text-ink">{{ totalOrders }}</p>
        </div>
      </div>
    </div>

    <div class="relative mt-6 flex h-56 items-end gap-2 sm:gap-4" role="img" :aria-label="`Monthly paid revenue for the last six months, total ${formatMoney(totalRevenue, symbol)}`">
      <div class="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between" aria-hidden="true">
        <span class="border-t border-dashed border-line" />
        <span class="border-t border-dashed border-line" />
        <span class="border-t border-dashed border-line" />
        <span class="border-t border-line" />
      </div>

      <div v-for="m in months" :key="m.key" class="group relative flex h-full flex-1 flex-col items-center justify-end">
        <p
          class="mb-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors"
          :class="m.revenue > 0 ? 'text-slate-600 group-hover:text-brand' : 'text-slate-300'"
        >
          {{ m.revenue > 0 ? compactMoney(m.revenue) : '—' }}
        </p>
        <div class="flex w-full flex-1 items-end justify-center">
          <div
            class="relative w-full max-w-[44px] rounded-t-lg transition-all duration-500"
            :class="m.revenue > 0 ? 'bg-gradient-to-t from-brand to-brand-bright shadow-[0_-6px_18px_-8px_rgb(37_99_235/0.6)] group-hover:from-blue-700 group-hover:to-brand' : 'bg-slate-100'"
            :style="{ height: m.revenue > 0 ? heightPct(m.revenue) : '3px' }"
          >
            <span class="pointer-events-none absolute inset-x-0 bottom-full z-10 mx-auto mb-2 hidden w-max -translate-y-1 rounded-lg bg-ink px-2.5 py-1.5 text-center text-[11px] leading-tight text-white shadow-pop group-hover:block">
              <span class="block font-semibold">{{ formatMoney(m.revenue, symbol) }}</span>
              <span class="block text-slate-300">{{ m.orders }} paid order{{ m.orders === 1 ? '' : 's' }}</span>
            </span>
          </div>
        </div>
        <span class="mt-2.5 text-[11px] font-medium text-slate-500">{{ m.label }}</span>
      </div>
    </div>

    <p v-if="!hasData" class="mt-3 text-center text-xs text-muted">
      No paid orders in this period yet — the chart fills in automatically as orders are marked paid.
    </p>
  </div>
</template>
