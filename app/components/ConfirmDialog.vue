<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    message?: string
    confirmLabel?: string
    cancelLabel?: string
    tone?: 'danger' | 'primary'
    loading?: boolean
    icon?: string
  }>(),
  { title: 'Are you sure?', message: '', confirmLabel: 'Confirm', cancelLabel: 'Cancel', tone: 'danger', loading: false, icon: '' }
)

const emit = defineEmits<{ 'update:modelValue': [boolean]; confirm: [] }>()

const iconName = computed(() => props.icon || (props.tone === 'danger' ? 'AlertTriangle' : 'CircleHelp'))
</script>

<template>
  <AppModal
    :model-value="modelValue"
    size="sm"
    :persistent="loading"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="flex flex-col items-start gap-4 sm:flex-row">
      <span
        class="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
        :class="tone === 'danger' ? 'bg-red-50 text-danger' : 'bg-blue-50 text-brand'"
      >
        <DynamicIcon :name="iconName" :size="22" />
      </span>
      <div class="min-w-0">
        <h2 class="text-lg font-semibold tracking-[-0.02em]">{{ title }}</h2>
        <p v-if="message" class="mt-1.5 text-sm leading-relaxed text-slate-600">{{ message }}</p>
        <slot />
      </div>
    </div>
    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="loading" @click="emit('update:modelValue', false)">
        {{ cancelLabel }}
      </button>
      <button
        type="button"
        class="btn"
        :class="tone === 'danger' ? 'btn-danger' : 'btn-primary'"
        :disabled="loading"
        @click="emit('confirm')"
      >
        <DynamicIcon v-if="loading" name="LoaderCircle" :size="16" class="animate-spin" />
        {{ confirmLabel }}
      </button>
    </template>
  </AppModal>
</template>
