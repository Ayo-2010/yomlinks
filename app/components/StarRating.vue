<script setup lang="ts">
import { Star } from '@lucide/vue'

const props = withDefaults(defineProps<{ rating: number; size?: number; showValue?: boolean; reviews?: number }>(), {
  size: 16,
  showValue: false,
  reviews: undefined
})

const value = computed(() => Math.max(0, Math.min(5, Number(props.rating) || 0)))

function fill(i: number): number {
  return Math.round(Math.max(0, Math.min(1, value.value - (i - 1))) * 100)
}
</script>

<template>
  <span class="inline-flex items-center gap-1.5" role="img" :aria-label="`${value.toFixed(1)} out of 5 stars`">
    <span class="inline-flex items-center gap-0.5">
      <span v-for="i in 5" :key="i" class="relative inline-flex" :style="{ width: `${size}px`, height: `${size}px` }">
        <Star class="absolute inset-0 text-slate-200" :size="size" fill="currentColor" :stroke-width="0" aria-hidden="true" />
        <span class="absolute inset-0 overflow-hidden" :style="{ width: `${fill(i)}%` }">
          <Star class="text-amber-400" :size="size" fill="currentColor" :stroke-width="0" aria-hidden="true" />
        </span>
      </span>
    </span>
    <span v-if="showValue" class="text-xs font-semibold text-slate-700">
      {{ value.toFixed(1) }}<span v-if="reviews !== undefined" class="font-normal text-slate-500"> ({{ reviews }})</span>
    </span>
  </span>
</template>
