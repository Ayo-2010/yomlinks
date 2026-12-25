<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    eyebrow?: string
  }>(),
  { description: '', eyebrow: '' }
)
</script>

<template>
  <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <p v-if="eyebrow" class="eyebrow !text-[11px]">{{ eyebrow }}</p>
      <h2 class="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[1.75rem]">{{ title }}</h2>
      <p v-if="description" class="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{{ description }}</p>
      <slot name="meta" />
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2.5">
      <slot name="actions" />
    </div>
  </div>
</template>
