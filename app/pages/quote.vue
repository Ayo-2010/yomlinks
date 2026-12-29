<script setup lang="ts">
const cart = useCart()
const { site, money } = useSite()

interface QuoteItem {
  key: string
  product_id?: string
  name: string
  quantity: number
  price?: number
  sku?: string
}

const items = ref<QuoteItem[]>([])
const manual = reactive({ name: '', quantity: 1 })

const form = reactive({ full_name: '', email: '', phone: '', message: '', website: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const done = ref<{ reference: string } | null>(null)

let seq = 0
const nextKey = () => `qi-${++seq}`

function itemsFromCart(): QuoteItem[] {
  return cart.items.value.map((l) => ({
    key: nextKey(),
    product_id: l.product_id,
    name: l.name,
    quantity: l.quantity,
    price: l.price,
    sku: l.sku
  }))
}

function importCart() {
  const existingIds = new Set(items.value.map((i) => i.product_id).filter(Boolean))
  const additions = itemsFromCart().filter((i) => !existingIds.has(i.product_id))
  items.value.push(...additions)
}

function addManual() {
  const name = manual.name.trim()
  if (name.length < 2) return
  items.value.push({ key: nextKey(), name, quantity: Math.min(999, Math.max(1, Math.floor(Number(manual.quantity) || 1))) })
  manual.name = ''
  manual.quantity = 1
}

function removeItem(key: string) {
  items.value = items.value.filter((i) => i.key !== key)
}

const estimatedTotal = computed(() => items.value.reduce((sum, i) => sum + (i.price ? i.price * i.quantity : 0), 0))
const hasEstimate = computed(() => items.value.some((i) => typeof i.price === 'number'))

onMounted(() => {
  if (cart.items.value.length) items.value = itemsFromCart()
})

async function submit() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (form.full_name.trim().length < 2) fields.full_name = 'Enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) fields.email = 'Enter a valid email address.'
  const digits = form.phone.replace(/\D/g, '')
  if (form.phone.trim() && (digits.length < 10 || digits.length > 15)) fields.phone = 'Enter a valid phone number.'
  if (!items.value.length && form.message.trim().length < 5) {
    fields.items = 'Add at least one item, or describe what you need in the notes.'
  }
  errors.value = fields
  if (Object.keys(fields).length) return

  busy.value = true
  try {
    const res = await $fetch<{ ok: boolean; reference: string }>('/api/enquiries', {
      method: 'POST',
      body: {
        type: 'quote',
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: `Quote request — ${items.value.length ? `${items.value.length} item${items.value.length === 1 ? '' : 's'}` : 'custom request'}`,
        message: form.message.trim(),
        items: items.value.map((i) => ({
          ...(i.product_id ? { product_id: i.product_id } : { name: i.name }),
          quantity: i.quantity
        })),
        website: form.website
      }
    })
    done.value = { reference: res.reference }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}

function resetForm() {
  done.value = null
  form.full_name = ''
  form.email = ''
  form.phone = ''
  form.message = ''
  form.website = ''
  items.value = []
  errors.value = {}
  formError.value = ''
}

const waHref = computed(() =>
  site.value.whatsapp ? whatsappLink(site.value.whatsapp, 'Hello, I would like to request a quote.') : ''
)

const WHAT_TO_EXPECT = [
  { icon: 'ClipboardList', title: 'Share your list', text: 'Add products from your cart or type in items you need — even if they are not listed in the shop.' },
  { icon: 'MessagesSquare', title: 'We confirm availability', text: 'Our team checks stock, current pricing and delivery options for your quantity.' },
  { icon: 'FileCheck', title: 'Receive a written quote', text: 'We send a clear quotation by email or WhatsApp so you can compare and decide.' }
]

usePageSeo({
  title: 'Request a quote',
  description: 'Request a tailored quote for laptops, desktops, accessories, printers, bulk orders or office equipment from Yomlinks.',
  path: '/quote',
  pageType: 'WebPage',
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Request a quote', url: '/quote' }
  ]
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Request a quote"
      title="Get a tailored price for your list"
      description="Buying for an office, school, church or simply want a bundle price? Send us your items and we will respond with a clear quotation."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Request a quote' }]"
      size="sm"
    >
      <NuxtLink :to="{ path: '/shop' }" class="btn btn-outline-light">
        <DynamicIcon name="ShoppingBag" :size="16" /> Browse the shop
      </NuxtLink>
    </PageHero>

    <section class="container-x py-12 lg:py-16">
      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <!-- Success -->
          <div v-if="done" class="card flex flex-col items-center px-6 py-14 text-center sm:px-10">
            <span class="grid h-16 w-16 place-items-center rounded-2xl bg-green-50 text-green-600">
              <DynamicIcon name="FileCheck" :size="30" />
            </span>
            <h2 class="mt-5 text-2xl font-semibold text-ink">Quote request received</h2>
            <p class="mt-2 max-w-md text-sm leading-relaxed text-muted">
              Thank you. Our team will review your list and get back to you with a quotation. Quote this reference if you contact us about it:
            </p>
            <p class="mt-4 rounded-xl bg-surface px-4 py-2 font-mono text-sm font-semibold text-ink ring-1 ring-line">{{ done.reference }}</p>
            <div class="mt-6 flex flex-wrap justify-center gap-2.5">
              <NuxtLink to="/shop" class="btn btn-primary">Continue shopping</NuxtLink>
              <button type="button" class="btn btn-outline" @click="resetForm">Send another request</button>
            </div>
          </div>

          <!-- Form -->
          <form v-else class="space-y-8" novalidate @submit.prevent="submit">
            <div
              v-if="formError"
              class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              role="alert"
            >
              <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
              <span>{{ formError }}</span>
            </div>

            <!-- Items -->
            <div class="card p-6 sm:p-8">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="text-lg font-semibold text-ink">1. What do you need a quote for?</h2>
                  <p class="mt-1 text-sm text-muted">Add products from your cart, or type in any item — including items we do not currently list.</p>
                </div>
                <button
                  v-if="cart.items.value.length"
                  type="button"
                  class="btn btn-outline btn-sm"
                  @click="importCart"
                >
                  <DynamicIcon name="ShoppingCart" :size="15" /> Add items from cart ({{ cart.lineCount.value }})
                </button>
              </div>

              <!-- Items list -->
              <ul v-if="items.length" class="mt-5 space-y-3">
                <li
                  v-for="item in items"
                  :key="item.key"
                  class="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3"
                >
                  <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-line">
                    <DynamicIcon :name="item.product_id ? 'Package' : 'FileText'" :size="16" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-semibold text-ink">{{ item.name }}</p>
                    <p class="text-xs text-muted">
                      {{ item.product_id ? `Catalogue item${item.sku ? ` · ${item.sku}` : ''}` : 'Custom request item' }}
                      <template v-if="item.price"> · {{ money(item.price) }} each</template>
                    </p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      class="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                      :aria-label="`Decrease quantity of ${item.name}`"
                      :disabled="item.quantity <= 1"
                      @click="item.quantity = Math.max(1, item.quantity - 1)"
                    >
                      <DynamicIcon name="Minus" :size="14" />
                    </button>
                    <span class="w-8 text-center text-sm font-semibold text-ink">{{ item.quantity }}</span>
                    <button
                      type="button"
                      class="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                      :aria-label="`Increase quantity of ${item.name}`"
                      :disabled="item.quantity >= 999"
                      @click="item.quantity = Math.min(999, item.quantity + 1)"
                    >
                      <DynamicIcon name="Plus" :size="14" />
                    </button>
                  </div>
                  <button
                    type="button"
                    class="btn-icon !h-8 !w-8 text-slate-400 hover:!bg-red-50 hover:!text-danger"
                    :aria-label="`Remove ${item.name}`"
                    @click="removeItem(item.key)"
                  >
                    <DynamicIcon name="Trash2" :size="15" />
                  </button>
                </li>
              </ul>
              <div v-else class="mt-5 rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-center">
                <p class="text-sm text-muted">No items added yet. Add products from your cart or type an item below.</p>
              </div>

              <!-- Add custom item -->
              <div class="mt-5">
                <label class="label" for="quote-item-name">Add an item</label>
                <div class="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    id="quote-item-name"
                    v-model="manual.name"
                    type="text"
                    class="input flex-1"
                    placeholder="e.g. HP LaserJet 107a toner cartridge"
                    @keydown.enter.prevent="addManual"
                  />
                  <div class="flex gap-2.5">
                    <input
                      v-model.number="manual.quantity"
                      type="number"
                      min="1"
                      max="999"
                      class="input w-24"
                      aria-label="Quantity"
                    />
                    <button type="button" class="btn btn-outline" :disabled="manual.name.trim().length < 2" @click="addManual">
                      <DynamicIcon name="Plus" :size="16" /> Add
                    </button>
                  </div>
                </div>
              </div>

              <p v-if="errors.items" class="field-error !mt-3">{{ errors.items }}</p>

              <div v-if="items.length" class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm">
                <span class="text-muted">{{ items.reduce((s, i) => s + i.quantity, 0) }} unit(s) across {{ items.length }} line(s)</span>
                <span v-if="hasEstimate" class="text-slate-600">
                  Catalogue estimate: <strong class="text-ink">{{ money(estimatedTotal) }}</strong>
                  <span class="block text-[11px] text-slate-400">Final quote may differ for bulk or custom items.</span>
                </span>
              </div>
            </div>

            <!-- Contact -->
            <div class="card p-6 sm:p-8">
              <h2 class="text-lg font-semibold text-ink">2. Your details</h2>
              <p class="mt-1 text-sm text-muted">We use these only to prepare and send your quotation.</p>

              <div class="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label class="label" for="quote-name">Full name <span class="text-danger">*</span></label>
                  <input
                    id="quote-name"
                    v-model="form.full_name"
                    type="text"
                    class="input"
                    :class="errors.full_name ? 'input-invalid' : ''"
                    autocomplete="name"
                    placeholder="e.g. Adaeze Okafor"
                  />
                  <p v-if="errors.full_name" class="field-error">{{ errors.full_name }}</p>
                </div>
                <div>
                  <label class="label" for="quote-email">Email address <span class="text-danger">*</span></label>
                  <input
                    id="quote-email"
                    v-model="form.email"
                    type="email"
                    class="input"
                    :class="errors.email ? 'input-invalid' : ''"
                    autocomplete="email"
                    placeholder="you@example.com"
                  />
                  <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="quote-phone">Phone / WhatsApp <span class="font-normal text-slate-400">(optional)</span></label>
                  <input
                    id="quote-phone"
                    v-model="form.phone"
                    type="tel"
                    class="input"
                    :class="errors.phone ? 'input-invalid' : ''"
                    autocomplete="tel"
                    placeholder="0803 123 4567"
                  />
                  <p v-if="errors.phone" class="field-error">{{ errors.phone }}</p>
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="quote-message">Notes <span class="font-normal text-slate-400">(optional)</span></label>
                  <textarea
                    id="quote-message"
                    v-model="form.message"
                    class="textarea"
                    :class="errors.message ? 'input-invalid' : ''"
                    rows="4"
                    placeholder="Quantity, delivery location, timeline, budget, or any specification you need. If listing no items above, describe what you need here."
                  />
                  <p v-if="errors.message" class="field-error">{{ errors.message }}</p>
                </div>
              </div>

              <div class="hidden" aria-hidden="true">
                <label for="quote-website">Website</label>
                <input id="quote-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
              </div>

              <div class="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-6">
                <NuxtLink to="/shop" class="btn btn-ghost">Keep browsing</NuxtLink>
                <button type="submit" class="btn btn-primary btn-lg" :disabled="busy">
                  <DynamicIcon v-if="busy" name="LoaderCircle" :size="17" class="animate-spin" />
                  <DynamicIcon v-else name="Send" :size="17" />
                  {{ busy ? 'Sending…' : 'Send quote request' }}
                </button>
              </div>
            </div>
          </form>
        </div>

        <!-- Sidebar -->
        <aside class="space-y-5">
          <div class="card p-6">
            <h3 class="text-base font-semibold text-ink">How it works</h3>
            <ol class="mt-5 space-y-4">
              <li v-for="(step, i) in WHAT_TO_EXPECT" :key="step.title" class="flex items-start gap-3.5">
                <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <DynamicIcon :name="step.icon" :size="17" />
                </span>
                <div>
                  <p class="text-sm font-semibold text-ink">{{ i + 1 }}. {{ step.title }}</p>
                  <p class="mt-0.5 text-[13px] leading-relaxed text-muted">{{ step.text }}</p>
                </div>
              </li>
            </ol>
          </div>

          <div class="card p-6">
            <h3 class="text-base font-semibold text-ink">Good to know</h3>
            <ul class="mt-4 space-y-2.5 text-[13px] leading-relaxed text-slate-600">
              <li class="flex items-start gap-2"><DynamicIcon name="Check" :size="15" class="mt-0.5 shrink-0 text-brand" /><span>Quotes are free and carry no obligation.</span></li>
              <li class="flex items-start gap-2"><DynamicIcon name="Check" :size="15" class="mt-0.5 shrink-0 text-brand" /><span>Bulk and corporate orders can include delivery and setup.</span></li>
              <li class="flex items-start gap-2"><DynamicIcon name="Check" :size="15" class="mt-0.5 shrink-0 text-brand" /><span>Prices are confirmed in writing before you pay.</span></li>
            </ul>
          </div>

          <div class="rounded-2xl bg-ink p-6 text-white">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="MessageCircle" :size="19" /></span>
            <h3 class="mt-4 text-base font-semibold text-white">Need it urgently?</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-300">Message us on WhatsApp with your list and we will confirm availability right away during business hours.</p>
            <div class="mt-4 space-y-2">
              <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-white btn-sm w-full">
                <DynamicIcon name="MessageCircle" :size="15" /> Chat on WhatsApp
              </a>
              <a v-if="site.phone" :href="telLink(site.phone)" class="btn btn-outline-light btn-sm w-full">
                <DynamicIcon name="Phone" :size="15" /> {{ site.phone }}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>
