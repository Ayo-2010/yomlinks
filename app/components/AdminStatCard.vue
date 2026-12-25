<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string
    value: string | number
    icon: string
    hint?: string
    tone?: 'brand' | 'green' | 'amber' | 'red' | 'cyan' | 'violet' | 'slate'
    to?: string
  }>(),
  { hint: '', tone: 'brand', to: '' }
)

const NuxtLinkComp = resolveComponent('NuxtLink')

const TONES: Record<string, { iconWrap: string; value: string }> = {
  brand: { iconWrap: 'bg-brand-soft text-brand', value: 'text-ink' },
  green: { iconWrap: 'bg-green-50 text-green-600', value: 'text-ink' },
  amber: { iconWrap: 'bg-amber-50 text-amber-600', value: 'text-ink' },
  red: { iconWrap: 'bg-red-50 text-red-600', value: 'text-ink' },
  cyan: { iconWrap: 'bg-cyan-50 text-cyan-600', value: 'text-ink' },
  violet: { iconWrap: 'bg-violet-50 text-violet-600', value: 'text-ink' },
  slate: { iconWrap: 'bg-slate-100 text-slate-600', value: 'text-ink' }
}

const tone = computed(() => TONES[props.tone] || TONES.brand!)
</script>

<template>
  <component
    :is="to ? NuxtLinkComp : 'div'"
    :to="to || undefined"
    class="admin-card group flex items-start gap-4 p-5 transition duration-200"
    :class="to ? 'hover:-translate-y-0.5 hover:shadow-lift' : ''"
  >
    <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl" :class="tone.iconWrap">
      <DynamicIcon :name="icon" :size="20" />
    </span>
    <div class="min-w-0 flex-1">
      <p class="text-[12px] font-medium tracking-wide text-slate-500">{{ label }}</p>
      <p class="mt-0.5 text-2xl font-semibold tracking-[-0.03em]" :class="tone.value">{{ value }}</p>
      <p v-if="hint" class="mt-1 text-xs leading-snug text-muted">{{ hint }}</p>
    </div>
    <DynamicIcon
      v-if="to"
      name="ArrowUpRight"
      :size="15"
      class="mt-1 text-slate-300 transition group-hover:text-brand"
    />
  </component>
</template>
