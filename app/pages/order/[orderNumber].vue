<script setup lang="ts">
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, type Order, type OrderStatus } from '~~/shared/types'

const route = useRoute()
const { commerce, site, money } = useSite()

const orderNumber = computed(() => String(route.params.orderNumber || '').toUpperCase())
const key = computed(() => (typeof route.query.key === 'string' ? route.query.key : ''))
const paymentFlag = computed(() => (typeof route.query.payment === 'string' ? route.query.payment : ''))

const { data: order, error, pending } = await useAsyncData(
  () => `order-${orderNumber.value}`,
  async () => {
    if (!key.value) return null
    try {
      const res = await $fetch<{ order: Order }>(`/api/orders/${encodeURIComponent(orderNumber.value)}`, {
        query: { key: key.value }
      })
      return res.order
    } catch {
      return null
    }
  }
)

const orderStatusLabel = (s: string) => ORDER_STATUS_LABELS[s as OrderStatus] ?? s
const paymentStatusLabel = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

const STEPS: Array<{ status: OrderStatus; label: string; icon: string; text: string }> = [
  { status: 'pending', label: 'Order placed', icon: 'ClipboardCheck', text: 'We have received your order.' },
  { status: 'confirmed', label: 'Confirmed', icon: 'BadgeCheck', text: 'Our team has confirmed your order and payment.' },
  { status: 'processing', label: 'Processing', icon: 'Package', text: 'Your items are being prepared.' },
  { status: 'ready_for_pickup', label: 'Ready', icon: 'Store', text: 'Ready for pickup / handover to courier.' },
  { status: 'delivered', label: 'Completed', icon: 'CircleCheck', text: 'Order collected or delivered.' }
]

const stepIndex = computed(() => {
  const s = order.value?.status
  if (!s) return 0
  if (s === 'shipped') return 3
  const i = STEPS.findIndex((x) => x.status === s)
  return i >= 0 ? i : 0
})

const showBankDetails = computed(() => order.value && order.value.payment_status !== 'paid' && order.value.payment_method === 'bank_transfer')
const showPickupPayment = computed(() => order.value && order.value.payment_status !== 'paid' && order.value.payment_method === 'pay_on_pickup')

const waHref = computed(() => {
  if (!site.value.whatsapp || !order.value) return ''
  return whatsappLink(site.value.whatsapp, `Hello, I have a question about my order ${order.value.order_number}.`)
})

useSeoMeta({
  title: () => (order.value ? `Order ${order.value.order_number}` : 'Order details'),
  description: 'View your Yomlinks order status, items and payment details.',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Order details"
      :title="order ? `Order ${order.order_number}` : 'Your order'"
      :description="order ? `Placed on ${formatDateTime(order.created_at)}. Bookmark this page — it is your private order link.` : 'Look up your order using the confirmation link we provided at checkout.'"
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Order', to: undefined }]"
      size="sm"
    >
      <NuxtLink v-if="order" to="/shop" class="btn btn-outline-light">
        <DynamicIcon name="ShoppingBag" :size="16" /> Continue shopping
      </NuxtLink>
    </PageHero>

    <section class="container-x py-10 lg:py-14">
      <!-- Loading -->
      <div v-if="pending" class="space-y-4">
        <div class="card h-28 animate-pulse bg-slate-50" />
        <div class="card h-64 animate-pulse bg-slate-50" />
      </div>

      <!-- Not found -->
      <div v-else-if="!order || error" class="card mx-auto max-w-xl">
        <EmptyState
          icon="SearchX"
          title="We couldn't find that order"
          text="The order link may be incomplete or expired. Please open the full confirmation link from your order email — it includes a private key. If you still need help, contact us with your order number."
        >
          <div class="flex flex-wrap justify-center gap-2.5">
            <NuxtLink to="/contact" class="btn btn-primary">Contact support</NuxtLink>
            <NuxtLink to="/shop" class="btn btn-outline">Browse products</NuxtLink>
          </div>
        </EmptyState>
      </div>

      <div v-else class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div class="space-y-6">
          <!-- Payment banners -->
          <div
            v-if="paymentFlag === 'success' && order.payment_status === 'paid'"
            class="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 px-4 py-3.5 text-sm text-green-800"
            role="status"
          >
            <DynamicIcon name="CircleCheck" :size="19" class="mt-0.5 shrink-0 text-green-600" />
            <div>
              <p class="font-semibold">Payment confirmed — thank you!</p>
              <p class="mt-0.5 text-[13px] leading-relaxed text-green-700">Your payment was received successfully. We will keep you updated as your order is prepared.</p>
            </div>
          </div>
          <div
            v-else-if="paymentFlag === 'failed'"
            class="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
            role="alert"
          >
            <DynamicIcon name="AlertCircle" :size="19" class="mt-0.5 shrink-0 text-red-600" />
            <div>
              <p class="font-semibold">Your payment was not completed</p>
              <p class="mt-0.5 text-[13px] leading-relaxed text-red-700">
                No charge was confirmed. You can place the order again, choose another payment method, or contact us on WhatsApp and we will help you complete it.
              </p>
            </div>
          </div>
          <div
            v-else-if="order.payment_status === 'unpaid' && order.payment_method === 'bank_transfer'"
            class="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900"
            role="status"
          >
            <DynamicIcon name="Clock" :size="19" class="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p class="font-semibold">Awaiting your bank transfer</p>
              <p class="mt-0.5 text-[13px] leading-relaxed text-amber-800">Complete the transfer using the details below, then send your receipt to us on WhatsApp or email. We will mark your order as paid once confirmed.</p>
            </div>
          </div>

          <!-- Status overview -->
          <div class="card overflow-hidden">
            <div class="relative isolate overflow-hidden bg-night p-6 text-white sm:p-7">
              <div class="absolute inset-0 -z-10 bg-[radial-gradient(80%_120%_at_90%_0%,rgb(37_99_235/0.45),transparent_60%)]" aria-hidden="true" />
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p class="text-[11px] font-semibold tracking-[0.14em] text-cyan-300 uppercase">Order number</p>
                  <h2 class="mt-1.5 font-mono text-2xl font-bold tracking-wide text-white">{{ order.order_number }}</h2>
                </div>
                <div class="flex flex-wrap gap-2">
                  <span class="badge !px-3 !py-1.5 !text-xs" :class="orderStatusBadge(order.status)">{{ orderStatusLabel(order.status) }}</span>
                  <span class="badge !px-3 !py-1.5 !text-xs" :class="paymentStatusBadge(order.payment_status)">Payment: {{ paymentStatusLabel(order.payment_status) }}</span>
                </div>
              </div>

              <!-- Progress -->
              <div v-if="order.status !== 'cancelled'" class="mt-7">
                <ol class="grid grid-cols-5 gap-2">
                  <li v-for="(step, i) in STEPS" :key="step.status" class="relative flex flex-col items-center text-center">
                    <span
                      v-if="i < STEPS.length - 1"
                      class="absolute top-4 left-[calc(50%+1.25rem)] h-0.5 w-[calc(100%-2.5rem)]"
                      :class="i < stepIndex ? 'bg-cyan-400' : 'bg-white/15'"
                      aria-hidden="true"
                    />
                    <span
                      class="relative z-10 grid h-8 w-8 place-items-center rounded-full ring-4 ring-night"
                      :class="i <= stepIndex ? 'bg-cyan-400 text-night' : 'bg-white/10 text-slate-400'"
                    >
                      <DynamicIcon :name="i < stepIndex ? 'Check' : step.icon" :size="15" />
                    </span>
                    <span class="mt-2 hidden text-[11px] leading-tight font-medium sm:block" :class="i <= stepIndex ? 'text-white' : 'text-slate-400'">
                      {{ i === 3 && order.fulfilment_method === 'delivery' ? 'Ready / Shipped' : step.label }}
                    </span>
                  </li>
                </ol>
                <p class="mt-4 text-center text-[13px] text-slate-300 sm:hidden">{{ STEPS[stepIndex]?.label }} — {{ STEPS[stepIndex]?.text }}</p>
                <p class="mt-4 hidden text-center text-[13px] text-slate-300 sm:block">{{ STEPS[stepIndex]?.text }}</p>
              </div>
              <div v-else class="mt-5 flex items-start gap-2.5 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-100 ring-1 ring-red-400/30">
                <DynamicIcon name="Ban" :size="18" class="mt-0.5 shrink-0" />
                <span>This order was cancelled. If this is unexpected, please contact our team with your order number.</span>
              </div>
            </div>

            <!-- Items -->
            <div class="p-6 sm:p-7">
              <h3 class="text-base font-semibold text-ink">Items in this order</h3>
              <ul class="mt-4 divide-y divide-line">
                <li v-for="item in order.items || []" :key="item.id || item.name" class="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                  <span class="block h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
                    <img :src="resolveImage(item.image_url)" :alt="item.name" class="h-full w-full object-cover" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-semibold text-ink">{{ item.name }}</p>
                    <p class="mt-0.5 text-xs text-muted">SKU: {{ item.sku }} · {{ money(item.price) }} × {{ item.quantity }}</p>
                  </div>
                  <p class="shrink-0 text-sm font-semibold text-ink">{{ money(item.line_total ?? item.price * item.quantity) }}</p>
                </li>
              </ul>

              <dl class="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
                <div class="flex items-center justify-between">
                  <dt class="text-muted">Subtotal</dt>
                  <dd class="font-medium text-ink">{{ money(order.subtotal) }}</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-muted">{{ order.fulfilment_method === 'delivery' ? 'Delivery' : 'Pickup' }}</dt>
                  <dd class="font-medium text-ink">{{ order.shipping_fee > 0 ? money(order.shipping_fee) : 'Free' }}</dd>
                </div>
                <div class="flex items-center justify-between border-t border-line pt-3">
                  <dt class="font-semibold text-ink">Total</dt>
                  <dd class="text-lg font-bold text-ink">{{ money(order.total) }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <!-- Payment instructions -->
          <div v-if="showBankDetails" class="card p-6 sm:p-7">
            <div class="flex items-center gap-3">
              <span class="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Landmark" :size="19" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">How to pay by bank transfer</h3>
                <p class="text-xs text-muted">Please transfer the exact total shown above.</p>
              </div>
            </div>
            <div class="mt-5 grid gap-5 sm:grid-cols-2">
              <div class="rounded-xl border border-line bg-surface p-4">
                <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Bank details</p>
                <pre class="mt-2 font-sans text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ commerce.bankDetails || 'Please contact us for bank details.' }}</pre>
              </div>
              <div class="space-y-3 text-sm">
                <div class="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                  <span class="text-muted">Amount to transfer</span>
                  <span class="font-bold text-ink">{{ money(order.total) }}</span>
                </div>
                <div class="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                  <span class="text-muted">Transfer reference</span>
                  <span class="font-mono font-semibold text-ink">{{ order.order_number }}</span>
                </div>
                <p class="text-xs leading-relaxed text-muted">
                  Use your order number as the narration/reference. Then send your payment receipt to
                  <a v-if="site.email" :href="`mailto:${site.email}?subject=${encodeURIComponent(`Payment receipt for order ${order.order_number}`)}`" class="font-semibold text-brand hover:underline">{{ site.email }}</a>
                  or on WhatsApp so we can confirm quickly.
                </p>
              </div>
            </div>
          </div>

          <div v-else-if="showPickupPayment" class="card flex items-start gap-4 p-6 sm:p-7">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600"><DynamicIcon name="HandCoins" :size="19" /></span>
            <div>
              <h3 class="text-base font-semibold text-ink">Pay on pickup</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
                Please pay <strong class="text-ink">{{ money(order.total) }}</strong> when you collect your order at our store. We will contact you when your order is ready.
              </p>
              <p v-if="site.address" class="mt-2 text-[13px] text-muted">{{ site.address }}</p>
            </div>
          </div>

          <div v-else-if="order.payment_status === 'paid'" class="card flex items-start gap-4 p-6 sm:p-7">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-600"><DynamicIcon name="BadgeCheck" :size="19" /></span>
            <div>
              <h3 class="text-base font-semibold text-ink">Payment received</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
                {{ money(order.total) }} paid{{ order.paid_at ? ` on ${formatDateTime(order.paid_at)}` : '' }} via {{ PAYMENT_METHOD_LABELS[order.payment_method] }}.
                <span v-if="order.payment_reference" class="block text-xs text-muted">Reference: <span class="font-mono">{{ order.payment_reference }}</span></span>
              </p>
            </div>
          </div>

          <div v-else-if="order.payment_method === 'paystack'" class="card flex items-start gap-4 p-6 sm:p-7">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><DynamicIcon name="CreditCard" :size="19" /></span>
            <div>
              <h3 class="text-base font-semibold text-ink">Card payment not completed</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
                This order has not been paid for yet. If you were charged, please contact us with your order number and payment reference. Otherwise, you can
                <NuxtLink to="/cart" class="font-semibold text-brand hover:underline">return to your cart</NuxtLink>
                or contact us to complete payment.
              </p>
            </div>
          </div>
        </div>

        <!-- Sidebar -->
        <aside class="space-y-5">
          <div class="card p-6">
            <h3 class="text-base font-semibold text-ink">Order information</h3>
            <dl class="mt-4 space-y-3.5 text-sm">
              <div>
                <dt class="text-xs font-medium tracking-wide text-slate-500 uppercase">Customer</dt>
                <dd class="mt-0.5 font-medium text-ink">{{ order.customer_name }}</dd>
                <dd class="text-[13px] break-all text-muted">{{ order.email }}</dd>
                <dd class="text-[13px] text-muted">{{ order.phone }}</dd>
              </div>
              <div class="border-t border-line pt-3.5">
                <dt class="text-xs font-medium tracking-wide text-slate-500 uppercase">Fulfilment</dt>
                <dd class="mt-0.5 font-medium text-ink">{{ order.fulfilment_method === 'delivery' ? 'Delivery' : 'Store pickup' }}</dd>
                <dd v-if="order.fulfilment_method === 'delivery'" class="mt-0.5 text-[13px] leading-relaxed text-muted">
                  {{ order.address }}<template v-if="order.city">, {{ order.city }}</template><template v-if="order.state">, {{ order.state }}</template>
                </dd>
                <dd v-else-if="site.address" class="mt-0.5 text-[13px] leading-relaxed text-muted">{{ site.address }}</dd>
              </div>
              <div class="border-t border-line pt-3.5">
                <dt class="text-xs font-medium tracking-wide text-slate-500 uppercase">Payment method</dt>
                <dd class="mt-0.5 font-medium text-ink">{{ PAYMENT_METHOD_LABELS[order.payment_method] }}</dd>
              </div>
              <div v-if="order.notes" class="border-t border-line pt-3.5">
                <dt class="text-xs font-medium tracking-wide text-slate-500 uppercase">Your notes</dt>
                <dd class="mt-0.5 text-[13px] leading-relaxed whitespace-pre-line text-muted">{{ order.notes }}</dd>
              </div>
            </dl>
          </div>

          <div class="rounded-2xl bg-ink p-6 text-white">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-cyan-300"><DynamicIcon name="Headset" :size="19" /></span>
            <h3 class="mt-4 text-base font-semibold text-white">Questions about this order?</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-300">Mention your order number <span class="font-mono font-semibold text-white">{{ order.order_number }}</span> and our team will assist you right away.</p>
            <div class="mt-4 space-y-2">
              <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-white btn-sm w-full">
                <DynamicIcon name="MessageCircle" :size="15" /> Chat on WhatsApp
              </a>
              <a v-if="site.phone" :href="telLink(site.phone)" class="btn btn-outline-light btn-sm w-full">
                <DynamicIcon name="Phone" :size="15" /> {{ site.phone }}
              </a>
              <NuxtLink to="/contact" class="btn btn-outline-light btn-sm w-full">
                <DynamicIcon name="MessageSquare" :size="15" /> Send a message
              </NuxtLink>
            </div>
          </div>

          <p class="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted">
            <DynamicIcon name="Lock" :size="14" class="mt-0.5 shrink-0" />
            <span>This page uses a private key in the link. Do not share the full link publicly — anyone with it can view your order details.</span>
          </p>
        </aside>
      </div>
    </section>
  </div>
</template>
