<script setup lang="ts">
withDefaults(defineProps<{ icon?: string; title: string; text?: string; compact?: boolean }>(), {
  icon: 'Inbox',
  text: '',
  compact: false
})
</script>

<template>
  <div class="flex flex-col items-center justify-center px-4 text-center" :class="compact ? 'py-8' : 'py-16'">
    <span class="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
      <DynamicIcon :name="icon" :size="26" />
    </span>
    <h3 class="mt-4 text-base font-semibold text-ink">{{ title }}</h3>
    <p v-if="text" class="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{{ text }}</p>
    <div v-if="$slots.default" class="mt-5">
      <slot />
    </div>
  </div>
</template>
