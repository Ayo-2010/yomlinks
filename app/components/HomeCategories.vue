<script setup lang="ts">
import type { Category } from '~~/shared/types'

const props = defineProps<{ categories: Category[]; intro: { title: string; description: string } }>()

const shown = computed(() => props.categories.slice(0, 7))
</script>

<template>
  <section class="section">
    <div class="container-x">
      <div v-reveal>
        <SectionHeading eyebrow="Browse the range" :title="intro.title" :description="intro.description">
          <template #action>
            <NuxtLink to="/categories" class="btn btn-outline">
              All categories <DynamicIcon name="ArrowRight" :size="16" />
            </NuxtLink>
          </template>
        </SectionHeading>
      </div>

      <div class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <NuxtLink
          v-for="(cat, i) in shown"
          :key="cat.id"
          v-reveal="{ delay: (i % 4) * 60 }"
          :to="`/categories/${cat.slug}`"
          class="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white p-3.5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-slate-200 hover:shadow-lift"
        >
          <div class="relative aspect-[4/3] overflow-hidden rounded-xl bg-gradient-to-b from-white to-[#e9eef7]">
            <img
              :src="cat.image_url || '/images/categories/computers.svg'"
              :alt="cat.name"
              width="800"
              height="800"
              loading="lazy"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
            />
            <span class="absolute top-2.5 left-2.5 grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-brand shadow-sm ring-1 ring-line backdrop-blur">
              <DynamicIcon :name="categoryIcon(cat.slug)" :size="18" />
            </span>
          </div>

          <div class="flex flex-1 flex-col px-1.5 pt-4 pb-1.5">
            <div class="flex items-start justify-between gap-2">
              <h3 class="text-[16px] leading-snug font-semibold tracking-[-0.015em] text-ink transition-colors group-hover:text-brand">
                {{ cat.name }}
              </h3>
              <span class="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-400 transition-all group-hover:bg-brand group-hover:text-white">
                <DynamicIcon name="ArrowUpRight" :size="15" />
              </span>
            </div>
            <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{{ cat.description }}</p>
            <p class="mt-auto pt-4 text-xs font-medium text-slate-500">
              {{ cat.product_count ?? 0 }} product{{ (cat.product_count ?? 0) === 1 ? '' : 's' }}
              <template v-if="cat.children?.length"> · {{ cat.children.length }} subcategories</template>
            </p>
          </div>
        </NuxtLink>

        <!-- CTA card -->
        <NuxtLink
          v-reveal="{ delay: (shown.length % 4) * 60 }"
          to="/shop"
          class="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
        >
          <div class="absolute inset-0 bg-[radial-gradient(110%_100%_at_100%_0%,rgb(37_99_235/0.6),transparent_60%)]" aria-hidden="true" />
          <div class="bg-grid-dark absolute inset-0 opacity-70" aria-hidden="true" />
          <div class="relative flex items-center justify-between">
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-cyan-300 ring-1 ring-white/15">
              <DynamicIcon name="ShoppingBag" :size="21" />
            </span>
            <span class="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">Full catalogue</span>
          </div>
          <div class="relative">
            <h3 class="text-xl leading-snug font-semibold tracking-[-0.02em] text-white">Not sure where to start?</h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-300">Search every product, or filter by brand, price and availability.</p>
            <span class="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300">
              Explore all products <DynamicIcon name="ArrowRight" :size="15" class="transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
