<script setup lang="ts">
import type { ToastType } from '~/composables/useToast'

const { toasts, dismiss } = useToast()

const styles: Record<ToastType, { icon: string; wrap: string; iconWrap: string }> = {
  success: { icon: 'CircleCheck', wrap: 'border-green-200', iconWrap: 'bg-green-50 text-green-600' },
  error: { icon: 'CircleX', wrap: 'border-red-200', iconWrap: 'bg-red-50 text-red-600' },
  info: { icon: 'Info', wrap: 'border-blue-200', iconWrap: 'bg-blue-50 text-brand' },
  warning: { icon: 'AlertTriangle', wrap: 'border-amber-200', iconWrap: 'bg-amber-50 text-amber-600' }
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-4 bottom-4 z-[130] flex flex-col items-stretch gap-2.5 sm:inset-x-auto sm:top-5 sm:right-5 sm:bottom-auto sm:w-[380px]"
    aria-live="polite"
    aria-atomic="false"
  >
    <TransitionGroup name="toast">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="animate-toast-in pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-pop"
        :class="styles[t.type].wrap"
        role="status"
      >
        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg" :class="styles[t.type].iconWrap">
          <DynamicIcon :name="styles[t.type].icon" :size="18" />
        </span>
        <div class="min-w-0 flex-1 pt-0.5">
          <p class="text-sm font-semibold text-ink">{{ t.title }}</p>
          <p v-if="t.message" class="mt-0.5 text-[13px] leading-snug text-slate-600">{{ t.message }}</p>
        </div>
        <button
          type="button"
          class="-mr-1 -mt-0.5 grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink"
          aria-label="Dismiss notification"
          @click="dismiss(t.id)"
        >
          <DynamicIcon name="X" :size="15" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.22s ease, transform 0.25s var(--ease-out-soft);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.97);
}
.toast-move {
  transition: transform 0.25s var(--ease-out-soft);
}
</style>
