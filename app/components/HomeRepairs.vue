<script setup lang="ts">
import type { Service } from '~~/shared/types'

const props = defineProps<{ services: Service[]; repairs: { title: string; description: string } }>()

const shown = computed(() => props.services.slice(0, 6))

const steps = [
  { icon: 'ClipboardList', title: 'Tell us what is wrong', text: 'Book online in a couple of minutes and describe the problem.' },
  { icon: 'ScanLine', title: 'We diagnose & quote', text: 'Our technicians inspect the device and confirm the cost before any work starts.' },
  { icon: 'Wrench', title: 'We repair & update you', text: 'Follow progress with your reference number from diagnosis to collection.' }
]
</script>

<template>
  <section class="relative isolate overflow-hidden bg-night py-16 text-white sm:py-20 lg:py-24">
    <div class="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_0%_0%,rgb(37_99_235/0.3),transparent_55%),radial-gradient(55%_65%_at_100%_100%,rgb(6_182_212/0.16),transparent_60%)]" aria-hidden="true" />
    <div class="bg-grid-dark absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_95%)]" aria-hidden="true" />

    <div class="container-x">
      <div class="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <!-- Left copy -->
        <div v-reveal>
          <p class="eyebrow !text-cyan-300"><span class="inline-block h-1.5 w-1.5 rounded-full bg-current" /> Repairs &amp; technical services</p>
          <h2 class="h-section mt-3 !text-white">{{ repairs.title || 'Your Device Deserves Expert Care.' }}</h2>
          <p class="lead mt-4 !text-slate-300">{{ repairs.description }}</p>

          <ol class="mt-8 space-y-4">
            <li v-for="(s, i) in steps" :key="s.title" class="flex gap-4">
              <span class="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-cyan-300">
                <DynamicIcon :name="s.icon" :size="20" />
                <span class="absolute -top-1.5 -left-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white">{{ i + 1 }}</span>
              </span>
              <div class="min-w-0">
                <h3 class="text-[15px] font-semibold text-white">{{ s.title }}</h3>
                <p class="mt-0.5 text-sm leading-relaxed text-slate-400">{{ s.text }}</p>
              </div>
            </li>
          </ol>

          <div class="mt-8 flex flex-wrap gap-3">
            <NuxtLink to="/repairs" class="btn btn-primary btn-lg">
              <DynamicIcon name="Wrench" :size="17" /> Book a Repair
            </NuxtLink>
            <NuxtLink to="/repairs/track" class="btn btn-outline-light btn-lg">
              <DynamicIcon name="Radar" :size="17" /> Track a Repair
            </NuxtLink>
          </div>
        </div>

        <!-- Services grid -->
        <div class="grid gap-4 sm:grid-cols-2">
          <NuxtLink
            v-for="(svc, i) in shown"
            :key="svc.id"
            v-reveal="{ delay: (i % 2) * 70 }"
            :to="`/services/${svc.slug}`"
            class="group relative flex flex-col rounded-2xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-white/[0.08]"
          >
            <div class="flex items-center justify-between gap-3">
              <span class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-white shadow-[0_10px_24px_-12px_rgb(59_130_246/0.9)]">
                <DynamicIcon :name="svc.icon || 'Wrench'" :size="21" />
              </span>
              <span v-if="svc.turnaround" class="badge border border-white/10 bg-white/[0.06] text-[11px] text-slate-300">
                <DynamicIcon name="Clock" :size="12" /> {{ svc.turnaround }}
              </span>
            </div>
            <h3 class="mt-4 text-[15px] leading-snug font-semibold text-white transition-colors group-hover:text-cyan-200">{{ svc.name }}</h3>
            <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-400">{{ svc.summary }}</p>
            <span class="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-cyan-300">
              Learn more <DynamicIcon name="ArrowRight" :size="14" class="transition-transform group-hover:translate-x-1" />
            </span>
          </NuxtLink>
        </div>
      </div>

      <div v-if="services.length > 6" class="mt-8 flex justify-center lg:justify-end">
        <NuxtLink to="/services" class="btn btn-outline-light">
          View all {{ services.length }} services <DynamicIcon name="ArrowRight" :size="16" />
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
