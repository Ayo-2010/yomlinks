<script setup lang="ts">
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '~~/shared/types'

const cart = useCart()
const { commerce, site, money } = useSite()

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo',
  'Ekiti', 'Enugu', 'FCT — Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
]

const form = reactive({
  full_name: '',
  email: '',
  phone: '',
  fulfilment_method: 'pickup' as 'pickup' | 'delivery',
  address: '',
  city: '',
  state: '',
  payment_method: 'bank_transfer' as PaymentMethod,
  notes: '',
  website: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const initializing = ref(true)

onMounted(async () => {
  try {
    await cart.refreshStock()
    for (const line of cart.items.value) {
      const max = maxQuantityFor(line)
      if (max <= 0) line.quantity = 0
      else if (line.quantity > max) line.quantity = max
    }
  } finally {
    initializing.value = false
  }
  if (!commerce.value.deliveryEnabled) form.fulfilment_method = 'pickup'
  ensurePaymentMethod()
})

const purchasableLines = computed(() => cart.items.value.filter((l) => l.quantity > 0 && maxQuantityFor(l) > 0))
const blockedCount = computed(() => cart.items.value.length - purchasableLines.value.length)

const subtotal = computed(() => purchasableLines.value.reduce((sum, l) => sum + l.price * l.quantity, 0))
const savings = computed(() =>
  purchasableLines.value.reduce((sum, l) => sum + (l.previous_price && l.previous_price > l.price ? (l.previous_price - l.price) * l.quantity : 0), 0)
)

const shippingFee = computed(() => {
  if (form.fulfilment_method !== 'delivery') return 0
  const threshold = Number(commerce.value.freeShippingThreshold) || 0
  const fee = Math.max(0, Math.round(Number(commerce.value.shippingFee) || 0))
  return threshold > 0 && subtotal.value >= threshold ? 0 : fee
})
const total = computed(() => subtotal.value + shippingFee.value)

const paymentOptions = computed(() => {
  const opts: Array<{ value: PaymentMethod; icon: string; description: string }> = []
  if (commerce.value.paystackEnabled) {
    opts.push({ value: 'paystack', icon: 'CreditCard', description: 'Pay securely online by card, bank or USSD via Paystack.' })
  }
  if (commerce.value.bankTransferEnabled) {
    opts.push({ value: 'bank_transfer', icon: 'Landmark', description: 'Transfer to our bank account. We confirm your payment before dispatch or pickup.' })
  }
  if (commerce.value.payOnPickupEnabled && form.fulfilment_method === 'pickup') {
    opts.push({ value: 'pay_on_pickup', icon: 'HandCoins', description: 'Reserve online and pay when you collect your order at our store.' })
  }
  return opts
})

function ensurePaymentMethod() {
  const avail = paymentOptions.value.map((o) => o.value)
  if (!avail.includes(form.payment_method)) form.payment_method = avail[0] ?? 'bank_transfer'
}

watch(() => [form.fulfilment_method, commerce.value.deliveryEnabled, commerce.value.paystackEnabled, commerce.value.bankTransferEnabled, commerce.value.payOnPickupEnabled], ensurePaymentMethod)

function selectFulfilment(method: 'pickup' | 'delivery') {
  if (method === 'delivery' && !commerce.value.deliveryEnabled) return
  form.fulfilment_method = method
}

async function placeOrder() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (form.full_name.trim().length < 2) fields.full_name = 'Enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) fields.email = 'Enter a valid email address.'
  const digits = form.phone.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 15) fields.phone = 'Enter a valid phone number (e.g. 0803 123 4567).'
  if (form.fulfilment_method === 'delivery') {
    if (form.address.trim().length < 5) fields.address = 'Enter your delivery address.'
    if (!form.city.trim()) fields.city = 'Enter your city.'
    if (!form.state) fields.state = 'Select your state.'
  }
  if (!paymentOptions.value.some((o) => o.value === form.payment_method)) fields.payment_method = 'Choose a payment method.'
  if (blockedCount.value > 0 || !purchasableLines.value.length) fields.items = 'Some items in your cart are no longer available. Please review your cart.'
  errors.value = fields
  if (Object.keys(fields).length) {
    formError.value = 'Please check the highlighted fields and try again.'
    if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }

  busy.value = true
  try {
    const res = await $fetch<{
      ok: boolean
      order_number: string
      access_key: string
      redirect_url: string | null
      payment_method: PaymentMethod
    }>('/api/orders', {
      method: 'POST',
      body: {
        customer: {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          ...(form.fulfilment_method === 'delivery' ? { address: form.address.trim(), city: form.city.trim(), state: form.state } : {})
        },
        fulfilment_method: form.fulfilment_method,
        payment_method: form.payment_method,
        notes: form.notes.trim(),
        items: purchasableLines.value.map((l) => ({ product_id: l.product_id, quantity: l.quantity })),
        website: form.website
      }
    })
    cart.clear()
    if (res.redirect_url) {
      window.location.href = res.redirect_url
      return
    }
    await navigateTo(`/order/${res.order_number}?key=${encodeURIComponent(res.access_key)}`)
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
    if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    busy.value = false
  }
}

const PICKUP_NOTE = computed(() => {
  const h = site.value.hours?.find((x) => !/sunday/i.test(x.days) && !/closed/i.test(x.time))
  return h ? `${h.days}: ${h.time}` : 'During business hours'
})

useSeoMeta({
  title: 'Checkout',
  description: 'Complete your order with delivery or store pickup.',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Secure checkout"
      title="Checkout"
      description="Enter your details, choose how you want to receive your order and pick a payment method."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Cart', to: '/cart' }, { label: 'Checkout' }]"
      size="sm"
    />

    <section class="container-x py-10 lg:py-14">
      <ClientOnly>
        <template #fallback>
          <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div class="card space-y-4 p-6">
              <div class="skeleton h-5 w-1/3" />
              <div class="skeleton h-11 w-full" />
              <div class="skeleton h-11 w-full" />
              <div class="skeleton h-11 w-2/3" />
            </div>
            <div class="card space-y-3 p-6">
              <div class="skeleton h-5 w-1/2" />
              <div class="skeleton h-4 w-full" />
              <div class="skeleton h-4 w-5/6" />
              <div class="skeleton h-11 w-full" />
            </div>
          </div>
        </template>

        <!-- Checkout disabled -->
        <div v-if="!commerce.checkoutEnabled" class="card mx-auto max-w-xl">
          <EmptyState icon="ShoppingBag" title="Online ordering is temporarily unavailable" text="Please send us a quote request with the items you need and our team will assist you personally.">
            <div class="flex flex-wrap justify-center gap-2.5">
              <NuxtLink to="/quote" class="btn btn-primary"><DynamicIcon name="FileText" :size="16" /> Request a quote</NuxtLink>
              <NuxtLink to="/shop" class="btn btn-outline">Browse products</NuxtLink>
            </div>
          </EmptyState>
        </div>

        <!-- Empty cart -->
        <div v-else-if="!cart.items.value.length || !purchasableLines.length" class="card mx-auto max-w-xl">
          <EmptyState
            icon="ShoppingCart"
            :title="cart.items.value.length ? 'Your cart items are unavailable' : 'Your cart is empty'"
            :text="cart.items.value.length ? 'The items in your cart can no longer be purchased. Please review your cart or continue shopping.' : 'Add a product to your cart before checking out.'"
          >
            <div class="flex flex-wrap justify-center gap-2.5">
              <NuxtLink to="/shop" class="btn btn-primary">Continue shopping</NuxtLink>
              <NuxtLink v-if="cart.items.value.length" to="/cart" class="btn btn-outline">Review cart</NuxtLink>
            </div>
          </EmptyState>
        </div>

        <!-- Checkout form -->
        <form v-else class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start" novalidate @submit.prevent="placeOrder">
          <div class="space-y-6">
            <div
              v-if="formError"
              class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              role="alert"
            >
              <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
              <span>
                {{ formError }}
                <NuxtLink v-if="errors.items" to="/cart" class="font-semibold underline">Go to cart</NuxtLink>
              </span>
            </div>

            <div
              v-if="blockedCount > 0"
              class="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800"
            >
              <DynamicIcon name="AlertTriangle" :size="17" class="mt-0.5 shrink-0" />
              <span>{{ blockedCount }} item{{ blockedCount === 1 ? '' : 's' }} in your cart {{ blockedCount === 1 ? 'is' : 'are' }} no longer available and will not be included. <NuxtLink to="/cart" class="font-semibold underline">Review cart</NuxtLink></span>
            </div>

            <!-- Contact details -->
            <div class="card p-6 sm:p-7">
              <div class="flex items-center gap-3">
                <span class="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">1</span>
                <h2 class="text-lg font-semibold text-ink">Contact details</h2>
              </div>
              <div class="mt-5 grid gap-5 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label class="label" for="co-name">Full name <span class="text-danger">*</span></label>
                  <input
                    id="co-name"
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
                  <label class="label" for="co-email">Email address <span class="text-danger">*</span></label>
                  <input
                    id="co-email"
                    v-model="form.email"
                    type="email"
                    class="input"
                    :class="errors.email ? 'input-invalid' : ''"
                    autocomplete="email"
                    placeholder="you@example.com"
                  />
                  <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
                </div>
                <div>
                  <label class="label" for="co-phone">Phone / WhatsApp <span class="text-danger">*</span></label>
                  <input
                    id="co-phone"
                    v-model="form.phone"
                    type="tel"
                    class="input"
                    :class="errors.phone ? 'input-invalid' : ''"
                    autocomplete="tel"
                    placeholder="0803 123 4567"
                  />
                  <p v-if="errors.phone" class="field-error">{{ errors.phone }}</p>
                </div>
              </div>
              <p class="mt-3 text-xs text-muted">We use your email to send order updates and your order confirmation link.</p>
            </div>

            <!-- Fulfilment -->
            <div class="card p-6 sm:p-7">
              <div class="flex items-center gap-3">
                <span class="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">2</span>
                <h2 class="text-lg font-semibold text-ink">How would you like to receive your order?</h2>
              </div>

              <div class="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Fulfilment method">
                <label
                  class="relative flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition"
                  :class="form.fulfilment_method === 'pickup' ? 'border-brand bg-brand-soft/60' : 'border-line bg-white hover:border-slate-300'"
                >
                  <input v-model="form.fulfilment_method" type="radio" value="pickup" class="mt-0.5 h-4 w-4 accent-[#2563eb]" />
                  <span class="min-w-0">
                    <span class="flex items-center gap-2 text-sm font-semibold text-ink"><DynamicIcon name="Store" :size="16" class="text-brand" /> Store pickup</span>
                    <span class="mt-1 block text-xs leading-relaxed text-muted">Collect at our store — free. {{ PICKUP_NOTE }}.</span>
                  </span>
                </label>
                <label
                  class="relative flex items-start gap-3 rounded-xl border-2 p-4 transition"
                  :class="[
                    form.fulfilment_method === 'delivery' ? 'border-brand bg-brand-soft/60' : 'border-line bg-white hover:border-slate-300',
                    !commerce.deliveryEnabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
                  ]"
                >
                  <input v-model="form.fulfilment_method" type="radio" value="delivery" class="mt-0.5 h-4 w-4 accent-[#2563eb]" :disabled="!commerce.deliveryEnabled" />
                  <span class="min-w-0">
                    <span class="flex items-center gap-2 text-sm font-semibold text-ink"><DynamicIcon name="Truck" :size="16" class="text-brand" /> Delivery</span>
                    <span class="mt-1 block text-xs leading-relaxed text-muted">
                      {{ commerce.deliveryEnabled ? (Number(commerce.freeShippingThreshold) > 0 ? `${money(commerce.shippingFee)} — free for orders from ${money(commerce.freeShippingThreshold)}.` : `${money(commerce.shippingFee)} within our delivery areas.`) : 'Currently unavailable — please choose store pickup.' }}
                    </span>
                  </span>
                </label>
              </div>
              <p v-if="errors.fulfilment_method" class="field-error">{{ errors.fulfilment_method }}</p>

              <!-- Pickup info -->
              <div v-if="form.fulfilment_method === 'pickup'" class="mt-4 flex items-start gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
                <DynamicIcon name="MapPin" :size="18" class="mt-0.5 shrink-0 text-brand" />
                <div>
                  <p class="font-semibold text-ink">Pickup location</p>
                  <p class="mt-0.5 text-[13px] leading-relaxed text-slate-600">{{ site.address || 'Our store address will be shared in your order confirmation.' }}</p>
                  <p class="mt-0.5 text-[13px] text-slate-600">Hours: {{ PICKUP_NOTE }}. We will let you know when your order is ready.</p>
                </div>
              </div>

              <!-- Delivery address -->
              <div v-else class="mt-5">
                <div class="grid gap-5 sm:grid-cols-2">
                  <div class="sm:col-span-2">
                    <label class="label" for="co-address">Delivery address <span class="text-danger">*</span></label>
                    <input
                      id="co-address"
                      v-model="form.address"
                      type="text"
                      class="input"
                      :class="errors.address ? 'input-invalid' : ''"
                      autocomplete="street-address"
                      placeholder="House number, street, area / landmark"
                    />
                    <p v-if="errors.address" class="field-error">{{ errors.address }}</p>
                  </div>
                  <div>
                    <label class="label" for="co-city">City / Town <span class="text-danger">*</span></label>
                    <input
                      id="co-city"
                      v-model="form.city"
                      type="text"
                      class="input"
                      :class="errors.city ? 'input-invalid' : ''"
                      autocomplete="address-level2"
                      placeholder="e.g. Ikeja"
                    />
                    <p v-if="errors.city" class="field-error">{{ errors.city }}</p>
                  </div>
                  <div>
                    <label class="label" for="co-state">State <span class="text-danger">*</span></label>
                    <select id="co-state" v-model="form.state" class="select" :class="errors.state ? 'input-invalid' : ''" autocomplete="address-level1">
                      <option value="" disabled>Select state</option>
                      <option v-for="s in NIGERIAN_STATES" :key="s" :value="s">{{ s }}</option>
                    </select>
                    <p v-if="errors.state" class="field-error">{{ errors.state }}</p>
                  </div>
                </div>
                <p v-if="commerce.deliveryInfo" class="mt-3 flex items-start gap-2 rounded-lg bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 ring-1 ring-line">
                  <DynamicIcon name="Info" :size="14" class="mt-0.5 shrink-0 text-brand" /> {{ commerce.deliveryInfo }}
                </p>
              </div>

              <div class="mt-5">
                <label class="label" for="co-notes">Order notes <span class="font-normal text-slate-400">(optional)</span></label>
                <textarea
                  id="co-notes"
                  v-model="form.notes"
                  class="textarea min-h-[80px]"
                  rows="2"
                  placeholder="Anything we should know about your order or delivery?"
                />
              </div>
            </div>

            <!-- Payment -->
            <div class="card p-6 sm:p-7">
              <div class="flex items-center gap-3">
                <span class="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">3</span>
                <h2 class="text-lg font-semibold text-ink">Payment method</h2>
              </div>

              <div v-if="paymentOptions.length" class="mt-5 space-y-3" role="radiogroup" aria-label="Payment method">
                <label
                  v-for="opt in paymentOptions"
                  :key="opt.value"
                  class="flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition"
                  :class="form.payment_method === opt.value ? 'border-brand bg-brand-soft/60' : 'border-line bg-white hover:border-slate-300'"
                >
                  <input v-model="form.payment_method" type="radio" :value="opt.value" class="mt-0.5 h-4 w-4 accent-[#2563eb]" />
                  <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-line">
                    <DynamicIcon :name="opt.icon" :size="18" />
                  </span>
                  <span class="min-w-0">
                    <span class="block text-sm font-semibold text-ink">{{ PAYMENT_METHOD_LABELS[opt.value] }}</span>
                    <span class="mt-0.5 block text-xs leading-relaxed text-muted">{{ opt.description }}</span>
                  </span>
                </label>
              </div>
              <p v-if="errors.payment_method" class="field-error">{{ errors.payment_method }}</p>

              <div v-if="form.payment_method === 'bank_transfer' && commerce.bankDetails" class="mt-4 rounded-xl border border-line bg-surface p-4">
                <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Bank transfer details</p>
                <pre class="mt-2 font-sans text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ commerce.bankDetails }}</pre>
                <p class="mt-2 text-xs text-muted">After placing your order, use your order number as the transfer reference. Your order page will show these details again.</p>
              </div>
              <div v-if="form.payment_method === 'pay_on_pickup'" class="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-slate-600">
                <DynamicIcon name="HandCoins" :size="17" class="mt-0.5 shrink-0 text-brand" />
                <span>Your order will be reserved for you. Please pay at the store when you collect it — we will confirm the order before you arrive.</span>
              </div>
              <div v-if="form.payment_method === 'paystack'" class="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-slate-600">
                <DynamicIcon name="Lock" :size="17" class="mt-0.5 shrink-0 text-brand" />
                <span>When you click “Place order”, you will be redirected to Paystack's secure payment page to complete payment. Your order is only confirmed after payment succeeds.</span>
              </div>
            </div>

            <div class="hidden" aria-hidden="true">
              <label for="co-website">Website</label>
              <input id="co-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
            </div>
          </div>

          <!-- Summary -->
          <aside class="lg:sticky lg:top-24">
            <div class="card p-6">
              <div class="flex items-center justify-between gap-3">
                <h2 class="text-lg font-semibold text-ink">Your order</h2>
                <NuxtLink to="/cart" class="text-xs font-semibold text-brand hover:underline">Edit cart</NuxtLink>
              </div>

              <ul class="mt-5 max-h-[320px] space-y-3.5 overflow-y-auto pr-1">
                <li v-for="line in purchasableLines" :key="line.product_id" class="flex items-center gap-3">
                  <span class="relative block h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                    <img :src="resolveImage(line.image)" :alt="line.name" class="h-full w-full object-cover" />
                    <span class="absolute -top-0 -right-0 grid h-5 min-w-5 place-items-center rounded-bl-lg bg-ink px-1 text-[10px] font-bold text-white">{{ line.quantity }}</span>
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="line-clamp-2-fix text-[13px] leading-snug font-medium text-ink">{{ line.name }}</p>
                    <p class="mt-0.5 text-xs text-muted">{{ money(line.price) }} × {{ line.quantity }}</p>
                  </div>
                  <p class="shrink-0 text-sm font-semibold text-ink">{{ money(line.price * line.quantity) }}</p>
                </li>
              </ul>

              <dl class="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
                <div class="flex items-center justify-between">
                  <dt class="text-muted">Subtotal</dt>
                  <dd class="font-semibold text-ink">{{ money(subtotal) }}</dd>
                </div>
                <div v-if="savings > 0" class="flex items-center justify-between">
                  <dt class="text-muted">You save</dt>
                  <dd class="font-semibold text-green-600">− {{ money(savings) }}</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-muted">{{ form.fulfilment_method === 'delivery' ? 'Delivery' : 'Pickup' }}</dt>
                  <dd class="font-semibold" :class="shippingFee === 0 ? 'text-green-600' : 'text-ink'">
                    {{ form.fulfilment_method === 'delivery' ? (shippingFee === 0 ? 'Free' : money(shippingFee)) : 'Free' }}
                  </dd>
                </div>
              </dl>

              <div class="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                <span class="text-sm font-semibold text-ink">Total</span>
                <span class="text-2xl font-bold tracking-tight text-ink">{{ money(total) }}</span>
              </div>

              <button type="submit" class="btn btn-primary btn-lg mt-5 w-full" :disabled="busy || initializing">
                <DynamicIcon v-if="busy" name="LoaderCircle" :size="17" class="animate-spin" />
                <DynamicIcon v-else-if="form.payment_method === 'paystack'" name="CreditCard" :size="17" />
                <DynamicIcon v-else name="Lock" :size="17" />
                {{ busy ? 'Placing order…' : form.payment_method === 'paystack' ? `Pay ${money(total)}` : 'Place order' }}
              </button>
              <p class="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                <DynamicIcon name="ShieldCheck" :size="14" class="mt-0.5 shrink-0 text-green-600" />
                <span>By placing this order you confirm your details are correct. Prices, stock and totals are verified by our server before the order is created.</span>
              </p>
            </div>

            <div class="mt-4 flex items-center justify-center gap-4 text-xs text-muted">
              <span class="inline-flex items-center gap-1.5"><DynamicIcon name="Lock" :size="13" /> Secure checkout</span>
              <span class="inline-flex items-center gap-1.5"><DynamicIcon name="Headset" :size="13" /> Support after purchase</span>
            </div>
          </aside>
        </form>
      </ClientOnly>
    </section>
  </div>
</template>
