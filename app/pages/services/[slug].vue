<script setup lang="ts">
import type { Service } from '~~/shared/types'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const { site } = useSite()
const ui = useUi()

const { data, error } = await useFetch<{ service: Service; others: Service[] }>(() => `/api/services/${slug.value}`, {
  watch: [slug]
})

if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Service not found', fatal: true })
}

const service = computed(() => data.value?.service ?? null)
const others = computed(() => data.value?.others ?? [])

const waHref = computed(() =>
  site.value.whatsapp && service.value
    ? whatsappLink(site.value.whatsapp, `Hello, I need help with: ${service.value.name}. Please advise on availability and pricing.`)
    : ''
)

const seoDescription = computed(
  () => service.value?.summary || service.value?.description || 'Professional computer repair and technical services from Yomlinks.'
)
const crumbs = computed(() => [
  { name: 'Home', url: '/' },
  { name: 'Services', url: '/services' },
  { name: service.value?.name || 'Service', url: `/services/${slug.value}` }
])

const baseUrl = siteBaseUrl()

usePageSeo({
  title: () => service.value?.name || 'Service',
  description: seoDescription,
  path: () => `/services/${slug.value}`,
  image: () => service.value?.image_url || '',
  pageType: 'WebPage',
  breadcrumbs: crumbs,
  mainEntity: () => {
    const s = service.value
    if (!s) return null
    return { '@id': `${baseUrl}/services/${s.slug}#service` }
  },
  schema: () => {
    const s = service.value
    if (!s) return null
    return {
      '@type': 'Service',
      '@id': `${baseUrl}/services/${s.slug}#service`,
      name: s.name,
      serviceType: s.name,
      description: s.description || s.summary,
      url: `${baseUrl}/services/${s.slug}`,
      image: s.image_url ? absoluteSiteUrl(s.image_url, baseUrl) : undefined,
      provider: { '@id': `${baseUrl}/#organization` },
      areaServed: [
        { '@type': 'City', name: 'Lagos' },
        { '@type': 'Country', name: 'Nigeria' }
      ],
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceUrl: `${baseUrl}/repairs?service=${encodeURIComponent(s.name)}`,
        servicePhone: site.value.phone || undefined
      }
    }
  }
})
</script>

<template>
  <div v-if="service">
    <PageHero
      eyebrow="Technical service"
      :title="service.name"
      :description="service.summary"
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Services', to: '/services' }, { label: service.name }]"
    >
      <div class="flex flex-wrap gap-2.5">
        <NuxtLink :to="`/repairs?service=${encodeURIComponent(service.name)}`" class="btn btn-primary">
          <DynamicIcon name="Wrench" :size="16" /> Request this service
        </NuxtLink>
        <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-outline-light">
          <DynamicIcon name="MessageCircle" :size="16" /> Ask on WhatsApp
        </a>
      </div>
    </PageHero>

    <section class="container-x py-12 lg:py-16">
      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div class="space-y-8">
          <div v-if="service.image_url" class="overflow-hidden rounded-3xl border border-line bg-surface">
            <img :src="service.image_url" :alt="service.name" class="h-64 w-full object-cover sm:h-80" />
          </div>

          <div>
            <h2 class="text-2xl font-semibold text-ink">Service overview</h2>
            <p class="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-slate-600">{{ service.description }}</p>
          </div>

          <div v-if="service.problems?.length" class="card p-6 sm:p-7">
            <div class="flex items-center gap-3">
              <span class="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600"><DynamicIcon name="AlertTriangle" :size="19" /></span>
              <div>
                <h2 class="text-lg font-semibold text-ink">Common problems addressed</h2>
                <p class="text-xs text-muted">Symptoms our technicians diagnose and resolve regularly.</p>
              </div>
            </div>
            <ul class="mt-5 grid gap-3 sm:grid-cols-2">
              <li v-for="item in service.problems" :key="item" class="flex items-start gap-2.5 rounded-xl bg-surface p-3 text-sm text-slate-700">
                <DynamicIcon name="CheckCircle2" :size="16" class="mt-0.5 text-brand" />
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>

          <div v-if="service.benefits?.length" class="card p-6 sm:p-7">
            <div class="flex items-center gap-3">
              <span class="grid h-10 w-10 place-items-center rounded-xl bg-green-50 text-green-600"><DynamicIcon name="ShieldCheck" :size="19" /></span>
              <div>
                <h2 class="text-lg font-semibold text-ink">Why choose Yomlinks for this service</h2>
                <p class="text-xs text-muted">Practical care that protects your device and data.</p>
              </div>
            </div>
            <ul class="mt-5 space-y-2.5">
              <li v-for="b in service.benefits" :key="b" class="flex items-start gap-2.5 text-sm text-slate-700">
                <DynamicIcon name="Sparkles" :size="15" class="mt-0.5 text-green-600" />
                <span>{{ b }}</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Sidebar -->
        <aside class="space-y-5">
          <div class="card sticky top-24 p-6">
            <span class="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
              <DynamicIcon :name="service.icon || 'Wrench'" :size="22" />
            </span>
            <h3 class="mt-4 text-lg font-semibold text-ink">Book {{ service.name }}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-muted">
              Submit your device details online to receive a repair reference number and track updates live.
            </p>

            <dl class="mt-5 space-y-3 border-y border-line py-4 text-sm">
              <div class="flex items-center justify-between gap-2">
                <dt class="text-muted">Estimated turnaround</dt>
                <dd class="text-right font-semibold text-ink">{{ service.turnaround || 'Confirmed on inspection' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-2">
                <dt class="text-muted">Approval</dt>
                <dd class="font-semibold text-ink">Quote before repair</dd>
              </div>
            </dl>

            <div class="mt-5 space-y-2.5">
              <NuxtLink :to="`/repairs?service=${encodeURIComponent(service.name)}`" class="btn btn-primary w-full">
                <DynamicIcon name="Wrench" :size="16" /> Book this service
              </NuxtLink>
              <button
                type="button"
                class="btn btn-outline w-full"
                @click="ui.openEnquiry({ type: 'service', service_id: service.id, service_name: service.name, subject: `Enquiry: ${service.name}` })"
              >
                <DynamicIcon name="MessageSquare" :size="16" /> Ask a question
              </button>
              <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-ghost w-full text-green-700 hover:bg-green-50">
                <DynamicIcon name="MessageCircle" :size="16" /> Chat on WhatsApp
              </a>
            </div>
          </div>
        </aside>
      </div>

      <!-- Other services -->
      <div v-if="others.length" class="mt-16 border-t border-line pt-12">
        <div class="flex items-end justify-between gap-4">
          <h2 class="text-2xl font-semibold text-ink">Other services</h2>
          <NuxtLink to="/services" class="text-sm font-semibold text-brand hover:underline">View all</NuxtLink>
        </div>
        <div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <NuxtLink
            v-for="o in others"
            :key="o.id"
            :to="`/services/${o.slug}`"
            class="group card p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
              <DynamicIcon :name="o.icon || 'Wrench'" :size="18" />
            </span>
            <h3 class="mt-4 text-sm font-semibold text-ink group-hover:text-brand">{{ o.name }}</h3>
            <p class="mt-1.5 line-clamp-2-fix text-xs leading-relaxed text-muted">{{ o.summary }}</p>
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
