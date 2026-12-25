<script setup lang="ts">
interface SearchResults {
  products: Array<{
    id: string
    name: string
    slug: string
    price: number
    previous_price: number | null
    brand_name: string | null
    primary_image: string
    stock_status: string
  }>
  categories: Array<{ name: string; slug: string }>
}

const { site, categories, money } = useSite()
const cart = useCart()
const wishlist = useWishlist()
const compare = useCompare()
const ui = useUi()
const route = useRoute()

const scrolled = ref(false)
const megaOpen = ref(false)
const activeCatId = ref('')
let megaCloseTimer: ReturnType<typeof setTimeout> | null = null

const topCategories = computed(() => categories.value.filter((c) => c.is_active !== false))
const activeCategory = computed(() => topCategories.value.find((c) => c.id === activeCatId.value) ?? topCategories.value[0] ?? null)

const isShop = computed(() => route.path.startsWith('/shop') || route.path.startsWith('/categories') || route.path.startsWith('/products'))

function openMega() {
  if (megaCloseTimer) clearTimeout(megaCloseTimer)
  megaOpen.value = true
  if (!activeCatId.value && topCategories.value[0]) activeCatId.value = topCategories.value[0]!.id
}
function scheduleCloseMega() {
  if (megaCloseTimer) clearTimeout(megaCloseTimer)
  megaCloseTimer = setTimeout(() => (megaOpen.value = false), 140)
}
function toggleMega() {
  megaOpen.value ? (megaOpen.value = false) : openMega()
}

function onScroll() {
  scrolled.value = window.scrollY > 6
}

/* ---------- Search overlay ---------- */
const searchQuery = ref('')
const searchResults = ref<SearchResults>({ products: [], categories: [] })
const searching = ref(false)
const searchInput = ref<HTMLInputElement | null>(null)
const popularSearches = ['Laptop', 'Printer', 'SSD', 'Monitor', 'Keyboard', 'Headset']
let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0

watch(searchQuery, (q) => {
  if (searchTimer) clearTimeout(searchTimer)
  const term = q.trim()
  if (term.length < 2) {
    searchResults.value = { products: [], categories: [] }
    searching.value = false
    return
  }
  searching.value = true
  searchTimer = setTimeout(async () => {
    const seq = ++searchSeq
    try {
      const res = await $fetch<SearchResults>('/api/search', { query: { q: term } })
      if (seq === searchSeq) searchResults.value = res
    } catch {
      if (seq === searchSeq) searchResults.value = { products: [], categories: [] }
    } finally {
      if (seq === searchSeq) searching.value = false
    }
  }, 220)
})

function closeSearch() {
  ui.searchOpen.value = false
}

async function submitSearch(term?: string) {
  const q = (term ?? searchQuery.value).trim()
  closeSearch()
  await navigateTo({ path: '/shop', query: q ? { q } : {} })
}

watch(
  () => ui.searchOpen.value,
  async (open) => {
    if (!import.meta.client) return
    if (open) {
      document.body.style.overflow = 'hidden'
      await nextTick()
      searchInput.value?.focus()
    } else {
      document.body.style.overflow = ui.mobileMenuOpen.value ? 'hidden' : ''
    }
  }
)

/* ---------- Mobile menu ---------- */
const mobileOpen = computed({
  get: () => ui.mobileMenuOpen.value,
  set: (v: boolean) => (ui.mobileMenuOpen.value = v)
})
const mobileCatOpen = ref<string | null>(null)
const mobileSearch = ref('')

watch(mobileOpen, (open) => {
  if (!import.meta.client) return
  document.body.style.overflow = open || ui.searchOpen.value ? 'hidden' : ''
  if (open) mobileSearch.value = searchQuery.value
})

function submitMobileSearch() {
  const q = mobileSearch.value.trim()
  mobileOpen.value = false
  navigateTo({ path: '/shop', query: q ? { q } : {} })
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (megaOpen.value) megaOpen.value = false
    if (ui.searchOpen.value) closeSearch()
    if (mobileOpen.value) mobileOpen.value = false
  }
}

watch(
  () => route.fullPath,
  () => {
    megaOpen.value = false
    ui.searchOpen.value = false
    ui.mobileMenuOpen.value = false
  }
)

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
  if (import.meta.client) document.body.style.overflow = ''
  if (megaCloseTimer) clearTimeout(megaCloseTimer)
  if (searchTimer) clearTimeout(searchTimer)
})

const mobileLinks = [
  { label: 'Shop All Products', to: '/shop', icon: 'ShoppingBag' },
  { label: 'Services', to: '/services', icon: 'Wrench' },
  { label: 'Book a Repair', to: '/repairs', icon: 'Laptop' },
  { label: 'Track a Repair', to: '/repairs/track', icon: 'Radar' },
  { label: 'Request a Quote', to: '/quote', icon: 'FileText' },
  { label: 'About Us', to: '/about', icon: 'Users' },
  { label: 'Contact', to: '/contact', icon: 'Phone' },
  { label: 'FAQs', to: '/pages/faqs', icon: 'CircleHelp' }
]
</script>

<template>
  <div class="relative z-50">
    <!-- Utility bar -->
    <div class="hidden bg-ink text-white lg:block">
      <div class="container-x flex h-9 items-center justify-between text-xs">
        <p class="flex items-center gap-2 text-slate-300">
          <DynamicIcon name="BadgeCheck" :size="14" class="text-accent" />
          {{ site.tagline || 'Computers, Accessories & Technology Services' }}
        </p>
        <div class="flex items-center gap-5 text-slate-300">
          <a v-if="site.phone" :href="telLink(site.phone)" class="flex items-center gap-1.5 transition-colors hover:text-white">
            <DynamicIcon name="Phone" :size="13" /> {{ site.phone }}
          </a>
          <a v-if="site.email" :href="`mailto:${site.email}`" class="flex items-center gap-1.5 transition-colors hover:text-white">
            <DynamicIcon name="Mail" :size="13" /> {{ site.email }}
          </a>
          <NuxtLink to="/repairs/track" class="flex items-center gap-1.5 font-medium text-white transition-colors hover:text-cyan-300">
            <DynamicIcon name="Radar" :size="13" /> Track a repair
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Main bar -->
    <header
      class="sticky top-0 border-b border-line/80 bg-white/92 backdrop-blur-xl transition-shadow duration-300"
      :class="scrolled ? 'shadow-[0_10px_30px_-20px_rgb(16_24_40/0.45)]' : ''"
    >
      <div class="container-x flex h-16 items-center justify-between gap-3 lg:h-[72px]">
        <AppLogo />

        <!-- Desktop nav -->
        <nav class="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          <div class="relative" @mouseenter="openMega" @mouseleave="scheduleCloseMega">
            <div class="flex items-center">
              <NuxtLink
                to="/shop"
                class="rounded-lg py-2 pr-1.5 pl-3 text-sm font-medium transition-colors"
                :class="isShop ? 'text-brand' : 'text-slate-700 hover:text-ink'"
              >
                Shop
              </NuxtLink>
              <button
                type="button"
                class="grid h-8 w-7 cursor-pointer place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-ink"
                :aria-expanded="megaOpen"
                aria-controls="mega-menu"
                aria-label="Browse categories"
                @click="toggleMega"
              >
                <DynamicIcon name="ChevronDown" :size="15" :class="['transition-transform duration-200', megaOpen ? 'rotate-180' : '']" />
              </button>
            </div>
          </div>
          <NuxtLink
            to="/services"
            class="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            :class="route.path.startsWith('/services') ? 'text-brand' : 'text-slate-700 hover:text-ink'"
          >
            Services
          </NuxtLink>
          <NuxtLink
            to="/repairs"
            class="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            :class="route.path === '/repairs' ? 'text-brand' : 'text-slate-700 hover:text-ink'"
          >
            Repairs
          </NuxtLink>
          <NuxtLink
            to="/about"
            class="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            :class="route.path.startsWith('/about') ? 'text-brand' : 'text-slate-700 hover:text-ink'"
          >
            About
          </NuxtLink>
          <NuxtLink
            to="/contact"
            class="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            :class="route.path.startsWith('/contact') ? 'text-brand' : 'text-slate-700 hover:text-ink'"
          >
            Contact
          </NuxtLink>
        </nav>

        <!-- Actions -->
        <div class="flex items-center gap-0.5 sm:gap-1">
          <button type="button" class="btn-icon" aria-label="Search products" @click="ui.searchOpen.value = true">
            <DynamicIcon name="Search" :size="20" />
          </button>
          <NuxtLink to="/compare" class="btn-icon relative hidden md:inline-flex" aria-label="Compare products">
            <DynamicIcon name="GitCompareArrows" :size="20" />
            <ClientOnly>
              <span
                v-if="compare.count.value > 0"
                class="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white"
              >
                {{ compare.count.value }}
              </span>
            </ClientOnly>
          </NuxtLink>
          <NuxtLink to="/wishlist" class="btn-icon relative" aria-label="Saved items">
            <DynamicIcon name="Heart" :size="20" />
            <ClientOnly>
              <span
                v-if="wishlist.count.value > 0"
                class="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white"
              >
                {{ wishlist.count.value }}
              </span>
            </ClientOnly>
          </NuxtLink>
          <NuxtLink to="/cart" class="btn-icon relative" aria-label="View cart">
            <DynamicIcon name="ShoppingCart" :size="20" />
            <ClientOnly>
              <span
                v-if="cart.count.value > 0"
                class="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white"
              >
                {{ cart.count.value }}
              </span>
            </ClientOnly>
          </NuxtLink>
          <NuxtLink to="/quote" class="btn btn-primary btn-sm ml-2 hidden xl:inline-flex">
            <DynamicIcon name="FileText" :size="15" />
            Get a Quote
          </NuxtLink>
          <button
            type="button"
            class="btn-icon ml-1 lg:hidden"
            aria-label="Open menu"
            :aria-expanded="mobileOpen"
            @click="mobileOpen = true"
          >
            <DynamicIcon name="Menu" :size="22" />
          </button>
        </div>
      </div>

      <!-- Mega menu -->
      <Transition name="drop">
        <div
          v-if="megaOpen"
          id="mega-menu"
          class="absolute inset-x-0 top-full hidden lg:block"
          @mouseenter="openMega"
          @mouseleave="scheduleCloseMega"
        >
          <div class="container-x pt-2">
            <div class="overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
              <div v-if="topCategories.length" class="grid grid-cols-[270px_minmax(0,1fr)_250px]">
                <!-- Category list -->
                <div class="border-r border-line bg-surface/70 p-3">
                  <p class="px-3 pt-2 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">Shop by category</p>
                  <ul class="space-y-0.5">
                    <li v-for="cat in topCategories" :key="cat.id">
                      <NuxtLink
                        :to="`/categories/${cat.slug}`"
                        class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors"
                        :class="
                          activeCategory?.id === cat.id
                            ? 'bg-white text-brand shadow-[0_1px_2px_rgb(16_24_40/0.06)]'
                            : 'text-slate-700 hover:bg-white/70 hover:text-ink'
                        "
                        @mouseenter="activeCatId = cat.id"
                        @focus="activeCatId = cat.id"
                      >
                        <span
                          class="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                          :class="activeCategory?.id === cat.id ? 'bg-brand-soft text-brand' : 'bg-white text-slate-500 ring-1 ring-line'"
                        >
                          <DynamicIcon :name="categoryIcon(cat.slug)" :size="16" />
                        </span>
                        <span class="min-w-0 flex-1 truncate">{{ cat.name }}</span>
                        <span class="text-xs font-medium text-slate-400">{{ cat.product_count ?? 0 }}</span>
                      </NuxtLink>
                    </li>
                  </ul>
                </div>

                <!-- Children -->
                <div v-if="activeCategory" class="p-6">
                  <div class="flex items-start justify-between gap-4">
                    <div>
                      <h3 class="text-lg font-semibold tracking-[-0.02em]">{{ activeCategory.name }}</h3>
                      <p class="mt-1 line-clamp-2 max-w-lg text-[13px] leading-relaxed text-muted">{{ activeCategory.description }}</p>
                    </div>
                  </div>
                  <div v-if="activeCategory.children?.length" class="mt-5 grid grid-cols-2 gap-x-6 gap-y-1 xl:grid-cols-3">
                    <NuxtLink
                      v-for="child in activeCategory.children"
                      :key="child.id"
                      :to="`/categories/${child.slug}`"
                      class="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-600 transition-colors hover:bg-blue-50/70 hover:text-brand"
                    >
                      <span class="truncate">{{ child.name }}</span>
                      <DynamicIcon name="ArrowUpRight" :size="14" class="shrink-0 text-slate-300 transition group-hover:text-brand" />
                    </NuxtLink>
                  </div>
                  <div class="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                    <NuxtLink :to="`/categories/${activeCategory.slug}`" class="btn btn-primary btn-sm">
                      Shop {{ activeCategory.name }}
                      <DynamicIcon name="ArrowRight" :size="15" />
                    </NuxtLink>
                    <NuxtLink to="/shop" class="btn btn-ghost btn-sm">View all products</NuxtLink>
                    <NuxtLink to="/shop?on_sale=1" class="btn btn-ghost btn-sm text-red-600 hover:bg-red-50">Deals &amp; offers</NuxtLink>
                  </div>
                </div>

                <!-- Promo card -->
                <div class="p-4">
                  <div class="relative flex h-full flex-col justify-between overflow-hidden rounded-xl bg-night p-5 text-white">
                    <div class="absolute inset-0 bg-[radial-gradient(120%_100%_at_100%_0%,rgb(37_99_235/0.55),transparent_55%)]" aria-hidden="true" />
                    <div class="bg-grid-dark absolute inset-0 opacity-70" aria-hidden="true" />
                    <div class="relative">
                      <span class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
                        <DynamicIcon name="Sparkles" :size="12" /> Need help choosing?
                      </span>
                      <p class="mt-4 text-lg leading-snug font-semibold tracking-[-0.02em]">
                        Talk to a specialist before you buy.
                      </p>
                      <p class="mt-2 text-[13px] leading-relaxed text-slate-300">
                        Honest advice on the right laptop, printer or upgrade for your budget.
                      </p>
                    </div>
                    <div class="relative mt-5 space-y-2">
                      <a
                        v-if="site.whatsapp"
                        :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I need help choosing a product.`)"
                        target="_blank"
                        rel="noopener"
                        class="btn btn-white btn-sm w-full"
                      >
                        <DynamicIcon name="MessageCircle" :size="15" /> Chat on WhatsApp
                      </a>
                      <NuxtLink to="/quote" class="btn btn-outline-light btn-sm w-full" @click="megaOpen = false">
                        Request a quote
                      </NuxtLink>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="p-6">
                <EmptyState compact icon="Boxes" title="Categories are being updated" text="Browse the full product catalogue instead.">
                  <NuxtLink to="/shop" class="btn btn-primary btn-sm">Shop all products</NuxtLink>
                </EmptyState>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </header>

    <!-- Search overlay -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="ui.searchOpen.value" class="fixed inset-0 z-[85] bg-ink/60 backdrop-blur-sm" aria-hidden="true" @click="closeSearch" />
      </Transition>
      <Transition name="pop">
        <div v-if="ui.searchOpen.value" class="fixed inset-x-0 top-0 z-[86] px-4 pt-4 sm:pt-8" role="dialog" aria-modal="true" aria-label="Search products">
          <div class="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-pop">
            <form class="flex items-center gap-2 border-b border-line px-4 py-3" @submit.prevent="submitSearch()">
              <DynamicIcon name="Search" :size="20" class="text-slate-400" />
              <input
                ref="searchInput"
                v-model="searchQuery"
                type="search"
                class="h-10 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-slate-400"
                placeholder="Search laptops, printers, accessories, SKUs…"
                aria-label="Search products"
                autocomplete="off"
              />
              <button type="button" class="btn-icon h-9 w-9" aria-label="Close search" @click="closeSearch">
                <DynamicIcon name="X" :size="18" />
              </button>
            </form>

            <div class="max-h-[70dvh] overflow-y-auto p-3">
              <template v-if="searchQuery.trim().length < 2">
                <p class="px-2 pt-1 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">Popular searches</p>
                <div class="flex flex-wrap gap-2 px-2 pb-3">
                  <button v-for="term in popularSearches" :key="term" type="button" class="chip hover:border-brand hover:text-brand" @click="searchQuery = term">
                    <DynamicIcon name="Search" :size="13" /> {{ term }}
                  </button>
                </div>
              </template>

              <template v-else>
                <div v-if="searching" class="space-y-2 p-2">
                  <div v-for="i in 3" :key="i" class="flex items-center gap-3">
                    <div class="skeleton h-14 w-14 rounded-xl" />
                    <div class="flex-1 space-y-2">
                      <div class="skeleton h-3.5 w-2/3" />
                      <div class="skeleton h-3 w-1/4" />
                    </div>
                  </div>
                </div>

                <template v-else-if="searchResults.products.length || searchResults.categories.length">
                  <div v-if="searchResults.products.length" class="space-y-0.5">
                    <p class="px-2 pt-1 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">Products</p>
                    <NuxtLink
                      v-for="p in searchResults.products"
                      :key="p.id"
                      :to="`/products/${p.slug}`"
                      class="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-50"
                      @click="closeSearch"
                    >
                      <span class="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 ring-1 ring-line">
                        <img :src="p.primary_image || '/images/categories/computers.svg'" :alt="p.name" class="h-full w-full object-cover" loading="lazy" />
                      </span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate text-sm font-medium text-ink">{{ p.name }}</span>
                        <span class="mt-0.5 flex items-center gap-2 text-xs text-muted">
                          <span v-if="p.brand_name">{{ p.brand_name }}</span>
                          <span v-if="p.stock_status === 'out_of_stock'" class="badge badge-slate">Out of stock</span>
                        </span>
                      </span>
                      <span class="shrink-0 text-sm font-semibold text-ink">{{ money(p.price) }}</span>
                    </NuxtLink>
                  </div>
                  <div v-if="searchResults.categories.length" class="mt-3 border-t border-line px-2 pt-3">
                    <p class="pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">Categories</p>
                    <div class="flex flex-wrap gap-2">
                      <NuxtLink
                        v-for="c in searchResults.categories"
                        :key="c.slug"
                        :to="`/categories/${c.slug}`"
                        class="chip hover:border-brand hover:text-brand"
                        @click="closeSearch"
                      >
                        {{ c.name }}
                      </NuxtLink>
                    </div>
                  </div>
                  <div class="mt-3 border-t border-line px-2 pt-3">
                    <button type="button" class="btn btn-primary btn-sm w-full" @click="submitSearch()">
                      View all results for “{{ searchQuery.trim() }}”
                      <DynamicIcon name="ArrowRight" :size="15" />
                    </button>
                  </div>
                </template>

                <EmptyState
                  v-else
                  compact
                  icon="SearchX"
                  :title="`No matches for “${searchQuery.trim()}”`"
                  text="Try a different keyword, or browse the full catalogue."
                >
                  <button type="button" class="btn btn-outline btn-sm" @click="searchQuery = ''">Clear search</button>
                </EmptyState>
              </template>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Mobile drawer -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="mobileOpen" class="fixed inset-0 z-[80] bg-ink/55 backdrop-blur-[2px] lg:hidden" aria-hidden="true" @click="mobileOpen = false" />
      </Transition>
      <Transition name="slide-right">
        <aside
          v-if="mobileOpen"
          class="fixed inset-y-0 right-0 z-[81] flex w-[90%] max-w-sm flex-col bg-white shadow-pop lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div class="flex h-16 items-center justify-between border-b border-line px-4">
            <AppLogo />
            <button type="button" class="btn-icon" aria-label="Close menu" @click="mobileOpen = false">
              <DynamicIcon name="X" :size="22" />
            </button>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <form class="relative" @submit.prevent="submitMobileSearch">
              <DynamicIcon name="Search" :size="18" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
              <input v-model="mobileSearch" type="search" class="input pl-10" placeholder="Search products…" aria-label="Search products" />
            </form>

            <nav class="mt-5" aria-label="Mobile">
              <ul class="space-y-0.5">
                <li v-for="l in mobileLinks" :key="l.to">
                  <NuxtLink
                    :to="l.to"
                    class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-ink"
                    @click="mobileOpen = false"
                  >
                    <span class="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-500">
                      <DynamicIcon :name="l.icon" :size="16" />
                    </span>
                    {{ l.label }}
                  </NuxtLink>
                </li>
              </ul>
            </nav>

            <div class="mt-5 border-t border-line pt-5">
              <p class="px-1 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">Categories</p>
              <ul class="space-y-1">
                <li v-for="cat in topCategories" :key="cat.id" class="overflow-hidden rounded-xl border border-line">
                  <div class="flex items-center">
                    <NuxtLink
                      :to="`/categories/${cat.slug}`"
                      class="flex flex-1 items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-slate-700"
                      @click="mobileOpen = false"
                    >
                      <DynamicIcon :name="categoryIcon(cat.slug)" :size="16" class="text-brand" />
                      {{ cat.name }}
                    </NuxtLink>
                    <button
                      v-if="cat.children?.length"
                      type="button"
                      class="grid h-10 w-10 shrink-0 cursor-pointer place-items-center text-slate-400"
                      :aria-expanded="mobileCatOpen === cat.id"
                      :aria-label="`Show ${cat.name} subcategories`"
                      @click="mobileCatOpen = mobileCatOpen === cat.id ? null : cat.id"
                    >
                      <DynamicIcon name="ChevronDown" :size="16" :class="['transition-transform', mobileCatOpen === cat.id ? 'rotate-180' : '']" />
                    </button>
                  </div>
                  <ul v-if="mobileCatOpen === cat.id && cat.children?.length" class="border-t border-line bg-surface/60 px-3 py-2">
                    <li v-for="child in cat.children" :key="child.id">
                      <NuxtLink
                        :to="`/categories/${child.slug}`"
                        class="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:text-brand"
                        @click="mobileOpen = false"
                      >
                        {{ child.name }}
                      </NuxtLink>
                    </li>
                  </ul>
                </li>
              </ul>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 border-t border-line bg-surface p-4">
            <a v-if="site.phone" :href="telLink(site.phone)" class="btn btn-outline">
              <DynamicIcon name="Phone" :size="16" /> Call us
            </a>
            <a
              v-if="site.whatsapp"
              :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I have an enquiry.`)"
              target="_blank"
              rel="noopener"
              class="btn btn-success"
            >
              <DynamicIcon name="MessageCircle" :size="16" /> WhatsApp
            </a>
            <NuxtLink to="/quote" class="btn btn-primary col-span-2" @click="mobileOpen = false">
              <DynamicIcon name="FileText" :size="16" /> Request a Quote
            </NuxtLink>
          </div>
        </aside>
      </Transition>
    </Teleport>
  </div>
</template>
