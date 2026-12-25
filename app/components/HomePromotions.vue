<script setup lang="ts">
import type { Promotion } from '~~/shared/types'

const props = defineProps<{ promotions: Promotion[] }>()

const THEMES: Record<string, { wrap: string; badge: string; muted: string; glow: string }> = {
  blue: {
    wrap: 'bg-gradient-to-br from-[#1e40af] via-[#2563eb] to-[#0891b2] text-white',
    badge: 'bg-white/15 text-white ring-1 ring-white/25',
    muted: 'text-blue-100',
    glow: 'bg-white/20'
  },
  dark: {
    wrap: 'bg-ink text-white',
    badge: 'bg-white/10 text-cyan-200 ring-1 ring-white/15',
    muted: 'text-slate-300',
    glow: 'bg-brand-bright/40'
  },
  cyan: {
    wrap: 'bg-gradient-to-br from-[#0e7490] via-[#0891b2] to-[#2563eb] text-white',
    badge: 'bg-white/15 text-white ring-1 ring-white/25',
    muted: 'text-cyan-50',
    glow: 'bg-white/25'
  },
  amber: {
    wrap: 'bg-gradient-to-br from-[#d97706] via-[#ea580c] to-[#b45309] text-white',
    badge: 'bg-black/15 text-white ring-1 ring-black/10',
    muted: 'text-amber-50',
    glow: 'bg-amber-200/30'
  }
}
const theme = (t: string) => THEMES[t] ?? THEMES.blue!

const items = computed(() => props.promotions.slice(0, 6))
const isExternal = (url: string) => /^https?:\/\//i.test(url || '')
</script>

<template>
  <section v-if="items.length" class="section">
    <div class="container-x">
      <div v-reveal>
        <SectionHeading
          eyebrow="Current offers"
          title="Deals worth acting on"
          description="Limited-time promotions on selected products and services. While stocks last."
        />
      </div>

      <div class="mt-10 grid gap-5 lg:grid-cols-3">
        <template v-for="(promo, i) in items" :key="promo.id">
          <article
            v-reveal="{ delay: (i % 3) * 80 }"
            class="group relative isolate flex flex-col justify-between overflow-hidden rounded-3xl p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7"
            :class="[theme(promo.theme).wrap, i === 0 && items.length > 1 ? 'lg:col-span-2' : '', i === 0 ? 'min-h-[300px]' : 'min-h-[250px]']"
          >
            <div class="absolute -top-20 -right-16 -z-10 h-64 w-64 rounded-full blur-3xl" :class="theme(promo.theme).glow" aria-hidden="true" />
            <div class="bg-grid-dark absolute inset-0 -z-10 opacity-50" aria-hidden="true" />

            <div :class="i === 0 && items.length > 1 ? 'md:grid md:grid-cols-[1.15fr_0.85fr] md:items-center md:gap-8' : ''">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span v-if="promo.badge" class="badge !px-2.5 !py-1 text-[11px]" :class="theme(promo.theme).badge">{{ promo.badge }}</span>
                  <span v-if="promo.ends_at" class="text-[11px] font-medium text-white/70">Ends {{ formatDate(promo.ends_at) }}</span>
                </div>

                <h3 class="mt-4 font-semibold tracking-[-0.03em] text-white" :class="i === 0 && items.length > 1 ? 'text-3xl leading-[1.08] sm:text-[2.15rem]' : 'text-2xl leading-tight'">
                  {{ promo.title }}
                </h3>
                <p v-if="promo.subtitle" class="mt-2 text-sm font-medium" :class="theme(promo.theme).muted">{{ promo.subtitle }}</p>
                <p v-if="promo.description" class="mt-2 max-w-md text-sm leading-relaxed" :class="theme(promo.theme).muted">{{ promo.description }}</p>

                <p v-if="promo.discount_text" class="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">{{ promo.discount_text }}</p>

                <div class="mt-5 flex flex-wrap items-center gap-3">
                  <NuxtLink
                    v-if="!isExternal(promo.cta_url)"
                    :to="promo.cta_url || '/shop'"
                    class="btn btn-white btn-sm sm:btn"
                  >
                    {{ promo.cta_label || 'Shop now' }}
                    <DynamicIcon name="ArrowRight" :size="16" />
                  </NuxtLink>
                  <a v-else :href="promo.cta_url" target="_blank" rel="noopener" class="btn btn-white btn-sm sm:btn">
                    {{ promo.cta_label || 'Shop now' }}
                    <DynamicIcon name="ArrowUpRight" :size="16" />
                  </a>
                </div>
              </div>

              <div v-if="promo.image_url && i === 0 && items.length > 1" class="relative mt-6 hidden md:mt-0 md:block">
                <div class="overflow-hidden rounded-2xl bg-white/10 p-3 ring-1 ring-white/20 backdrop-blur">
                  <img
                    :src="promo.image_url"
                    :alt="promo.title"
                    width="600"
                    height="450"
                    loading="lazy"
                    class="aspect-[4/3] w-full rounded-xl object-cover shadow-pop transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </div>
            </div>
          </article>
        </template>
      </div>
    </div>
  </section>
</template>
