<script setup lang="ts">
const { site, bootstrap } = useSite()
const ui = useUi()
const { success, error } = useToast()
const route = useRoute()

const footer = computed(() => bootstrap.value.content.footer)
const year = new Date().getFullYear()

const shopLinks = [
  { label: 'All Products', to: '/shop' },
  { label: 'Categories', to: '/categories' },
  { label: 'Services', to: '/services' },
  { label: 'Book a Repair', to: '/repairs' },
  { label: 'Track a Repair', to: '/repairs/track' },
  { label: 'Request a Quote', to: '/quote' }
]
const companyLinks = [
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'FAQs', to: '/pages/faqs' },
  { label: 'Warranty Policy', to: '/pages/warranty-information' },
  { label: 'Shipping & Delivery', to: '/pages/shipping-information' },
  { label: 'Privacy Policy', to: '/pages/privacy-policy' }
]

const socials = computed(() => {
  const s = site.value?.socials || { facebook: '', instagram: '', x: '', linkedin: '' }
  return [
    { key: 'facebook', href: s.facebook, label: 'Facebook', path: 'M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5H16.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z' },
    { key: 'instagram', href: s.instagram, label: 'Instagram', path: 'M12 7.3A4.7 4.7 0 1 0 16.7 12 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 3-3 3 3 0 0 1-3 3zm5-8.9a1.1 1.1 0 1 0 1.1 1.1A1.1 1.1 0 0 0 17 6.1zM21 8.4a5.9 5.9 0 0 0-.4-2 4.2 4.2 0 0 0-2.4-2.4 5.9 5.9 0 0 0-2-.4C15 3.5 14.4 3.5 12 3.5s-3 0-4.2.1a5.9 5.9 0 0 0-2 .4A4.2 4.2 0 0 0 3.4 6.4a5.9 5.9 0 0 0-.4 2C2.9 9.6 2.9 10.2 2.9 12s0 2.4.1 3.6a5.9 5.9 0 0 0 .4 2 4.2 4.2 0 0 0 2.4 2.4 5.9 5.9 0 0 0 2 .4c1.2.1 1.8.1 4.2.1s3 0 4.2-.1a5.9 5.9 0 0 0 2-.4 4.2 4.2 0 0 0 2.4-2.4 5.9 5.9 0 0 0 .4-2c.1-1.2.1-1.8.1-3.6s0-2.4-.1-3.6zm-1.8 7.1a4 4 0 0 1-.3 1.4 2.6 2.6 0 0 1-1.5 1.5 4 4 0 0 1-1.4.3c-1.1.1-1.7.1-3 .1s-2.3 0-3-.1a4 4 0 0 1-1.4-.3 2.6 2.6 0 0 1-1.5-1.5 4 4 0 0 1-.3-1.4c-.1-1.1-.1-1.7-.1-3.5s0-2.4.1-3.5a4 4 0 0 1 .3-1.4 2.6 2.6 0 0 1 1.5-1.5 4 4 0 0 1 1.4-.3c1.1-.1 1.7-.1 3-.1s2.3 0 3 .1a4 4 0 0 1 1.4.3 2.6 2.6 0 0 1 1.5 1.5 4 4 0 0 1 .3 1.4c.1 1.1.1 1.7.1 3.5s0 2.4-.1 3.5z' },
    { key: 'x', href: s.x, label: 'X (Twitter)', path: 'M17.8 3.5h3l-6.6 7.6 7.8 9.4h-6.1l-4.8-5.8-5.5 5.8H2.6l7.1-8.1L2.2 3.5h6.3l4.3 5.3 5-5.3zm-1 15.3h1.7L7.4 5.2H5.6l11.2 13.6z' },
    { key: 'linkedin', href: s.linkedin, label: 'LinkedIn', path: 'M6.9 8.7H3.6V20h3.3V8.7zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.5c0-3-1.6-4.9-4.1-4.9a3.5 3.5 0 0 0-3.2 1.8V8.7H9.9V20h3.3v-6c0-1.6.6-2.6 2-2.6s1.9 1 1.9 2.6v6h3.3v-6.5z' }
  ].filter((s) => !!s.href)
})

/* ---------- Newsletter ---------- */
const newsletterEmail = ref('')
const newsletterBusy = ref(false)
const newsletterDone = ref(false)

async function subscribeNewsletter() {
  const email = newsletterEmail.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    error('Enter a valid email address', 'Example: name@example.com')
    return
  }
  newsletterBusy.value = true
  try {
    await $fetch('/api/enquiries', {
      method: 'POST',
      body: {
        type: 'general',
        full_name: 'Newsletter subscriber',
        email,
        subject: 'Newsletter subscription',
        message: `Please add ${email} to the ${site.value.businessName || 'Yomlinks'} newsletter list for new arrivals and offers.`
      }
    })
    newsletterDone.value = true
    newsletterEmail.value = ''
    success('You are on the list', 'We will only email you when there is something worth sharing.')
  } catch (err) {
    error('Subscription failed', apiError(err).message)
  } finally {
    newsletterBusy.value = false
  }
}

const showTop = computed(() => route.path !== '/')
function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="relative isolate overflow-hidden bg-night text-slate-300">
    <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-bright/70 to-transparent" aria-hidden="true" />
    <div class="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_10%_0%,rgb(37_99_235/0.18),transparent_60%),radial-gradient(50%_50%_at_100%_100%,rgb(6_182_212/0.1),transparent_60%)]" aria-hidden="true" />

    <div class="container-x pt-14 pb-10 sm:pt-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <!-- Brand -->
        <div class="lg:col-span-4">
          <AppLogo light />
          <p class="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
            {{ footer.about || site.tagline }}
          </p>
          <div v-if="socials.length" class="mt-5 flex items-center gap-2">
            <a
              v-for="s in socials"
              :key="s.key"
              :href="s.href"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="s.label"
              class="grid h-9 w-9 place-items-center rounded-lg bg-white/5 text-slate-300 ring-1 ring-white/10 transition hover:bg-brand hover:text-white hover:ring-brand"
            >
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor" aria-hidden="true"><path :d="s.path" /></svg>
            </a>
          </div>

          <div class="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p class="flex items-center gap-2 text-sm font-semibold text-white">
              <DynamicIcon name="Mail" :size="16" class="text-cyan-300" /> Stay in the loop
            </p>
            <p class="mt-1 text-[13px] leading-relaxed text-slate-400">{{ footer.newsletter_text || 'New arrivals and offers, occasionally.' }}</p>
            <form v-if="!newsletterDone" class="mt-3 flex gap-2" @submit.prevent="subscribeNewsletter">
              <input
                v-model="newsletterEmail"
                type="email"
                required
                class="input h-10 min-w-0 flex-1 border-white/10 bg-white/5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:ring-cyan-400/10"
                placeholder="you@example.com"
                aria-label="Email address for newsletter"
              />
              <button type="submit" class="btn btn-primary h-10 shrink-0 px-3.5" :disabled="newsletterBusy">
                <DynamicIcon v-if="newsletterBusy" name="LoaderCircle" :size="16" class="animate-spin" />
                <DynamicIcon v-else name="Send" :size="16" />
                <span class="sr-only sm:not-sr-only">Join</span>
              </button>
            </form>
            <p v-else class="mt-3 flex items-center gap-2 text-sm font-medium text-emerald-300">
              <DynamicIcon name="CircleCheck" :size="16" /> You are subscribed. Thank you!
            </p>
          </div>
        </div>

        <!-- Link columns -->
        <div class="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-4 lg:pl-4">
          <div>
            <h3 class="text-xs font-semibold tracking-[0.14em] text-white uppercase">Shop &amp; Services</h3>
            <ul class="mt-4 space-y-2.5">
              <li v-for="l in shopLinks" :key="l.to">
                <NuxtLink :to="l.to" class="text-sm text-slate-400 transition-colors hover:text-white">{{ l.label }}</NuxtLink>
              </li>
            </ul>
          </div>
          <div>
            <h3 class="text-xs font-semibold tracking-[0.14em] text-white uppercase">Company &amp; Help</h3>
            <ul class="mt-4 space-y-2.5">
              <li v-for="l in companyLinks" :key="l.to">
                <NuxtLink :to="l.to" class="text-sm text-slate-400 transition-colors hover:text-white">{{ l.label }}</NuxtLink>
              </li>
              <li>
                <button type="button" class="cursor-pointer text-sm text-slate-400 transition-colors hover:text-white" @click="ui.openTestimonial()">
                  Leave a Review
                </button>
              </li>
            </ul>
          </div>
        </div>

        <!-- Contact -->
        <div class="lg:col-span-4">
          <h3 class="text-xs font-semibold tracking-[0.14em] text-white uppercase">Get in touch</h3>
          <ul class="mt-4 space-y-3.5 text-sm">
            <li v-if="site.address" class="flex gap-3">
              <DynamicIcon name="MapPin" :size="17" class="mt-0.5 text-cyan-300" />
              <span class="text-slate-400">{{ site.address }}</span>
            </li>
            <li v-if="site.phone" class="flex gap-3">
              <DynamicIcon name="Phone" :size="17" class="mt-0.5 text-cyan-300" />
              <a :href="telLink(site.phone)" class="text-slate-300 transition-colors hover:text-white">{{ site.phone }}</a>
            </li>
            <li v-if="site.email" class="flex gap-3">
              <DynamicIcon name="Mail" :size="17" class="mt-0.5 text-cyan-300" />
              <a :href="`mailto:${site.email}`" class="break-all text-slate-300 transition-colors hover:text-white">{{ site.email }}</a>
            </li>
            <li v-if="site.hours?.length" class="flex gap-3">
              <DynamicIcon name="Clock" :size="17" class="mt-0.5 text-cyan-300" />
              <div class="space-y-1 text-slate-400">
                <p v-for="h in site.hours" :key="h.days"><span class="text-slate-300">{{ h.days }}:</span> {{ h.time }}</p>
              </div>
            </li>
          </ul>
          <div class="mt-5 flex flex-wrap gap-2">
            <NuxtLink to="/contact" class="btn btn-outline-light btn-sm">
              <DynamicIcon name="Mail" :size="15" /> Contact form
            </NuxtLink>
            <a
              v-if="site.whatsapp"
              :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I have an enquiry.`)"
              target="_blank"
              rel="noopener"
              class="btn btn-white btn-sm"
            >
              <DynamicIcon name="MessageCircle" :size="15" /> WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div class="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>{{ footer.copyright || `© ${year} ${site.businessName || 'Yomlinks'}. All rights reserved.` }}</p>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
          <NuxtLink to="/pages/privacy-policy" class="transition-colors hover:text-slate-300">Privacy</NuxtLink>
          <NuxtLink to="/pages/warranty-information" class="transition-colors hover:text-slate-300">Warranty</NuxtLink>
          <NuxtLink to="/pages/faqs" class="transition-colors hover:text-slate-300">FAQs</NuxtLink>
          <NuxtLink to="/admin" class="transition-colors hover:text-slate-300">Admin</NuxtLink>
        </div>
      </div>
    </div>

    <button
      v-if="showTop"
      type="button"
      class="fixed right-4 bottom-20 z-40 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/15 bg-ink/90 text-white shadow-lift backdrop-blur transition hover:bg-brand sm:right-6 sm:bottom-6"
      aria-label="Back to top"
      @click="scrollTop"
    >
      <DynamicIcon name="ArrowUp" :size="18" />
    </button>
  </footer>
</template>
