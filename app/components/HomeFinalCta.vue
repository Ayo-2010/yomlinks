<script setup lang="ts">
import type { ContentSettings } from '~~/shared/types'

defineProps<{ cta: ContentSettings['final_cta'] }>()

const { site } = useSite()
const ui = useUi()
</script>

<template>
  <section class="pb-16 sm:pb-20 lg:pb-24">
    <div class="container-x">
      <div
        v-reveal="{ type: 'zoom' }"
        class="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#1d4ed8] via-[#2563eb] to-[#0891b2] px-6 py-12 text-white shadow-lift sm:px-12 sm:py-16 lg:px-16"
      >
        <div class="bg-grid-dark absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
        <div class="absolute -top-24 -right-16 -z-10 h-72 w-72 rounded-full bg-cyan-300/25 blur-3xl" aria-hidden="true" />
        <div class="absolute -bottom-24 -left-10 -z-10 h-72 w-72 rounded-full bg-blue-900/40 blur-3xl" aria-hidden="true" />

        <div class="grid items-center gap-8 lg:grid-cols-[1.2fr_auto]">
          <div class="max-w-2xl">
            <p class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-cyan-100 uppercase ring-1 ring-white/20">
              <DynamicIcon name="Sparkles" :size="13" /> Let's get started
            </p>
            <h2 class="mt-4 text-3xl leading-[1.08] font-semibold tracking-[-0.035em] text-white sm:text-4xl lg:text-[2.75rem]">
              {{ cta.heading }}
            </h2>
            <p class="mt-4 text-base leading-relaxed text-blue-50/90">{{ cta.description }}</p>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <NuxtLink :to="cta.primary_href || '/shop'" class="btn btn-white btn-lg">
              {{ cta.primary_label || 'Browse Products' }} <DynamicIcon name="ArrowRight" :size="18" />
            </NuxtLink>
            <NuxtLink :to="cta.secondary_href || '/contact'" class="btn btn-outline-light btn-lg">
              <DynamicIcon name="Phone" :size="17" /> {{ cta.secondary_label || 'Contact Us' }}
            </NuxtLink>
          </div>
        </div>

        <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-6 text-sm text-blue-50/90">
          <a v-if="site.phone" :href="telLink(site.phone)" class="flex items-center gap-2 font-medium transition hover:text-white">
            <DynamicIcon name="Phone" :size="16" /> {{ site.phone }}
          </a>
          <button type="button" class="flex cursor-pointer items-center gap-2 font-medium transition hover:text-white" @click="ui.openEnquiry({ type: 'general' })">
            <DynamicIcon name="Mail" :size="16" /> Send an enquiry
          </button>
          <NuxtLink to="/quote" class="flex items-center gap-2 font-medium transition hover:text-white">
            <DynamicIcon name="FileText" :size="16" /> Request a bulk quote
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>
