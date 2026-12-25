<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description?: string
    align?: 'left' | 'center'
    light?: boolean
  }>(),
  { eyebrow: '', description: '', align: 'left', light: false }
)
</script>

<template>
  <div
    class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
    :class="align === 'center' ? 'text-center sm:flex-col sm:items-center' : ''"
  >
    <div class="max-w-2xl" :class="align === 'center' ? 'mx-auto' : ''">
      <p v-if="eyebrow" class="eyebrow" :class="light ? 'text-cyan-300' : ''">
        <span class="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
        {{ eyebrow }}
      </p>
      <h2 class="h-section mt-3" :class="light ? '!text-white' : ''">{{ title }}</h2>
      <p v-if="description" class="lead mt-3.5" :class="light ? '!text-slate-300' : ''">{{ description }}</p>
    </div>
    <div v-if="$slots.action" class="shrink-0">
      <slot name="action" />
    </div>
  </div>
</template>
