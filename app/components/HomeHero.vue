<script setup lang="ts">
import type { Category, ContentSettings, HomeData, Product } from '~~/shared/types'

const props = defineProps<{
  hero: ContentSettings['hero']
  stats: HomeData['stats']
  spotlight?: Product | null
  categories?: Category[]
}>()

const { money } = useSite()

const parts = computed(() => {
  const h = props.hero.heading || ''
  const hl = props.hero.highlight || ''
  if (hl && h.includes(hl)) {
    const i = h.indexOf(hl)
    return { before: h.slice(0, i), hl, after: h.slice(i + hl.length) }
  }
  return { before: h, hl: '', after: '' }
})

const spotlightImage = computed(() => props.spotlight?.primary_image || props.spotlight?.images?.[0]?.url || '/images/categories/computers.svg')

const statItems = computed(() => [
  { value: `${props.stats.products}+`, label: 'Products in catalogue' },
  { value: `${props.stats.services}`, label: 'Technical services' },
  { value: `${props.stats.brands}`, label: 'Trusted brands' }
])

const quickCats = computed(() => (props.categories || []).slice(0, 5))
</script>

<template>
  <section class="relative isolate overflow-hidden bg-night text-white">
    <!-- Backdrop -->
    <div class="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#0b1220_0%,#0d1730_55%,#0b1220_100%)]" aria-hidden="true" />
    <div
      class="absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_78%_18%,rgb(37_99_235/0.42),transparent_60%),radial-gradient(45%_55%_at_8%_85%,rgb(6_182_212/0.2),transparent_60%)]"
      aria-hidden="true"
    />
    <div class="bg-grid-dark absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" aria-hidden="true" />
    <div class="absolute -top-24 -left-24 -z-10 h-72 w-72 rounded-full bg-brand-bright/20 blur-3xl" aria-hidden="true" />
    <div class="absolute top-1/3 -right-16 -z-10 h-96 w-96 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />

    <div class="container-x relative grid items-center gap-12 pt-12 pb-24 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pt-20 lg:pb-32">
      <!-- Copy -->
      <div v-reveal>
        <p class="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-cyan-200 uppercase backdrop-blur sm:text-xs">
          <span class="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
            <span class="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
          </span>
          <span class="truncate">{{ hero.eyebrow || 'Computers · Accessories · Printers · Repairs' }}</span>
        </p>

        <h1 class="h-display mt-6 !text-white">
          {{ parts.before }}<span v-if="parts.hl" class="text-gradient">{{ parts.hl }}</span>{{ parts.after }}
        </h1>

        <p class="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
          {{ hero.description }}
        </p>

        <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <NuxtLink :to="hero.primary_href || '/shop'" class="btn btn-primary btn-lg">
            {{ hero.primary_label || 'Explore Products' }}
            <DynamicIcon name="ArrowRight" :size="18" />
          </NuxtLink>
          <NuxtLink :to="hero.secondary_href || '/repairs'" class="btn btn-outline-light btn-lg">
            <DynamicIcon name="Wrench" :size="17" />
            {{ hero.secondary_label || 'Book a Repair' }}
          </NuxtLink>
        </div>

        <!-- Stats (live counts from the catalogue) -->
        <dl class="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
          <div v-for="s in statItems" :key="s.label">
            <dt class="sr-only">{{ s.label }}</dt>
            <dd class="text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[28px]">{{ s.value }}</dd>
            <dd class="mt-0.5 text-xs leading-snug text-slate-400">{{ s.label }}</dd>
          </div>
        </dl>

        <div v-if="quickCats.length" class="mt-7 flex flex-wrap items-center gap-2">
          <span class="text-xs font-medium text-slate-400">Popular:</span>
          <NuxtLink
            v-for="c in quickCats"
            :key="c.id"
            :to="`/categories/${c.slug}`"
            class="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-300/50 hover:bg-white/10 hover:text-white"
          >
            <DynamicIcon :name="categoryIcon(c.slug)" :size="13" class="text-cyan-300" />
            {{ c.name }}
          </NuxtLink>
        </div>
      </div>

      <!-- Visual -->
      <div v-reveal="{ type: 'zoom', delay: 120 }" class="relative mx-auto w-full max-w-md lg:max-w-none">
        <div class="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-tr from-brand/30 via-transparent to-accent/25 blur-2xl" aria-hidden="true" />

        <!-- Spotlight product card -->
        <div class="relative rounded-[28px] border border-white/12 bg-white/[0.06] p-3 shadow-pop backdrop-blur-xl sm:p-4">
          <div v-if="spotlight" class="overflow-hidden rounded-[20px] bg-white">
            <NuxtLink :to="`/products/${spotlight.slug}`" class="relative block aspect-[4/3.4] overflow-hidden bg-gradient-to-b from-white to-[#e9eef7]">
              <img
                :src="spotlightImage"
                :alt="spotlight.name"
                width="800"
                height="800"
                class="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                fetchpriority="high"
              />
              <span v-if="spotlight.discount_percent" class="badge badge-red absolute top-3 left-3 shadow-sm">-{{ spotlight.discount_percent }}%</span>
              <span class="badge badge-green absolute top-3 right-3 shadow-sm"><DynamicIcon name="ShieldCheck" :size="12" /> {{ spotlight.condition }}</span>
            </NuxtLink>
            <div class="flex items-center justify-between gap-3 border-t border-line bg-white px-4 py-3.5">
              <div class="min-w-0">
                <p class="text-[11px] font-semibold tracking-[0.1em] text-brand uppercase">{{ spotlight.brand_name || 'Featured product' }}</p>
                <NuxtLink :to="`/products/${spotlight.slug}`" class="mt-0.5 block truncate text-sm font-semibold text-ink hover:text-brand">
                  {{ spotlight.name }}
                </NuxtLink>
              </div>
              <div class="shrink-0 text-right">
                <p class="text-base font-bold tracking-[-0.02em] text-ink">{{ money(spotlight.price) }}</p>
                <p v-if="spotlight.previous_price && spotlight.previous_price > spotlight.price" class="text-xs text-slate-400 line-through">{{ money(spotlight.previous_price) }}</p>
              </div>
            </div>
          </div>
          <div v-else class="grid aspect-[4/3.2] place-items-center rounded-[20px] bg-gradient-to-br from-white/15 to-white/5">
            <div class="text-center">
              <span class="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-cyan-300"><DynamicIcon name="Laptop" :size="30" /></span>
              <p class="mt-3 text-sm font-medium text-slate-200">Quality technology, expert advice</p>
            </div>
          </div>
        </div>

        <!-- Floating badge: support -->
        <div class="animate-float absolute -top-5 -left-3 z-10 flex max-w-[230px] items-center gap-3 rounded-2xl border border-white/15 bg-white/95 p-3 text-ink shadow-pop backdrop-blur sm:-left-8">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
            <DynamicIcon name="Headset" :size="20" />
          </span>
          <div class="min-w-0">
            <p class="truncate text-[13px] font-semibold">{{ hero.badge_title || 'Expert technical support' }}</p>
            <p class="line-clamp-2 text-[11px] leading-snug text-muted">{{ hero.badge_text || 'Before and after you buy' }}</p>
          </div>
        </div>

        <!-- Floating badge: repair -->
        <div class="animate-float-slow absolute -right-2 -bottom-6 z-10 flex items-center gap-3 rounded-2xl border border-white/15 bg-ink/95 px-3.5 py-3 text-white shadow-pop backdrop-blur sm:-right-6">
          <span class="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-400/15 text-cyan-300">
            <DynamicIcon name="Wrench" :size="19" />
            <span class="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-ink" />
          </span>
          <div>
            <p class="text-[13px] font-semibold">Repairs &amp; upgrades</p>
            <p class="text-[11px] text-slate-400">Book online · Track progress</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom fade into page -->
    <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0b1220] to-transparent opacity-60" aria-hidden="true" />
  </section>
</template>
