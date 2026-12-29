<script setup lang="ts">
import type { ContentPage } from '~~/shared/types'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const { site } = useSite()

const { data, error } = await useFetch<{ page: ContentPage }>(() => `/api/pages/${encodeURIComponent(slug.value)}`, {
  watch: [slug]
})

if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const page = computed(() => data.value?.page ?? null)
const html = computed(() => renderBasicMarkdown(page.value?.body || ''))

const waHref = computed(() =>
  site.value.whatsapp ? whatsappLink(site.value.whatsapp, `Hello, I have a question about: ${page.value?.title || 'your policies'}.`) : ''
)

const seoDescription = computed(
  () =>
    page.value?.meta_description ||
    page.value?.body?.replace(/[#*\[\]()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) ||
    ''
)
const isFaqs = computed(() => slug.value === 'faqs')
const faqEntity = computed(() => (isFaqs.value ? buildFaqMainEntity(page.value?.body || '') : null))

usePageSeo({
  title: () => page.value?.title || 'Information',
  description: seoDescription,
  path: () => `/pages/${slug.value}`,
  type: 'article',
  pageType: () => (isFaqs.value ? 'FAQPage' : 'WebPage'),
  dateModified: () => page.value?.updated_at,
  breadcrumbs: () => [
    { name: 'Home', url: '/' },
    { name: page.value?.title || 'Information', url: `/pages/${slug.value}` }
  ],
  mainEntity: () => (faqEntity.value && faqEntity.value.length ? faqEntity.value : null)
})
</script>

<template>
  <div v-if="page">
    <PageHero
      eyebrow="Help & policies"
      :title="page.title"
      :description="page.meta_description || undefined"
      :crumbs="[{ label: 'Home', to: '/' }, { label: page.title }]"
      size="sm"
    />

    <section class="container-x py-12 lg:py-16">
      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <article class="card p-6 sm:p-9">
          <div class="prose-basic max-w-none text-[15px] [&_p]:text-[15px] [&_li]:text-[15px]" v-html="html" />
          <p v-if="page.updated_at" class="mt-8 border-t border-line pt-5 text-xs text-muted">
            Last updated: {{ formatDate(page.updated_at) }}
          </p>
        </article>

        <aside class="space-y-5 lg:sticky lg:top-24">
          <div class="card p-5">
            <h2 class="text-sm font-semibold text-ink">More information</h2>
            <ul class="mt-3 space-y-1 text-sm">
              <li><NuxtLink to="/pages/faqs" class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-slate-600 transition hover:bg-surface hover:text-brand" :class="slug === 'faqs' ? 'bg-brand-soft font-semibold text-brand' : ''">FAQs <DynamicIcon name="ChevronRight" :size="14" /></NuxtLink></li>
              <li><NuxtLink to="/pages/warranty-information" class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-slate-600 transition hover:bg-surface hover:text-brand" :class="slug === 'warranty-information' ? 'bg-brand-soft font-semibold text-brand' : ''">Warranty policy <DynamicIcon name="ChevronRight" :size="14" /></NuxtLink></li>
              <li><NuxtLink to="/pages/shipping-information" class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-slate-600 transition hover:bg-surface hover:text-brand" :class="slug === 'shipping-information' ? 'bg-brand-soft font-semibold text-brand' : ''">Shipping &amp; delivery <DynamicIcon name="ChevronRight" :size="14" /></NuxtLink></li>
              <li><NuxtLink to="/pages/privacy-policy" class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-slate-600 transition hover:bg-surface hover:text-brand" :class="slug === 'privacy-policy' ? 'bg-brand-soft font-semibold text-brand' : ''">Privacy policy <DynamicIcon name="ChevronRight" :size="14" /></NuxtLink></li>
            </ul>
          </div>

          <div class="rounded-2xl bg-ink p-6 text-white">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="CircleHelp" :size="19" /></span>
            <h2 class="mt-4 text-base font-semibold text-white">Still have a question?</h2>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-300">Our team is happy to clarify anything about products, warranties or repairs.</p>
            <div class="mt-4 space-y-2">
              <NuxtLink to="/contact" class="btn btn-white btn-sm w-full">
                <DynamicIcon name="MessageSquare" :size="15" /> Contact us
              </NuxtLink>
              <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-outline-light btn-sm w-full">
                <DynamicIcon name="MessageCircle" :size="15" /> WhatsApp
              </a>
            </div>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>
