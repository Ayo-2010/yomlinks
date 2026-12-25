<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: boolean
    label: string
    description?: string
    disabled?: boolean
  }>(),
  { description: '', disabled: false }
)
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()
</script>

<template>
  <div class="flex items-start justify-between gap-4">
    <div class="min-w-0">
      <p class="text-sm font-medium text-ink" :class="disabled ? 'opacity-60' : ''">{{ label }}</p>
      <p v-if="description" class="mt-0.5 text-xs leading-relaxed text-muted">{{ description }}</p>
    </div>
    <button
      type="button"
      role="switch"
      :aria-checked="modelValue"
      :aria-label="label"
      :disabled="disabled"
      class="relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-4 focus-visible:ring-blue-500/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      :class="modelValue ? 'bg-brand' : 'bg-slate-300'"
      @click="emit('update:modelValue', !modelValue)"
    >
      <span
        class="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200"
        :class="modelValue ? 'translate-x-[22px]' : 'translate-x-0.5'"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
