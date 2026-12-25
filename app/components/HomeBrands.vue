<script setup lang="ts">
import type { Brand } from '~~/shared/types'

const props = defineProps<{ brands: Brand[]; intro: { title: string; description: string } }>()

const shown = computed(() => props.brands.filter((b) => b.logo_url).slice(0, 15))
</script>

<template>
  <section v-if="shown.length" class="section">
    <div class="container-x">
      <div v-reveal>
        <SectionHeading eyebrow="Brands we supply & service" :title="intro.title" :description="intro.description" align="center" />
      </div>

      <div v-reveal="{ delay: 80 }" class="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <NuxtLink
          v-for="b in shown"
          :key="b.id"
          :to="`/shop?brand=${b.slug}`"
          class="group flex h-[72px] items-center justify-center rounded-2xl border border-line bg-white px-4 py-3 shadow-[0_1px_2px_rgb(16_24_40/0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-card"
          :aria-label="`Shop ${b.name} products`"
        >
          <img
            :src="b.logo_url"
            :alt="b.name"
            width="320"
            height="120"
            loading="lazy"
            class="max-h-10 w-auto max-w-full object-contain opacity-75 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0"
          />
        </NuxtLink>
      </div>

      <p class="mt-6 text-center text-sm text-muted">
        Looking for a brand you don't see?
        <NuxtLink to="/contact" class="link">Ask us</NuxtLink> — we source many more products on request.
      </p>
    </div>
  </section>
</template>
