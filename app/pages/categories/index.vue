<script setup lang="ts">
const { categories } = useSite()

const totalCategories = computed(() => {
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

const baseUrl = siteBaseUrl()

usePageSeo({
  title: 'Shop by category',
  description: 'Explore laptops, desktops, accessories, printers, scanners, components, networking and office equipment at Yomlinks.',
  path: '/categories',
  pageType: 'CollectionPage',
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Categories', url: '/categories' }
  ],
  mainEntity: () => ({
    '@type': 'ItemList',
    name: 'Product categories',
    numberOfItems: totalCategories.value,
    itemListElement: categories.value.map((cat, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: cat.name,
      url: `${baseUrl}/categories/${cat.slug}`
    }))
  })
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Catalogue"
      title="Browse by category"
      description="Find the right hardware faster — explore every department and subcategory across our catalogue."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Categories' }]"
      size="sm"
    >
      <div class="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-slate-200 backdrop-blur">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="Layers" :size="18" /></span>
        <div>
          <p class="text-lg leading-none font-semibold text-white">{{ totalCategories }}</p>
          <p class="mt-1 text-xs text-slate-400">departments &amp; groups</p>
        </div>
      </div>
    </PageHero>

    <section class="container-x py-12 lg:py-16">
      <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="(cat, i) in categories"
          :key="cat.id"
          v-reveal="i * 50"
          class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
        >
          <NuxtLink :to="`/categories/${cat.slug}`" class="relative block aspect-[16/10] overflow-hidden bg-surface">
            <img
              :src="resolveImage(cat.image_url)"
              :alt="cat.name"
              loading="lazy"
              class="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/15 to-transparent" aria-hidden="true" />
            <div class="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-white">
              <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <DynamicIcon :name="categoryIcon(cat.slug)" :size="19" />
              </span>
              <span v-if="cat.product_count !== undefined" class="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium backdrop-blur">
                {{ cat.product_count }} product{{ cat.product_count === 1 ? '' : 's' }}
              </span>
            </div>
          </NuxtLink>

          <div class="flex flex-1 flex-col p-5">
            <NuxtLink :to="`/categories/${cat.slug}`" class="text-lg font-semibold text-ink transition-colors group-hover:text-brand">
              {{ cat.name }}
            </NuxtLink>
            <p v-if="cat.description" class="mt-1.5 text-sm leading-relaxed text-muted">
              {{ cat.description }}
            </p>

            <div v-if="cat.children?.length" class="mt-4 flex flex-wrap gap-1.5">
              <NuxtLink
                v-for="sub in cat.children.slice(0, 6)"
                :key="sub.id"
                :to="`/categories/${sub.slug}`"
                class="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
              >
                {{ sub.name }}
              </NuxtLink>
              <NuxtLink
                v-if="cat.children.length > 6"
                :to="`/categories/${cat.slug}`"
                class="rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:underline"
              >
                +{{ cat.children.length - 6 }} more
              </NuxtLink>
            </div>

            <div class="mt-auto pt-5">
              <NuxtLink :to="`/categories/${cat.slug}`" class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                Explore {{ cat.name }}
                <DynamicIcon name="ArrowRight" :size="15" class="transition-transform group-hover:translate-x-1" />
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <EmptyState
        v-if="!categories.length"
        icon="Layers"
        title="No categories available yet"
        text="Categories will appear here once they are published in the admin dashboard."
      >
        <NuxtLink to="/shop" class="btn btn-primary">Browse all products</NuxtLink>
      </EmptyState>
    </section>
  </div>
</template>
