<script setup lang="ts">
import type { Product } from '~~/shared/types'

interface ProductDetailResponse {
  product: Product
  related: Product[]
  categoryPath: Array<{ id?: string; name: string; slug: string }>
}

const route = useRoute()
const { money, site, bootstrap } = useSite()
const cart = useCart()
const wishlist = useWishlist()
const compare = useCompare()
const ui = useUi()
const toast = useToast()

const slug = computed(() => String(route.params.slug || ''))
const { data, error } = await useFetch<ProductDetailResponse>(() => `/api/products/${encodeURIComponent(slug.value)}`, { watch: [slug] })

if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Product not found', fatal: true })
}

const product = computed<Product | null>(() => data.value?.product ?? null)
const related = computed(() => data.value?.related ?? [])
const categoryPath = computed(() => data.value?.categoryPath ?? [])
const commerce = computed(() => bootstrap.value.commerce)

const quantity = ref(1)
const activeTab = ref<'overview' | 'specs'>('overview')
const added = ref(false)
let addedTimer: ReturnType<typeof setTimeout> | null = null

watch(slug, () => {
  quantity.value = 1
  activeTab.value = 'overview'
  added.value = false
})

const images = computed(() => product.value?.images?.length ? product.value.images : [{ url: product.value?.primary_image || '/images/categories/computers.svg', alt: product.value?.name || '', display_order: 0 }])
const badges = computed(() => (product.value ? productBadges(product.value).slice(0, 3) : []))
const outOfStock = computed(() => !!product.value && product.value.stock_status === 'out_of_stock')
const canCheckout = computed(() => !!product.value && commerce.value.checkoutEnabled && !outOfStock.value)
const maxQty = computed(() => {
  const p = product.value
  if (!p) return 1
  return p.allow_backorders ? 20 : Math.max(1, Math.min(20, p.stock_quantity))
})
const wished = computed(() => !!product.value && wishlist.has(product.value.id))
const compared = computed(() => !!product.value && compare.has(product.value.id))

const conditionSchema: Record<string, string> = {
  New: 'https://schema.org/NewCondition',
  'UK Used': 'https://schema.org/UsedCondition',
  Refurbished: 'https://schema.org/RefurbishedCondition',
  'Open Box': 'https://schema.org/UsedCondition'
}

const typeLabel = computed(() => (product.value?.product_type || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))

const generalFacts = computed(() => {
  const p = product.value
  if (!p) return []
  const rows: Array<{ label: string; value: string }> = []
  if (p.brand_name) rows.push({ label: 'Brand', value: p.brand_name })
  if (p.model_number) rows.push({ label: 'Model', value: p.model_number })
  if (p.manufacturer) rows.push({ label: 'Manufacturer', value: p.manufacturer })
  if (p.condition) rows.push({ label: 'Condition', value: p.condition })
  if (p.colour) rows.push({ label: 'Colour', value: p.colour })
  if (p.weight) rows.push({ label: 'Weight', value: p.weight })
  if (p.warranty) rows.push({ label: 'Warranty', value: p.warranty })
  rows.push({ label: 'SKU', value: p.sku })
  return rows
})

const descriptionParagraphs = computed(() =>
  (product.value?.description || '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
)
const specs = computed(() => product.value?.specifications || [])
const highlights = computed(() => product.value?.highlights || [])

function changeQty(delta: number) {
  quantity.value = Math.min(Math.max(1, quantity.value + delta), maxQty.value)
}

function addToCart(silent = false) {
  const p = product.value
  if (!p) return false
  const res = cart.add(p, quantity.value)
  if (!res.ok) {
    toast.warning('Could not add to cart', res.message)
    return false
  }
  if (!silent) toast.success('Added to cart', res.message)
  added.value = true
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => (added.value = false), 1800)
  return true
}

async function buyNow() {
  if (addToCart(true)) {
    toast.success('Added to cart', `${quantity.value} × ${product.value?.name} — continuing to checkout.`)
    await navigateTo('/checkout')
  }
}

function toggleWishlist() {
  const p = product.value
  if (!p) return
  const on = wishlist.toggle(p)
  toast[on ? 'success' : 'info'](on ? 'Saved for later' : 'Removed from saved items', on ? `${p.name} was added to your saved items.` : undefined)
}

function toggleCompare() {
  const p = product.value
  if (!p) return
  const res = compare.toggle(p)
  if (res === 'full') toast.warning('Compare list is full', `You can compare up to ${compare.limit} products at a time.`)
  else toast[res === 'added' ? 'success' : 'info'](res === 'added' ? 'Added to compare' : 'Removed from compare')
}

function askQuestion() {
  const p = product.value
  if (!p) return
  ui.openEnquiry({
    type: 'product',
    product_id: p.id,
    product_name: p.name,
    subject: `Product enquiry: ${p.name}`,
    message: `Hello, I would like more information about ${p.name} (${money(p.price)}).`
  })
}

const siteUrl = String(useRuntimeConfig().public.siteUrl || 'http://localhost:3000').replace(/\/$/, '')

const absoluteUrl = computed(() => `${siteUrl}/products/${product.value?.slug || ''}`)
const shareImage = computed(() => {
  const url = product.value?.primary_image || images.value[0]?.url || '/images/og-cover.svg'
  return /^https?:\/\//.test(url) ? url : `${siteUrl}${url}`
})
const metaDescription = computed(() => {
  const p = product.value
  if (!p) return ''
  return `${p.name} — ${p.short_description}`.slice(0, 300)
})

useSeoMeta({
  title: () => product.value?.name || 'Product',
  description: metaDescription,
  ogTitle: () => product.value?.name || 'Product',
  ogDescription: metaDescription,
  ogImage: shareImage,
  ogUrl: absoluteUrl,
  twitterCard: 'summary_large_image',
  twitterTitle: () => product.value?.name || 'Product',
  twitterDescription: metaDescription,
  twitterImage: shareImage
})

useHead({
  link: [{ rel: 'canonical', href: absoluteUrl }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: () => {
        const p = product.value
        if (!p) return '{}'
        const crumbs = [
          { name: 'Home', url: `${siteUrl}/` },
          ...(data.value?.categoryPath || []).map((c) => ({ name: c.name, url: `${siteUrl}/categories/${c.slug}` })),
          { name: p.name, url: absoluteUrl.value }
        ]
        return JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              name: p.name,
              description: p.short_description || p.description,
              sku: p.sku,
              image: (p.images || []).map((i) => (/^https?:\/\//.test(i.url) ? i.url : `${siteUrl}${i.url}`)),
              brand: p.brand_name ? { '@type': 'Brand', name: p.brand_name } : undefined,
              category: p.category_name || undefined,
              additionalProperty: (p.specifications || []).map((s) => ({ '@type': 'PropertyValue', name: s.label, value: s.value })),
              offers: {
                '@type': 'Offer',
                url: absoluteUrl.value,
                priceCurrency: commerce.value.currency || 'NGN',
                price: p.price,
                availability: outOfStock.value ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
                itemCondition: conditionSchema[p.condition] || 'https://schema.org/NewCondition',
                seller: { '@type': 'Organization', name: site.value?.businessName || 'Yomlinks' }
              }
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url }))
            }
          ]
        })
      }
    }
  ]
})

onBeforeUnmount(() => {
  if (addedTimer) clearTimeout(addedTimer)
})
</script>

<template>
  <div v-if="product">
    <!-- Breadcrumb -->
    <div class="border-b border-line bg-surface/80">
      <div class="container-x py-3">
        <nav aria-label="Breadcrumb">
          <ol class="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-500">
            <li><NuxtLink to="/" class="transition-colors hover:text-brand">Home</NuxtLink></li>
            <li><DynamicIcon name="ChevronRight" :size="13" class="text-slate-300" /></li>
            <li><NuxtLink to="/shop" class="transition-colors hover:text-brand">Shop</NuxtLink></li>
            <li v-for="c in categoryPath" :key="c.slug" class="flex items-center gap-1.5">
              <DynamicIcon name="ChevronRight" :size="13" class="text-slate-300" />
              <NuxtLink :to="`/categories/${c.slug}`" class="transition-colors hover:text-brand">{{ c.name }}</NuxtLink>
            </li>
            <li class="flex min-w-0 items-center gap-1.5">
              <DynamicIcon name="ChevronRight" :size="13" class="shrink-0 text-slate-300" />
              <span class="max-w-[180px] truncate font-medium text-ink sm:max-w-xs" aria-current="page">{{ product.name }}</span>
            </li>
          </ol>
        </nav>
      </div>
    </div>

    <div class="container-x py-8 lg:py-10">
      <div class="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <!-- Gallery -->
        <ProductGallery :images="images" :name="product.name" :badges="badges" />

        <!-- Info -->
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
            <NuxtLink v-if="product.brand_name && product.brand_slug" :to="`/shop?brand=${product.brand_slug}`" class="font-semibold tracking-[0.08em] text-brand uppercase hover:underline">
              {{ product.brand_name }}
            </NuxtLink>
            <span v-else-if="product.brand_name" class="font-semibold tracking-[0.08em] text-brand uppercase">{{ product.brand_name }}</span>
            <span class="h-1 w-1 rounded-full bg-slate-300" aria-hidden="true" />
            <span class="text-slate-500">{{ typeLabel }}</span>
          </div>

          <h1 class="mt-2 text-[26px] leading-[1.15] font-semibold tracking-[-0.03em] sm:text-[32px]">{{ product.name }}</h1>

          <p class="mt-3 text-[15px] leading-relaxed text-slate-600">{{ product.short_description }}</p>

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <span class="badge badge-slate"><DynamicIcon name="Tag" :size="12" /> SKU: {{ product.sku }}</span>
            <span class="badge" :class="product.condition === 'New' ? 'badge-blue' : 'badge-violet'">{{ product.condition }}</span>
            <span v-if="product.warranty" class="badge badge-green"><DynamicIcon name="ShieldCheck" :size="12" /> {{ product.warranty }}</span>
          </div>

          <!-- Price panel -->
          <div class="mt-6 rounded-2xl border border-line bg-surface/70 p-5">
            <div class="flex flex-wrap items-end gap-x-3 gap-y-1">
              <span class="text-3xl font-bold tracking-[-0.035em] text-ink sm:text-[34px]">{{ money(product.price) }}</span>
              <span v-if="product.previous_price && product.previous_price > product.price" class="pb-1 text-base text-slate-400 line-through">{{ money(product.previous_price) }}</span>
              <span v-if="product.discount_percent" class="mb-1 badge badge-red">Save {{ product.discount_percent }}% ({{ money(product.previous_price! - product.price) }})</span>
            </div>

            <p class="mt-3 flex items-center gap-2 text-sm font-medium" :class="outOfStock ? 'text-slate-500' : product.stock_status === 'low_stock' ? 'text-amber-600' : 'text-green-600'">
              <span class="relative flex h-2 w-2" aria-hidden="true">
                <span class="absolute inline-flex h-full w-full rounded-full bg-current opacity-40" :class="!outOfStock ? 'animate-ping' : ''" />
                <span class="relative inline-flex h-2 w-2 rounded-full bg-current" />
              </span>
              <template v-if="outOfStock">Out of stock — contact us for the next restock date</template>
              <template v-else-if="product.stock_status === 'low_stock'">Only {{ product.stock_quantity }} left in stock — order soon</template>
              <template v-else-if="product.allow_backorders && product.stock_quantity <= 0">Available to order — we will confirm the delivery window</template>
              <template v-else>In stock and ready to order</template>
            </p>

            <!-- Purchase controls -->
            <div v-if="canCheckout" class="mt-5 flex flex-wrap items-center gap-2.5">
              <div class="inline-flex h-12 items-center rounded-xl border border-line bg-white shadow-sm">
                <button type="button" class="grid h-12 w-11 cursor-pointer place-items-center rounded-l-xl text-slate-600 transition hover:bg-slate-50 disabled:opacity-40" :disabled="quantity <= 1" aria-label="Decrease quantity" @click="changeQty(-1)">
                  <DynamicIcon name="Minus" :size="16" />
                </button>
                <span class="w-10 text-center text-sm font-semibold" aria-live="polite">{{ quantity }}</span>
                <button type="button" class="grid h-12 w-11 cursor-pointer place-items-center rounded-r-xl text-slate-600 transition hover:bg-slate-50 disabled:opacity-40" :disabled="quantity >= maxQty" aria-label="Increase quantity" @click="changeQty(1)">
                  <DynamicIcon name="Plus" :size="16" />
                </button>
              </div>
              <button type="button" class="btn btn-lg flex-1 sm:flex-none" :class="added ? 'btn-success' : 'btn-primary'" @click="addToCart()">
                <DynamicIcon :name="added ? 'Check' : 'ShoppingCart'" :size="18" />
                {{ added ? 'Added to cart' : 'Add to cart' }}
              </button>
              <button type="button" class="btn btn-dark btn-lg flex-1 sm:flex-none" @click="buyNow">
                Buy now <DynamicIcon name="ArrowRight" :size="17" />
              </button>
            </div>
            <div v-else-if="!commerce.checkoutEnabled" class="mt-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              Online checkout is currently unavailable. Send us an enquiry or request a quote and our team will assist you.
            </div>
            <div v-else-if="outOfStock" class="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              This product is out of stock right now. Ask us and we will let you know as soon as it is back.
            </div>

            <!-- Secondary actions -->
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" class="btn btn-sm btn-outline" :class="wished ? '!border-rose-200 !bg-rose-50 !text-rose-600' : ''" :aria-pressed="wished" @click="toggleWishlist">
                <DynamicIcon name="Heart" :size="15" :fill="wished ? 'currentColor' : 'none'" /> {{ wished ? 'Saved' : 'Save for later' }}
              </button>
              <button type="button" class="btn btn-sm btn-outline" :class="compared ? '!border-brand !bg-brand-soft !text-brand' : ''" :aria-pressed="compared" @click="toggleCompare">
                <DynamicIcon name="GitCompareArrows" :size="15" /> {{ compared ? 'In compare' : 'Compare' }}
              </button>
              <button type="button" class="btn btn-sm btn-ghost" @click="askQuestion">
                <DynamicIcon name="MessageSquare" :size="15" /> Ask a question
              </button>
              <a
                v-if="site.whatsapp"
                :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I'm interested in ${product.name} (${money(product.price)}). ${absoluteUrl}`)"
                target="_blank"
                rel="noopener"
                class="btn btn-sm btn-ghost text-green-700 hover:bg-green-50"
              >
                <DynamicIcon name="MessageCircle" :size="15" /> WhatsApp
              </a>
            </div>
          </div>

          <!-- Highlights -->
          <ul v-if="highlights.length" class="mt-6 grid gap-2.5 sm:grid-cols-2">
            <li v-for="h in highlights" :key="h" class="flex items-start gap-2.5 text-sm text-slate-700">
              <span class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                <DynamicIcon name="Check" :size="12" :stroke-width="2.6" />
              </span>
              <span>{{ h }}</span>
            </li>
          </ul>

          <!-- Mini trust row -->
          <div class="mt-6 grid grid-cols-1 gap-2.5 rounded-2xl border border-line bg-white p-4 text-[13px] text-slate-600 sm:grid-cols-3">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-green-600"><DynamicIcon name="ShieldCheck" :size="17" /></span>
              <span>Warranty: <span class="font-medium text-ink">{{ product.warranty || 'See policy' }}</span></span>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-brand"><DynamicIcon name="Store" :size="17" /></span>
              <span>Pickup available in store</span>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cyan-50 text-cyan-700"><DynamicIcon name="Truck" :size="17" /></span>
              <span>{{ commerce.deliveryEnabled ? 'Delivery available nationwide' : 'Store pickup only' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Details + sidebar -->
      <div class="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_336px]">
        <div class="min-w-0">
          <!-- Tabs -->
          <div class="flex items-center gap-1 border-b border-line">
            <button type="button" class="tab" :class="activeTab === 'overview' ? 'tab-active' : ''" @click="activeTab = 'overview'">Product overview</button>
            <button type="button" class="tab" :class="activeTab === 'specs' ? 'tab-active' : ''" @click="activeTab = 'specs'">
              Specifications <span class="ml-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">{{ generalFacts.length + specs.length }}</span>
            </button>
          </div>

          <div v-if="activeTab === 'overview'" class="prose-basic mt-6 max-w-none">
            <p v-for="(para, i) in descriptionParagraphs" :key="i">{{ para }}</p>
            <template v-if="highlights.length">
              <h3>Key highlights</h3>
              <ul>
                <li v-for="h in highlights" :key="h">{{ h }}</li>
              </ul>
            </template>
            <p v-if="!descriptionParagraphs.length">No detailed description has been provided for this product yet. Contact us if you need more information.</p>
          </div>

          <div v-else class="mt-6">
            <div class="overflow-hidden rounded-2xl border border-line">
              <table class="w-full text-sm">
                <tbody>
                  <tr v-for="(row, i) in generalFacts" :key="'g' + row.label" :class="i % 2 ? 'bg-surface/60' : 'bg-white'">
                    <th scope="row" class="w-1/3 px-4 py-3 text-left align-top font-medium text-slate-500">{{ row.label }}</th>
                    <td class="px-4 py-3 font-medium text-ink">{{ row.value }}</td>
                  </tr>
                  <tr v-for="(s, i) in specs" :key="'s' + s.label + i" :class="(generalFacts.length + i) % 2 ? 'bg-surface/60' : 'bg-white'">
                    <th scope="row" class="w-1/3 px-4 py-3 text-left align-top font-medium text-slate-500">{{ s.label }}</th>
                    <td class="px-4 py-3 text-ink">{{ s.value }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="!specs.length" class="mt-3 text-[13px] text-muted">
              Manufacturer specification sheets vary — ask us if you need a specific detail confirmed before ordering.
            </p>
          </div>

          <!-- Warranty note -->
          <div class="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-surface/70 p-4 text-sm text-slate-600">
            <DynamicIcon name="ShieldCheck" :size="19" class="mt-0.5 shrink-0 text-green-600" />
            <p>
              <span class="font-semibold text-ink">Condition &amp; warranty:</span>
              this item is listed as <span class="font-medium text-ink">{{ product.condition }}</span><template v-if="product.warranty"> with {{ product.warranty }}</template>.
              <NuxtLink to="/pages/warranty-information" class="link">Read the warranty policy</NuxtLink>.
            </p>
          </div>
        </div>

        <!-- Sidebar -->
        <aside class="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div class="relative overflow-hidden rounded-2xl bg-night p-5 text-white">
            <div class="absolute inset-0 bg-[radial-gradient(100%_100%_at_100%_0%,rgb(37_99_235/0.45),transparent_60%)]" aria-hidden="true" />
            <div class="relative">
              <h2 class="text-base font-semibold text-white">Need help before you order?</h2>
              <p class="mt-1.5 text-[13px] leading-relaxed text-slate-400">
                Ask about availability, compatibility, bulk pricing or delivery — we reply during business hours.
              </p>
              <div class="mt-4 space-y-2">
                <button type="button" class="btn btn-primary btn-sm w-full" @click="askQuestion">
                  <DynamicIcon name="MessageSquare" :size="15" /> Ask about this product
                </button>
                <a
                  v-if="site.whatsapp"
                  :href="whatsappLink(site.whatsapp, `Hello ${site.businessName || 'Yomlinks'}, I have a question about ${product.name}. ${absoluteUrl}`)"
                  target="_blank"
                  rel="noopener"
                  class="btn btn-white btn-sm w-full"
                >
                  <DynamicIcon name="MessageCircle" :size="15" /> Chat on WhatsApp
                </a>
                <a v-if="site.phone" :href="telLink(site.phone)" class="btn btn-outline-light btn-sm w-full">
                  <DynamicIcon name="Phone" :size="15" /> {{ site.phone }}
                </a>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-line bg-white p-5 shadow-card">
            <h2 class="text-sm font-semibold">Delivery &amp; pickup</h2>
            <ul class="mt-3 space-y-3 text-[13px] leading-relaxed text-slate-600">
              <li class="flex gap-2.5">
                <DynamicIcon name="Store" :size="17" class="mt-0.5 shrink-0 text-brand" />
                <span>Collect in person from <span class="font-medium text-ink">{{ site.address || 'our store' }}</span>. We will confirm when your order is ready.</span>
              </li>
              <li v-if="commerce.deliveryEnabled" class="flex gap-2.5">
                <DynamicIcon name="Truck" :size="17" class="mt-0.5 shrink-0 text-brand" />
                <span>
                  Nationwide delivery available.
                  <template v-if="commerce.freeShippingThreshold > 0">Free delivery on orders above {{ money(commerce.freeShippingThreshold) }}; otherwise {{ money(commerce.shippingFee) }}.</template>
                </span>
              </li>
            </ul>
            <NuxtLink to="/pages/shipping-information" class="link mt-3 inline-block text-[13px]">Read shipping &amp; delivery details</NuxtLink>
          </div>

          <div class="rounded-2xl border border-line bg-white p-5 shadow-card">
            <h2 class="text-sm font-semibold">Buying for a team or office?</h2>
            <p class="mt-1.5 text-[13px] leading-relaxed text-slate-600">Need several units, accessories or installation support? Request a tailored quote.</p>
            <NuxtLink to="/quote" class="btn btn-outline btn-sm mt-3 w-full">
              <DynamicIcon name="FileText" :size="15" /> Request a quote
            </NuxtLink>
          </div>
        </aside>
      </div>

      <!-- Related -->
      <section v-if="related.length" class="mt-16">
        <SectionHeading eyebrow="You may also like" title="Related products" description="Other items customers consider alongside this product." />
        <div class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <ProductCard v-for="(p, i) in related" :key="p.id" :product="p" :delay="(i % 4) * 60" />
        </div>
      </section>
    </div>
  </div>

  <div v-else class="container-x py-20">
    <EmptyState icon="Package" title="Product unavailable" text="This product could not be found or is no longer available.">
      <NuxtLink to="/shop" class="btn btn-primary">Back to shop</NuxtLink>
    </EmptyState>
  </div>
</template>
