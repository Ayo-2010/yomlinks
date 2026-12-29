<script setup lang="ts">
import type { Service } from '~~/shared/types'

const { site } = useSite()
const ui = useUi()

const { data } = await useFetch<{ services: Service[] }>('/api/services', {
  default: () => ({ services: [] })
})

const services = computed(() => data.value?.services ?? [])

const STEPS = [
  { icon: 'ClipboardList', title: 'Book online or walk in', text: 'Tell us about your device and the fault. You receive a unique repair reference instantly.' },
  { icon: 'Search', title: 'Clear diagnostics', text: 'Our technicians inspect the hardware and software, then share the cause and estimate before work begins.' },
  { icon: 'Wrench', title: 'Precision repair', text: 'Quality replacement parts, proper ESD handling and thorough testing after every job.' },
  { icon: 'CheckCircle2', title: 'Collect & track', text: 'Follow live status updates online and collect your device once it passes our final check.' }
]

const baseUrl = siteBaseUrl()

usePageSeo({
  title: 'Repair & Technical Services',
  description: 'Professional laptop, desktop and printer repairs, screen and battery replacements, upgrades, OS installation, virus removal and data recovery.',
  path: '/services',
  pageType: 'CollectionPage',
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Services', url: '/services' }
  ],
  mainEntity: () => ({
    '@type': 'ItemList',
    name: 'Repair & technical services',
    numberOfItems: services.value.length,
    itemListElement: services.value.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: service.name,
      url: `${baseUrl}/services/${service.slug}`
    }))
  })
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Technical services"
      title="Your device deserves expert care."
      description="From hardware replacements and upgrades to software troubleshooting and data recovery, our technicians get you back to work reliably."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Services' }]"
    >
      <div class="flex flex-wrap gap-2.5">
        <NuxtLink to="/repairs" class="btn btn-primary">
          <DynamicIcon name="Wrench" :size="16" /> Book a repair
        </NuxtLink>
        <NuxtLink to="/repairs/track" class="btn btn-outline-light">
          <DynamicIcon name="Radar" :size="16" /> Track repair
        </NuxtLink>
      </div>
    </PageHero>

    <!-- Services grid -->
    <section class="container-x py-14 lg:py-20">
      <SectionHeading
        eyebrow="What we fix & maintain"
        title="Complete computer & office support"
        description="Choose a service below to see common problems we solve, benefits and estimated turnaround."
      />

      <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="(s, i) in services"
          :key="s.id"
          v-reveal="i * 45"
          class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
        >
          <div class="p-6 pb-0">
            <div class="flex items-start justify-between gap-3">
              <span class="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
                <DynamicIcon :name="s.icon || 'Wrench'" :size="22" />
              </span>
              <span v-if="s.turnaround" class="badge badge-slate">
                <DynamicIcon name="Clock" :size="12" /> {{ s.turnaround }}
              </span>
            </div>
            <h3 class="mt-5 text-lg font-semibold text-ink">
              <NuxtLink :to="`/services/${s.slug}`" class="transition-colors hover:text-brand">{{ s.name }}</NuxtLink>
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-muted">{{ s.summary }}</p>

            <ul v-if="s.problems?.length" class="mt-4 space-y-1.5 border-t border-line pt-4">
              <li v-for="prob in s.problems.slice(0, 3)" :key="prob" class="flex items-start gap-2 text-[13px] text-slate-600">
                <DynamicIcon name="Check" :size="14" class="mt-0.5 text-brand" />
                <span>{{ prob }}</span>
              </li>
            </ul>
          </div>

          <div class="mt-auto flex items-center justify-between gap-2 p-6 pt-5">
            <NuxtLink :to="`/services/${s.slug}`" class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
              View details
              <DynamicIcon name="ArrowRight" :size="15" class="transition-transform group-hover:translate-x-1" />
            </NuxtLink>
            <NuxtLink :to="`/repairs?service=${encodeURIComponent(s.name)}`" class="btn btn-outline btn-sm">
              Request
            </NuxtLink>
          </div>
        </article>
      </div>

      <EmptyState v-if="!services.length" icon="Wrench" title="No services published yet" text="Check back shortly or contact our team directly for technical assistance." />
    </section>

    <!-- How it works -->
    <section class="border-y border-line bg-surface py-14 lg:py-20">
      <div class="container-x">
        <SectionHeading
          eyebrow="Our process"
          title="Transparent from drop-off to collection"
          description="No surprise bills or guesswork — you stay informed at every stage."
          center
        />
        <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="(step, i) in STEPS" :key="step.title" v-reveal="i * 70" class="card relative p-6">
            <span class="absolute top-5 right-5 text-xs font-bold tracking-widest text-slate-300">0{{ i + 1 }}</span>
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
              <DynamicIcon :name="step.icon" :size="20" />
            </span>
            <h3 class="mt-4 text-base font-semibold text-ink">{{ step.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-muted">{{ step.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Business IT CTA -->
    <section class="container-x py-14 lg:py-20">
      <div class="relative isolate overflow-hidden rounded-3xl bg-ink p-8 text-white sm:p-12">
        <div class="absolute inset-0 -z-10 bg-[radial-gradient(80%_100%_at_90%_0%,rgb(37_99_235/0.55),transparent_55%),radial-gradient(60%_80%_at_0%_100%,rgb(6_182_212/0.25),transparent_60%)]" aria-hidden="true" />
        <div class="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div class="max-w-2xl">
            <p class="eyebrow !text-cyan-300">Business &amp; office support</p>
            <h2 class="mt-3 text-2xl font-semibold text-white sm:text-3xl">Need ongoing maintenance for multiple computers or printers?</h2>
            <p class="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              We support offices, schools and organisations with bulk upgrades, fleet servicing, printer setup and responsive troubleshooting.
            </p>
          </div>
          <div class="flex flex-wrap gap-3">
            <button type="button" class="btn btn-white" @click="ui.openEnquiry({ type: 'service', subject: 'Business IT & maintenance enquiry' })">
              <DynamicIcon name="MessageSquare" :size="16" /> Ask our team
            </button>
            <a v-if="site.whatsapp" :href="whatsappLink(site.whatsapp, 'Hello, I would like to enquire about business IT and repair services.')" target="_blank" rel="noopener" class="btn btn-outline-light">
              WhatsApp us
            </a>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
