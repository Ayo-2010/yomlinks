<script setup lang="ts">
const { site, content } = useSite()
const info = computed(() => content.value.contact)

const socialLinks = computed(() => {
  const s = site.value.socials || { facebook: '', instagram: '', x: '', linkedin: '' }
  return [
    { label: 'Facebook', url: s.facebook },
    { label: 'Instagram', url: s.instagram },
    { label: 'X (Twitter)', url: s.x },
    { label: 'LinkedIn', url: s.linkedin }
  ].filter((x) => !!x.url)
})

const whatsappHref = computed(() =>
  site.value.whatsapp ? whatsappLink(site.value.whatsapp, `Hello ${site.value.businessName}, I have an enquiry.`) : ''
)

const mapSrc = computed(() => mapEmbedUrl(site.value.mapQuery || site.value.address || 'Lagos, Nigeria'))

usePageSeo({
  title: () => info.value.title || 'Contact us',
  description: () =>
    info.value.description || 'Get in touch with our team by phone, WhatsApp, email or visit our store.',
  path: '/contact',
  pageType: 'ContactPage',
  includeStore: true,
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Contact', url: '/contact' }
  ]
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Contact"
      :title="info.title || 'Talk to our team'"
      :description="info.description"
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Contact' }]"
      size="sm"
    >
      <div class="flex flex-wrap gap-2.5">
        <a v-if="site.phone" :href="telLink(site.phone)" class="btn btn-primary">
          <DynamicIcon name="Phone" :size="16" /> Call us
        </a>
        <a v-if="whatsappHref" :href="whatsappHref" target="_blank" rel="noopener" class="btn btn-outline-light">
          <DynamicIcon name="MessageCircle" :size="16" /> WhatsApp
        </a>
      </div>
    </PageHero>

    <section class="container-x py-12 lg:py-16">
      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <!-- Form -->
        <div>
          <div class="mb-6">
            <p class="eyebrow">Send a message</p>
            <h2 class="mt-2 text-2xl font-semibold text-ink sm:text-3xl">How can we help?</h2>
            <p class="mt-2 text-sm leading-relaxed text-muted">
              Fill in the form and our team will get back to you. For product-specific questions, you can also use the “Ask a question” button on any product page.
            </p>
          </div>
          <ContactForm />
        </div>

        <!-- Info sidebar -->
        <aside class="space-y-5">
          <div class="card p-6">
            <h3 class="text-base font-semibold text-ink">Contact details</h3>
            <ul class="mt-4 space-y-4 text-sm">
              <li v-if="site.phone" class="flex items-start gap-3">
                <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Phone" :size="18" /></span>
                <div class="min-w-0">
                  <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Call us</p>
                  <a :href="telLink(site.phone)" class="mt-0.5 block font-semibold text-ink hover:text-brand">{{ site.phone }}</a>
                </div>
              </li>
              <li v-if="whatsappHref" class="flex items-start gap-3">
                <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-600"><DynamicIcon name="MessageCircle" :size="18" /></span>
                <div class="min-w-0">
                  <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">WhatsApp</p>
                  <a :href="whatsappHref" target="_blank" rel="noopener" class="mt-0.5 block font-semibold text-ink hover:text-brand">{{ site.phone || 'Chat with us' }}</a>
                </div>
              </li>
              <li v-if="site.email" class="flex items-start gap-3">
                <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-600"><DynamicIcon name="Mail" :size="18" /></span>
                <div class="min-w-0">
                  <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Email</p>
                  <a :href="`mailto:${site.email}`" class="mt-0.5 block font-semibold break-all text-ink hover:text-brand">{{ site.email }}</a>
                </div>
              </li>
              <li v-if="site.address" class="flex items-start gap-3">
                <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><DynamicIcon name="MapPin" :size="18" /></span>
                <div class="min-w-0">
                  <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Visit our store</p>
                  <p class="mt-0.5 font-semibold text-ink">{{ site.address }}</p>
                </div>
              </li>
            </ul>
          </div>

          <div v-if="site.hours?.length" class="card p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600"><DynamicIcon name="Clock" :size="17" /></span>
              <h3 class="text-base font-semibold text-ink">Opening hours</h3>
            </div>
            <dl class="mt-4 space-y-2.5 text-sm">
              <div v-for="h in site.hours" :key="h.days" class="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0">
                <dt class="text-slate-600">{{ h.days }}</dt>
                <dd class="text-right font-semibold text-ink">{{ h.time }}</dd>
              </div>
            </dl>
          </div>

          <div v-if="socialLinks.length" class="card p-6">
            <h3 class="text-base font-semibold text-ink">Follow us</h3>
            <div class="mt-3 flex flex-wrap gap-2">
              <a
                v-for="s in socialLinks"
                :key="s.label"
                :href="s.url"
                target="_blank"
                rel="noopener"
                class="chip hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
              >
                {{ s.label }}
                <DynamicIcon name="ArrowUpRight" :size="14" />
              </a>
            </div>
          </div>

          <div class="rounded-2xl bg-ink p-6 text-white">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="Wrench" :size="19" /></span>
            <h3 class="mt-4 text-base font-semibold text-white">Need a repair instead?</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-300">
              Book your device in online, get a reference number instantly and track progress from diagnosis to collection.
            </p>
            <NuxtLink to="/repairs" class="btn btn-white btn-sm mt-4">Book a repair <DynamicIcon name="ArrowRight" :size="15" /></NuxtLink>
          </div>
        </aside>
      </div>
    </section>

    <!-- Map -->
    <section class="border-t border-line bg-surface py-12 lg:py-16">
      <div class="container-x">
        <SectionHeading
          eyebrow="Find us"
          title="Come by the store"
          :description="site.address || 'Visit us during business hours for product demos, pickups and repair drop-offs.'"
        />
        <div class="mt-8 overflow-hidden rounded-3xl border border-line bg-white shadow-card">
          <iframe
            :src="mapSrc"
            :title="`Map showing ${site.businessName} location`"
            width="100%"
            height="440"
            style="border: 0"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
            class="block h-[360px] w-full sm:h-[440px]"
          />
        </div>
        <div class="mt-5 flex flex-wrap gap-2.5">
          <a
            v-if="site.mapQuery || site.address"
            :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery || site.address)}`"
            target="_blank"
            rel="noopener"
            class="btn btn-outline"
          >
            <DynamicIcon name="MapPin" :size="16" /> Get directions
          </a>
          <NuxtLink to="/pages/faqs" class="btn btn-ghost">
            <DynamicIcon name="CircleHelp" :size="16" /> Read FAQs
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
