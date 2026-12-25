<script setup lang="ts">
import type { ContentSettings } from '~~/shared/types'

defineProps<{ why: ContentSettings['why'] }>()

const { site } = useSite()
const ui = useUi()
</script>

<template>
  <section class="section relative overflow-hidden bg-surface">
    <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-line to-transparent" aria-hidden="true" />
    <div class="container-x">
      <div class="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-14">
        <div v-reveal>
          <p class="eyebrow"><span class="inline-block h-1.5 w-1.5 rounded-full bg-current" /> The Yomlinks difference</p>
          <h2 class="h-section mt-3">{{ why.title }}</h2>
          <p class="lead mt-4">{{ why.description }}</p>

          <div class="mt-8 rounded-2xl border border-line bg-white p-5 shadow-card">
            <div class="flex items-start gap-4">
              <span class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-cyan-300">
                <DynamicIcon name="MessagesSquare" :size="22" />
              </span>
              <div class="min-w-0">
                <h3 class="text-base font-semibold">Not sure which option fits your needs?</h3>
                <p class="mt-1 text-sm leading-relaxed text-muted">
                  Tell us what you do and your budget — we will recommend the right device or repair, even if it is the cheaper one.
                </p>
                <div class="mt-4 flex flex-wrap gap-2.5">
                  <button type="button" class="btn btn-primary btn-sm" @click="ui.openEnquiry({ type: 'general', subject: 'Advice on choosing a product' })">
                    <DynamicIcon name="Send" :size="15" /> Ask an expert
                  </button>
                  <a
                    v-if="site.whatsapp"
                    :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I'd like advice on choosing the right product.`)"
                    target="_blank"
                    rel="noopener"
                    class="btn btn-outline btn-sm"
                  >
                    <DynamicIcon name="MessageCircle" :size="15" /> WhatsApp us
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div
            v-for="(item, i) in why.items"
            :key="item.title"
            v-reveal="{ delay: i * 70 }"
            class="group relative overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-slate-200 hover:shadow-lift sm:p-6"
          >
            <span class="absolute -top-6 -right-4 text-[88px] leading-none font-bold tracking-tighter text-slate-100 transition-colors group-hover:text-blue-50" aria-hidden="true">
              {{ String(i + 1).padStart(2, '0') }}
            </span>
            <span class="relative grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-white shadow-[0_10px_20px_-10px_rgb(37_99_235/0.8)]">
              <DynamicIcon :name="item.icon || 'Sparkles'" :size="22" />
            </span>
            <h3 class="relative mt-4 text-[17px] font-semibold tracking-[-0.015em]">{{ item.title }}</h3>
            <p class="relative mt-2 text-sm leading-relaxed text-muted">{{ item.text }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
