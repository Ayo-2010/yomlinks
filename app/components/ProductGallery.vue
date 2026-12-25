<script setup lang="ts">
import type { ProductImage } from '~~/shared/types'

const props = defineProps<{
  images: ProductImage[]
  name: string
  badges?: Array<{ label: string; class: string }>
}>()

const active = ref(0)
const zooming = ref(false)
const origin = ref('50% 50%')
const lightbox = ref(false)
const lightboxImg = ref<HTMLImageElement | null>(null)

const list = computed<ProductImage[]>(() =>
  props.images.length ? props.images : [{ url: '/images/categories/computers.svg', alt: props.name, display_order: 0 }]
)
const safeIndex = computed(() => Math.min(active.value, list.value.length - 1))
const current = computed(() => list.value[safeIndex.value] ?? list.value[0]!)

watch(
  () => props.images,
  () => {
    active.value = 0
  }
)

function onMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  origin.value = `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}% ${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`
}

function step(delta: number) {
  const n = list.value.length
  if (n < 2) return
  active.value = (safeIndex.value + delta + n) % n
}

function onKey(e: KeyboardEvent) {
  if (!lightbox.value) return
  if (e.key === 'Escape') lightbox.value = false
  else if (e.key === 'ArrowRight') step(1)
  else if (e.key === 'ArrowLeft') step(-1)
}

watch(lightbox, async (open) => {
  if (!import.meta.client) return
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) {
    window.addEventListener('keydown', onKey)
    await nextTick()
    lightboxImg.value?.focus()
  } else {
    window.removeEventListener('keydown', onKey)
  }
})

onBeforeUnmount(() => {
  if (!import.meta.client) return
  window.removeEventListener('keydown', onKey)
  if (lightbox.value) document.body.style.overflow = ''
})
</script>

<template>
  <div>
    <!-- Main image -->
    <div class="relative aspect-square overflow-hidden rounded-3xl border border-line bg-[#eef2f8] shadow-card">
      <button
        type="button"
        class="block h-full w-full cursor-zoom-in overflow-hidden"
        :aria-label="`Open larger image of ${name}`"
        @mouseenter="zooming = true"
        @mouseleave="zooming = false"
        @mousemove="onMove"
        @click="lightbox = true"
      >
        <img
          :key="current.url"
          :src="current.url"
          :alt="current.alt || name"
          width="800"
          height="800"
          class="h-full w-full object-cover transition-transform duration-200 ease-out"
          :style="{ transformOrigin: origin, transform: zooming ? 'scale(1.9)' : 'scale(1)' }"
        />
      </button>

      <div v-if="badges?.length" class="pointer-events-none absolute top-4 left-4 z-10 flex flex-wrap gap-1.5">
        <span v-for="b in badges" :key="b.label" class="badge shadow-sm" :class="b.class">{{ b.label }}</span>
      </div>

      <span class="pointer-events-none absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-line backdrop-blur">
        <DynamicIcon name="ZoomIn" :size="14" /> Click to enlarge
      </span>
    </div>

    <!-- Thumbnails -->
    <div v-if="list.length > 1" class="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
      <button
        v-for="(img, i) in list"
        :key="img.url + i"
        type="button"
        class="relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#eef2f8] ring-1 transition-all"
        :class="i === safeIndex ? 'ring-2 ring-brand ring-offset-2' : 'ring-line hover:ring-slate-300'"
        :aria-label="`Show image ${i + 1} of ${name}`"
        :aria-current="i === safeIndex"
        @click="active = i"
      >
        <img :src="img.url" :alt="img.alt || `${name} thumbnail ${i + 1}`" class="h-full w-full object-cover" loading="lazy" />
      </button>
    </div>

    <!-- Lightbox -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="lightbox" class="fixed inset-0 z-[110] flex flex-col bg-night/95 backdrop-blur-sm" role="dialog" aria-modal="true" :aria-label="`${name} image viewer`">
          <div class="flex items-center justify-between gap-4 px-4 py-4 text-white sm:px-6">
            <p class="truncate text-sm font-medium text-slate-200">{{ name }}</p>
            <div class="flex items-center gap-3">
              <span class="text-xs text-slate-400">{{ safeIndex + 1 }} / {{ list.length }}</span>
              <button type="button" class="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20" aria-label="Close image viewer" @click="lightbox = false">
                <DynamicIcon name="X" :size="20" />
              </button>
            </div>
          </div>

          <div class="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-16" @click.self="lightbox = false">
            <img
              ref="lightboxImg"
              :src="current.url"
              :alt="current.alt || name"
              tabindex="-1"
              class="max-h-full max-w-full rounded-2xl bg-white object-contain shadow-pop outline-none"
            />
            <button
              v-if="list.length > 1"
              type="button"
              class="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25 sm:left-5"
              aria-label="Previous image"
              @click="step(-1)"
            >
              <DynamicIcon name="ChevronLeft" :size="22" />
            </button>
            <button
              v-if="list.length > 1"
              type="button"
              class="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25 sm:right-5"
              aria-label="Next image"
              @click="step(1)"
            >
              <DynamicIcon name="ChevronRight" :size="22" />
            </button>
          </div>

          <div v-if="list.length > 1" class="flex justify-center gap-2.5 px-4 pb-5">
            <button
              v-for="(img, i) in list"
              :key="'lb' + i"
              type="button"
              class="h-14 w-14 cursor-pointer overflow-hidden rounded-lg bg-white/10 ring-2 transition"
              :class="i === safeIndex ? 'ring-cyan-300' : 'ring-transparent opacity-60 hover:opacity-100'"
              :aria-label="`View image ${i + 1}`"
              @click="active = i"
            >
              <img :src="img.url" :alt="img.alt || `${name} thumbnail ${i + 1}`" class="h-full w-full object-cover" />
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
