<script setup lang="ts">
import type { HomeData } from '~~/shared/types'

const { data } = await useFetch<HomeData>('/api/home', { key: 'home' })
const { categories } = useSite()

const d = computed(() => data.value)
const content = computed(() => d.value?.content)
const site = computed(() => d.value?.site)

const seoTitle = computed(() => `${site.value?.businessName || 'Yomlinks'} — Computers, Accessories, Printers & Repairs`)
const seoDescription = computed(
  () =>
    content.value?.hero.description ||
    'Quality laptops, desktops, accessories, printers and expert computer repairs from Yomlinks.'
)

// Keep the brand name in the homepage <title> without appending it twice.
useHead({ titleTemplate: '%s' })

usePageSeo({
  title: seoTitle,
  description: seoDescription,
  path: '/',
  image: '/images/og-cover.png',
  pageType: 'WebPage',
  includeStore: true,
  breadcrumbs: [{ name: 'Home', url: '/' }]
})
</script>

<template>
  <div v-if="d && content">
    <HomeHero
      :hero="content.hero"
      :stats="d.stats"
      :spotlight="d.featured[0] || d.newArrivals[0] || null"
      :categories="categories"
    />
    <HomeTrust :items="content.trust" />
    <HomeCategories :categories="categories" :intro="content.categories_intro" />
    <HomeFeatured :products="d.featured" :new-arrivals="d.newArrivals" :intro="content.featured_intro" />
    <HomePromotions :promotions="d.promotions" />
    <HomeWhy :why="content.why" />
    <HomeRepairs :services="d.services" :repairs="content.repairs" />
    <HomeBrands :brands="d.brands" :intro="content.brands" />
    <HomeTestimonials :items="d.testimonials" :intro="content.testimonials" />
    <HomeFinalCta :cta="content.final_cta" />
  </div>
  <div v-else class="container-x py-24">
    <EmptyState icon="AlertTriangle" title="We couldn't load the storefront" text="Please refresh the page or try again shortly.">
      <NuxtLink to="/" class="btn btn-primary">Reload</NuxtLink>
    </EmptyState>
  </div>
</template>
