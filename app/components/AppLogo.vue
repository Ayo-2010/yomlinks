<script setup lang="ts">
const props = withDefaults(defineProps<{ light?: boolean; compact?: boolean }>(), { light: false, compact: false })

const { site } = useSite()
const brandName = computed(() => site.value?.businessName || 'Yomlinks')
const logoUrl = computed(() => site.value?.logoUrl || '')
</script>

<template>
  <NuxtLink
    to="/"
    class="group inline-flex shrink-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
    :aria-label="`${brandName} — home`"
  >
    <img v-if="logoUrl" :src="logoUrl" :alt="brandName" class="h-9 w-auto max-w-[150px] object-contain" />
    <template v-else>
      <span
        class="relative grid h-9 w-9 place-items-center overflow-hidden rounded-[11px] shadow-[0_6px_16px_-6px_rgb(37_99_235/0.7)] transition-transform duration-300 group-hover:-rotate-3"
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" class="h-9 w-9" fill="none">
          <defs>
            <linearGradient id="yl-logo-g" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop stop-color="#2563EB" />
              <stop offset="1" stop-color="#06B6D4" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="11" fill="url(#yl-logo-g)" />
          <path d="M11.5 11.5L20 21.5L28.5 11.5" stroke="white" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M20 21.5V29.5" stroke="white" stroke-width="3.4" stroke-linecap="round" />
          <circle cx="29.5" cy="27.5" r="2.6" fill="#A5F3FC" />
        </svg>
      </span>
      <span v-if="!compact" class="flex flex-col leading-none">
        <span class="text-[19px] font-bold tracking-[-0.03em]" :class="props.light ? 'text-white' : 'text-ink'">
          {{ brandName }}<span class="text-accent">.</span>
        </span>
        <span v-if="!compact" class="mt-0.5 text-[10px] font-medium tracking-[0.14em] uppercase" :class="props.light ? 'text-white/55' : 'text-slate-500'">
          Technology &amp; Repairs
        </span>
      </span>
    </template>
  </NuxtLink>
</template>
