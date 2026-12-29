<script setup lang="ts">
const route = useRoute()
const { site, content } = useSite()

const page = computed(() => content.value.repairs_page)
const serviceName = computed(() => (typeof route.query.service === 'string' ? route.query.service.slice(0, 120) : ''))

const waHref = computed(() =>
  site.value.whatsapp
    ? whatsappLink(site.value.whatsapp, 'Hello, I would like to ask about a repair before booking.')
    : ''
)

const HIGHLIGHTS = [
  { icon: 'ClipboardCheck', title: 'Clear estimate first', text: 'We diagnose the fault and confirm pricing with you before any repair work starts.' },
  { icon: 'ShieldCheck', title: 'Careful, accountable work', text: 'Experienced technicians, proper handling and testing after every repair.' },
  { icon: 'Radar', title: 'Track it online', text: 'Use your reference number to see live status updates from drop-off to collection.' }
]

const WHAT_TO_BRING = [
  'The device and its charger or power adapter',
  'Any bags, cases or cables related to the fault',
  'Your reference number if you booked online',
  'A note of passwords or accounts only if needed for testing (never share bank PINs)'
]

const seoDescription = computed(
  () =>
    page.value.description ||
    'Book a laptop, desktop or printer repair online. Get a reference number instantly and track progress from diagnosis to collection.'
)

const baseUrl = siteBaseUrl()

usePageSeo({
  title: () => page.value.title || 'Book a repair',
  description: seoDescription,
  path: '/repairs',
  pageType: 'WebPage',
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Repairs', url: '/repairs' }
  ],
  mainEntity: () => ({ '@id': `${baseUrl}/#repair-service` }),
  schema: () => ({
    '@type': 'Service',
    '@id': `${baseUrl}/#repair-service`,
    name: page.value.title || 'Computer repair & technical services',
    serviceType: 'Computer repair',
    description: seoDescription.value,
    url: `${baseUrl}/repairs`,
    provider: { '@id': `${baseUrl}/#organization` },
    areaServed: [
      { '@type': 'City', name: 'Lagos' },
      { '@type': 'Country', name: 'Nigeria' }
    ],
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: `${baseUrl}/repairs`,
      servicePhone: site.value.phone || undefined
    }
  })
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Repair booking"
      :title="page.title || 'Computer repair & technical services'"
      :description="page.description"
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Repairs', to: '/repairs' }, { label: 'Book a repair' }]"
      size="sm"
    >
      <div class="flex flex-wrap gap-2.5">
        <NuxtLink to="/repairs/track" class="btn btn-outline-light">
          <DynamicIcon name="Radar" :size="16" /> Track an existing repair
        </NuxtLink>
      </div>
    </PageHero>

    <!-- Highlights strip -->
    <section class="border-b border-line bg-surface">
      <div class="container-x grid gap-5 py-6 sm:grid-cols-3">
        <div v-for="h in HIGHLIGHTS" :key="h.title" class="flex items-start gap-3">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand shadow-card">
            <DynamicIcon :name="h.icon" :size="19" />
          </span>
          <div>
            <p class="text-sm font-semibold text-ink">{{ h.title }}</p>
            <p class="mt-0.5 text-[13px] leading-relaxed text-muted">{{ h.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="container-x py-12 lg:py-16">
      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div>
          <div class="mb-6">
            <p class="eyebrow">Book online</p>
            <h2 class="mt-2 text-2xl font-semibold text-ink sm:text-3xl">Tell us about your device</h2>
            <p class="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              It takes about two minutes. Once submitted, you will receive a unique reference number to track your repair and we will contact you to confirm the next steps.
            </p>
            <div v-if="serviceName" class="mt-4 inline-flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft px-3.5 py-2 text-sm text-brand">
              <DynamicIcon name="Wrench" :size="15" />
              <span>Requesting: <strong class="font-semibold">{{ serviceName }}</strong></span>
            </div>
          </div>

          <RepairBookingForm :service="serviceName" />
        </div>

        <!-- Sidebar -->
        <aside class="space-y-5">
          <div class="card p-6">
            <h3 class="text-base font-semibold text-ink">How the process works</h3>
            <ol class="mt-5 space-y-5">
              <li v-for="(step, i) in [
                { title: 'Submit your request', text: 'Share the device details and symptoms. You get a reference number instantly.' },
                { title: 'We confirm & inspect', text: 'We contact you to arrange drop-off, then diagnose the fault.' },
                { title: 'You approve the quote', text: 'No work begins until you are happy with the diagnosis, price and timeline.' },
                { title: 'Repair, test & collect', text: 'We repair, test thoroughly and let you know when it is ready.' }
              ]" :key="step.title" class="relative flex gap-3.5">
                <span class="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand ring-4 ring-white">
                  {{ i + 1 }}
                </span>
                <div class="pb-1">
                  <p class="text-sm font-semibold text-ink">{{ step.title }}</p>
                  <p class="mt-1 text-[13px] leading-relaxed text-muted">{{ step.text }}</p>
                </div>
                <span
                  v-if="i < 3"
                  class="absolute top-8 left-4 h-[calc(100%-1.25rem)] w-px bg-line"
                  aria-hidden="true"
                />
              </li>
            </ol>
          </div>

          <div class="card p-6">
            <h3 class="text-base font-semibold text-ink">What to bring</h3>
            <ul class="mt-4 space-y-2.5">
              <li v-for="item in WHAT_TO_BRING" :key="item" class="flex items-start gap-2 text-[13px] leading-relaxed text-slate-600">
                <DynamicIcon name="Check" :size="15" class="mt-0.5 shrink-0 text-brand" />
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>

          <div class="rounded-2xl bg-ink p-6 text-white">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="LifeBuoy" :size="19" /></span>
            <h3 class="mt-4 text-base font-semibold text-white">Prefer to talk first?</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-300">
              Not sure what the problem is? Describe it to our team on WhatsApp or give us a call — we are happy to advise before you book.
            </p>
            <div class="mt-4 space-y-2">
              <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-white btn-sm w-full">
                <DynamicIcon name="MessageCircle" :size="15" /> Chat on WhatsApp
              </a>
              <a v-if="site.phone" :href="telLink(site.phone)" class="btn btn-outline-light btn-sm w-full">
                <DynamicIcon name="Phone" :size="15" /> {{ site.phone }}
              </a>
              <NuxtLink to="/services" class="btn btn-outline-light btn-sm w-full">
                <DynamicIcon name="Wrench" :size="15" /> Browse repair services
              </NuxtLink>
            </div>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>
