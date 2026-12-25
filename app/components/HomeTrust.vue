<script setup lang="ts">
import type { TrustItem } from '~~/shared/types'

defineProps<{ items: TrustItem[] }>()
</script>

<template>
  <section v-if="items.length" class="relative z-10 -mt-12 sm:-mt-14" aria-label="Why shop with us">
    <div class="container-x">
      <div class="grid gap-4 rounded-3xl border border-line bg-white p-4 shadow-lift sm:grid-cols-2 lg:grid-cols-4 lg:p-5">
        <div
          v-for="(item, i) in items"
          :key="item.title"
          v-reveal="{ delay: i * 70 }"
          class="group flex gap-4 rounded-2xl p-3.5 transition-colors hover:bg-surface sm:p-4"
        >
          <span class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand ring-1 ring-blue-100 transition-transform duration-300 group-hover:scale-105">
            <DynamicIcon :name="item.icon || 'ShieldCheck'" :size="22" />
          </span>
          <div class="min-w-0">
            <h3 class="text-[15px] font-semibold tracking-[-0.01em]">{{ item.title }}</h3>
            <p class="mt-1 text-[13px] leading-relaxed text-muted">{{ item.text }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
