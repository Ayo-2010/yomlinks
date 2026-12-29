<script setup lang="ts">
const { site, content, categories, brands } = useSite()
const about = computed(() => content.value.about)

const productCount = computed(() => categories.value.reduce((sum, c) => sum + (c.product_count ?? 0), 0))
const categoryCount = computed(() => {
  let count = 0
  const walk = (list: typeof categories.value) => {
    for (const c of list) {
      count++
      if (c.children?.length) walk(c.children)
    }
  }
  walk(categories.value)
  return count
})

const glance = computed(() => [
  { icon: 'Layers', value: `${categoryCount.value}`, label: 'Product categories & groups' },
  { icon: 'Package', value: `${productCount.value}+`, label: 'Products in our catalogue' },
  { icon: 'Award', value: `${brands.value.length}`, label: 'Brands we supply & service' },
  { icon: 'Wrench', value: 'In-house', label: 'Repair workshop & technical support' }
])

const trustPoints = [
  { icon: 'ShieldCheck', title: 'Honest condition & warranty', text: 'Every product listing states the condition and warranty clearly, so you know exactly what you are buying.' },
  { icon: 'Wrench', title: 'Repairs under the same roof', text: 'Our technicians handle hardware and software faults, upgrades and maintenance for the devices we sell.' },
  { icon: 'MessagesSquare', title: 'Advice before the sale', text: 'We help you match the device to your work, study, gaming or business needs — not just to a price tag.' }
]

usePageSeo({
  title: 'About us',
  description: () =>
    about.value.hero_text ||
    'Learn about Yomlinks — a computer retail and technology services business helping individuals, students and organisations choose, buy and maintain the right technology.',
  path: '/about',
  pageType: 'AboutPage',
  includeStore: true,
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'About', url: '/about' }
  ]
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="About Yomlinks"
      :title="about.hero_title || 'Technology you can rely on.'"
      :description="about.hero_text"
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'About' }]"
    >
      <div class="flex flex-wrap gap-2.5">
        <NuxtLink to="/shop" class="btn btn-primary">
          <DynamicIcon name="ShoppingBag" :size="16" /> Browse products
        </NuxtLink>
        <NuxtLink to="/contact" class="btn btn-outline-light">
          <DynamicIcon name="MessageSquare" :size="16" /> Talk to us
        </NuxtLink>
      </div>
    </PageHero>

    <!-- At a glance -->
    <section class="border-b border-line bg-surface">
      <div class="container-x grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
        <div v-for="item in glance" :key="item.label" class="flex items-center gap-3.5">
          <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-brand shadow-card">
            <DynamicIcon :name="item.icon" :size="20" />
          </span>
          <div>
            <p class="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{{ item.value }}</p>
            <p class="text-xs leading-snug text-muted">{{ item.label }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Story -->
    <section class="container-x py-14 lg:py-20">
      <div class="grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div>
          <p class="eyebrow">Who we are</p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.25rem]">{{ about.story_title || 'Our story' }}</h2>
          <div class="mt-6 space-y-5">
            <p v-for="(para, i) in about.story" :key="i" class="text-[15px] leading-[1.8] text-slate-600 sm:text-base">
              {{ para }}
            </p>
          </div>
        </div>

        <aside class="space-y-5 lg:sticky lg:top-24">
          <div class="relative isolate overflow-hidden rounded-3xl bg-night p-7 text-white">
            <div class="absolute inset-0 -z-10 bg-[radial-gradient(80%_90%_at_100%_0%,rgb(37_99_235/0.5),transparent_60%),radial-gradient(60%_70%_at_0%_100%,rgb(6_182_212/0.25),transparent_60%)]" aria-hidden="true" />
            <div class="bg-grid-dark absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
            <span class="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-cyan-300"><DynamicIcon name="Store" :size="21" /></span>
            <h3 class="mt-5 text-xl font-semibold text-white">What we stand for</h3>
            <ul class="mt-5 space-y-4">
              <li v-for="pt in trustPoints" :key="pt.title" class="flex items-start gap-3">
                <DynamicIcon :name="pt.icon" :size="18" class="mt-0.5 shrink-0 text-cyan-300" />
                <div>
                  <p class="text-sm font-semibold text-white">{{ pt.title }}</p>
                  <p class="mt-0.5 text-[13px] leading-relaxed text-slate-300">{{ pt.text }}</p>
                </div>
              </li>
            </ul>
          </div>

          <div v-if="site.address" class="card flex items-start gap-3.5 p-5">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="MapPin" :size="18" /></span>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-ink">Visit our store</p>
              <p class="mt-0.5 text-[13px] leading-relaxed text-muted">{{ site.address }}</p>
              <NuxtLink to="/contact" class="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
                Get directions <DynamicIcon name="ArrowRight" :size="14" />
              </NuxtLink>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- Mission / Vision -->
    <section class="border-y border-line bg-surface py-14 lg:py-20">
      <div class="container-x">
        <SectionHeading eyebrow="Purpose" title="Why we do what we do" align="center" />
        <div class="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
          <article v-reveal class="card relative overflow-hidden p-7 sm:p-8">
            <span class="absolute -top-8 -right-4 text-[7rem] leading-none font-black text-brand-soft select-none" aria-hidden="true">“</span>
            <span class="relative grid h-11 w-11 place-items-center rounded-2xl bg-brand text-white shadow-[0_8px_20px_-8px_rgb(37_99_235/0.65)]">
              <DynamicIcon name="Building2" :size="20" />
            </span>
            <h3 class="relative mt-5 text-xl font-semibold text-ink">Our mission</h3>
            <p class="relative mt-3 text-[15px] leading-relaxed text-slate-600">{{ about.mission }}</p>
          </article>
          <article v-reveal="{ delay: 80 }" class="relative overflow-hidden rounded-2xl bg-ink p-7 text-white shadow-card sm:p-8">
            <div class="absolute inset-0 bg-[radial-gradient(70%_80%_at_100%_0%,rgb(6_182_212/0.25),transparent_60%)]" aria-hidden="true" />
            <span class="relative grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-cyan-300">
              <DynamicIcon name="Eye" :size="20" />
            </span>
            <h3 class="relative mt-5 text-xl font-semibold text-white">Our vision</h3>
            <p class="relative mt-3 text-[15px] leading-relaxed text-slate-300">{{ about.vision }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Values -->
    <section v-if="about.values?.length" class="container-x py-14 lg:py-20">
      <SectionHeading
        eyebrow="Our values"
        title="The principles behind every sale and repair"
        description="These are the standards our team holds itself to every day."
      />
      <div class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="(v, i) in about.values"
          :key="v.title"
          v-reveal="{ delay: (i % 4) * 70 }"
          class="card p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift"
        >
          <span class="text-xs font-bold tracking-widest text-slate-300">0{{ i + 1 }}</span>
          <h3 class="mt-3 text-lg font-semibold text-ink">{{ v.title }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">{{ v.text }}</p>
        </article>
      </div>
    </section>

    <!-- Difference + expertise -->
    <section class="border-t border-line bg-surface py-14 lg:py-20">
      <div class="container-x grid gap-10 lg:grid-cols-2 lg:items-start">
        <div v-if="about.difference?.length">
          <p class="eyebrow">The Yomlinks difference</p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.03em] text-ink">Why customers keep coming back</h2>
          <ul class="mt-7 space-y-5">
            <li v-for="d in about.difference" :key="d.title" class="flex items-start gap-4 rounded-2xl border border-line bg-white p-5 shadow-card">
              <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-600">
                <DynamicIcon name="BadgeCheck" :size="19" />
              </span>
              <div>
                <h3 class="text-base font-semibold text-ink">{{ d.title }}</h3>
                <p class="mt-1 text-sm leading-relaxed text-muted">{{ d.text }}</p>
              </div>
            </li>
          </ul>
        </div>

        <div v-if="about.expertise?.length" class="relative isolate overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-9">
          <div class="absolute inset-0 -z-10 bg-[radial-gradient(70%_70%_at_100%_0%,rgb(37_99_235/0.5),transparent_60%)]" aria-hidden="true" />
          <p class="eyebrow !text-cyan-300">What we do</p>
          <h2 class="mt-3 text-2xl font-semibold text-white sm:text-3xl">Our expertise, at your service</h2>
          <ul class="mt-7 grid gap-3.5">
            <li v-for="item in about.expertise" :key="item" class="flex items-start gap-3 rounded-xl bg-white/[0.06] px-4 py-3 text-sm text-slate-200 ring-1 ring-white/10">
              <DynamicIcon name="CheckCircle2" :size="17" class="mt-0.5 shrink-0 text-cyan-300" />
              <span>{{ item }}</span>
            </li>
          </ul>
          <div class="mt-8 flex flex-wrap gap-3">
            <NuxtLink to="/shop" class="btn btn-white btn-sm sm:btn">Shop products</NuxtLink>
            <NuxtLink to="/repairs" class="btn btn-outline-light btn-sm sm:btn">Book a repair</NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Final CTA -->
    <section class="container-x py-14 lg:py-20">
      <div class="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-blue-700 to-[#0e7490] px-7 py-12 text-center text-white sm:px-12">
        <div class="bg-grid-dark absolute inset-0 -z-10 opacity-50" aria-hidden="true" />
        <h2 class="mx-auto max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">Ready to find your next device or fix the one you have?</h2>
        <p class="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-blue-100">
          Browse our catalogue, request a tailored quote, or book a repair and track it online.
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <NuxtLink to="/shop" class="btn btn-white btn-lg">Explore the shop</NuxtLink>
          <NuxtLink to="/quote" class="btn btn-outline-light btn-lg">Request a quote</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
