<script setup lang="ts">
const cart = useCart()
const { commerce, money } = useSite()
const { success, error, info } = useToast()

const confirmClear = ref(false)
const refreshing = ref(false)

onMounted(async () => {
  refreshing.value = true
  try {
    await cart.refreshStock()
    // Clamp quantities to what is currently purchasable
    for (const line of cart.items.value) {
      const max = maxQuantityFor(line)
      if (max > 0 && line.quantity > max) line.quantity = max
    }
  } finally {
    refreshing.value = false
  }
})

const lineMax = (line: (typeof cart.items.value)[number]) => maxQuantityFor(line)
const lineOut = (line: (typeof cart.items.value)[number]) => lineMax(line) <= 0

const deliveryEstimate = computed(() => {
  if (!commerce.value.deliveryEnabled) return 0
  const threshold = Number(commerce.value.freeShippingThreshold) || 0
  const fee = Math.max(0, Math.round(Number(commerce.value.shippingFee) || 0))
  return threshold > 0 && cart.subtotal.value >= threshold ? 0 : fee
})
const deliveryIsFree = computed(() => commerce.value.deliveryEnabled && deliveryEstimate.value === 0 && cart.subtotal.value > 0)
const estimatedTotal = computed(() => cart.subtotal.value + (commerce.value.deliveryEnabled ? deliveryEstimate.value : 0))

const hasBlockingLine = computed(() => cart.items.value.some((l) => lineOut(l)))

function changeQty(productId: string, next: number) {
  const line = cart.find(productId)
  if (!line) return
  const max = lineMax(line)
  if (max <= 0) return
  if (next > max) {
    info('Stock limit reached', `Only ${max} unit${max === 1 ? '' : 's'} of ${line.name} available.`)
    cart.setQuantity(productId, max)
    return
  }
  cart.setQuantity(productId, next)
}

function removeLine(productId: string, name: string) {
  cart.remove(productId)
  success('Removed from cart', `${name} was removed from your cart.`)
}

function clearCart() {
  cart.clear()
  confirmClear.value = false
  success('Cart cleared', 'All items were removed from your cart.')
}

function onCheckoutClick(e: Event) {
  if (hasBlockingLine.value) {
    e.preventDefault()
    error('Update your cart', 'Remove or replace out-of-stock items before checking out.')
  }
}

useSeoMeta({
  title: 'Your cart',
  description: 'Review the products in your cart before checking out.',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Shopping cart"
      title="Your cart"
      description="Review your items, adjust quantities and proceed to checkout when you are ready."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Cart' }]"
      size="sm"
    />

    <section class="container-x py-10 lg:py-14">
      <ClientOnly>
        <template #fallback>
          <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div class="space-y-4">
              <div v-for="i in 2" :key="i" class="card flex gap-4 p-4">
                <div class="skeleton h-24 w-24 shrink-0" />
                <div class="flex-1 space-y-2.5 py-1">
                  <div class="skeleton h-3 w-1/4" />
                  <div class="skeleton h-4 w-3/4" />
                  <div class="skeleton h-4 w-1/3" />
                </div>
              </div>
            </div>
            <div class="card space-y-3 p-6">
              <div class="skeleton h-5 w-1/2" />
              <div class="skeleton h-4 w-full" />
              <div class="skeleton h-4 w-5/6" />
              <div class="skeleton h-11 w-full" />
            </div>
          </div>
        </template>

        <!-- Empty -->
        <div v-if="cart.isEmpty.value" class="rounded-2xl border border-line bg-white shadow-card">
          <EmptyState
            icon="ShoppingCart"
            title="Your cart is empty"
            text="Looks like you have not added anything yet. Explore our catalogue to find the right laptop, accessory or printer."
          >
            <div class="flex flex-wrap justify-center gap-2.5">
              <NuxtLink to="/shop" class="btn btn-primary"><DynamicIcon name="ShoppingBag" :size="16" /> Start shopping</NuxtLink>
              <NuxtLink to="/wishlist" class="btn btn-outline"><DynamicIcon name="Heart" :size="16" /> View saved items</NuxtLink>
            </div>
          </EmptyState>
        </div>

        <!-- Cart -->
        <div v-else class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div>
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p class="text-sm text-muted">
                <span class="font-semibold text-ink">{{ cart.count.value }}</span> item{{ cart.count.value === 1 ? '' : 's' }} in your cart
                <span v-if="refreshing" class="ml-2 inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <DynamicIcon name="LoaderCircle" :size="13" class="animate-spin" /> Updating prices…
                </span>
              </p>
              <div class="flex items-center gap-2">
                <NuxtLink to="/shop" class="btn btn-ghost btn-sm"><DynamicIcon name="ArrowLeft" :size="15" /> Continue shopping</NuxtLink>
                <button type="button" class="btn btn-ghost btn-sm text-slate-500 hover:text-danger" @click="confirmClear = true">
                  <DynamicIcon name="Trash2" :size="15" /> Clear cart
                </button>
              </div>
            </div>

            <ul class="space-y-4">
              <li
                v-for="line in cart.items.value"
                :key="line.product_id"
                class="card p-4 transition hover:shadow-lift sm:p-5"
                :class="lineOut(line) ? 'opacity-80' : ''"
              >
                <div class="flex gap-4">
                  <NuxtLink :to="`/products/${line.slug}`" class="relative block h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-surface sm:h-28 sm:w-28">
                    <img :src="resolveImage(line.image)" :alt="line.name" class="h-full w-full object-cover" loading="lazy" />
                    <span v-if="lineOut(line)" class="absolute inset-0 grid place-items-center bg-ink/70 text-center text-[11px] font-semibold text-white">
                      Out of stock
                    </span>
                  </NuxtLink>

                  <div class="flex min-w-0 flex-1 flex-col">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p v-if="line.brand_name" class="text-[11px] font-semibold tracking-wide text-brand uppercase">{{ line.brand_name }}</p>
                        <NuxtLink :to="`/products/${line.slug}`" class="mt-0.5 block text-sm font-semibold text-ink transition-colors hover:text-brand sm:text-[15px]">
                          {{ line.name }}
                        </NuxtLink>
                        <p class="mt-1 text-xs text-muted">SKU: {{ line.sku }}</p>
                      </div>
                      <button
                        type="button"
                        class="btn-icon !h-8 !w-8 shrink-0 text-slate-400 hover:!bg-red-50 hover:!text-danger"
                        :aria-label="`Remove ${line.name} from cart`"
                        @click="removeLine(line.product_id, line.name)"
                      >
                        <DynamicIcon name="Trash2" :size="16" />
                      </button>
                    </div>

                    <div class="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                      <div>
                        <div class="inline-flex items-center rounded-xl border border-line bg-white">
                          <button
                            type="button"
                            class="grid h-9 w-9 place-items-center text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
                            :aria-label="`Decrease quantity of ${line.name}`"
                            :disabled="line.quantity <= 1 || lineOut(line)"
                            @click="changeQty(line.product_id, line.quantity - 1)"
                          >
                            <DynamicIcon name="Minus" :size="15" />
                          </button>
                          <span class="w-9 text-center text-sm font-semibold text-ink" aria-live="polite">{{ line.quantity }}</span>
                          <button
                            type="button"
                            class="grid h-9 w-9 place-items-center text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
                            :aria-label="`Increase quantity of ${line.name}`"
                            :disabled="line.quantity >= lineMax(line) || lineOut(line)"
                            @click="changeQty(line.product_id, line.quantity + 1)"
                          >
                            <DynamicIcon name="Plus" :size="15" />
                          </button>
                        </div>
                        <p v-if="lineOut(line)" class="mt-1.5 text-xs font-medium text-danger">No longer available — please remove this item.</p>
                        <p v-else-if="lineMax(line) <= 5" class="mt-1.5 text-xs font-medium text-amber-600">Only {{ lineMax(line) }} left in stock</p>
                      </div>

                      <div class="text-right">
                        <p class="text-base font-semibold text-ink sm:text-lg">{{ money(line.price * line.quantity) }}</p>
                        <p v-if="line.previous_price && line.previous_price > line.price" class="text-xs text-slate-400">
                          <span class="line-through">{{ money(line.previous_price * line.quantity) }}</span>
                          <span class="ml-1 text-green-600">Save {{ money((line.previous_price - line.price) * line.quantity) }}</span>
                        </p>
                        <p v-else class="text-xs text-muted">{{ money(line.price) }} each</p>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            </ul>

            <div v-if="commerce.deliveryEnabled && commerce.deliveryInfo" class="mt-5 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-slate-600">
              <DynamicIcon name="Truck" :size="17" class="mt-0.5 shrink-0 text-brand" />
              <span>{{ commerce.deliveryInfo }}</span>
            </div>
          </div>

          <!-- Summary -->
          <aside class="lg:sticky lg:top-24">
            <div class="card p-6">
              <h2 class="text-lg font-semibold text-ink">Order summary</h2>

              <dl class="mt-5 space-y-3 text-sm">
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">Subtotal</dt>
                  <dd class="font-semibold text-ink">{{ money(cart.subtotal.value) }}</dd>
                </div>
                <div v-if="cart.savings.value > 0" class="flex items-center justify-between gap-3">
                  <dt class="text-muted">You save</dt>
                  <dd class="font-semibold text-green-600">− {{ money(cart.savings.value) }}</dd>
                </div>
                <div v-if="commerce.deliveryEnabled" class="flex items-center justify-between gap-3">
                  <dt class="text-muted">Delivery <span class="block text-[11px] text-slate-400">if you choose delivery</span></dt>
                  <dd class="text-right font-semibold" :class="deliveryIsFree ? 'text-green-600' : 'text-ink'">
                    {{ deliveryIsFree ? 'Free' : money(deliveryEstimate) }}
                  </dd>
                </div>
                <div v-else class="flex items-center justify-between gap-3">
                  <dt class="text-muted">Fulfilment</dt>
                  <dd class="font-semibold text-ink">Store pickup</dd>
                </div>
              </dl>

              <div class="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                <span class="text-sm font-semibold text-ink">Estimated total</span>
                <span class="text-xl font-bold tracking-tight text-ink">{{ money(estimatedTotal) }}</span>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-muted">
                {{ commerce.deliveryEnabled ? 'Delivery is confirmed at checkout based on your chosen fulfilment method.' : 'Pay online or on pickup — final totals are confirmed at checkout.' }}
              </p>

              <div v-if="commerce.checkoutEnabled" class="mt-5 space-y-2.5">
                <NuxtLink to="/checkout" class="btn btn-primary btn-lg w-full" :class="hasBlockingLine ? 'pointer-events-none opacity-50' : ''" @click="onCheckoutClick">
                  <DynamicIcon name="Lock" :size="16" /> Proceed to checkout
                </NuxtLink>
                <NuxtLink to="/quote" class="btn btn-outline w-full">
                  <DynamicIcon name="FileText" :size="16" /> Request a quote instead
                </NuxtLink>
              </div>
              <div v-else class="mt-5 space-y-2.5">
                <div class="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-800">
                  Online checkout is temporarily unavailable. Send us your cart as a quote request and our team will assist you.
                </div>
                <NuxtLink to="/quote" class="btn btn-primary w-full">
                  <DynamicIcon name="FileText" :size="16" /> Request a quote
                </NuxtLink>
              </div>

              <ul class="mt-5 space-y-2 border-t border-line pt-4 text-xs text-muted">
                <li class="flex items-center gap-2"><DynamicIcon name="ShieldCheck" :size="14" class="text-green-600" /> Prices and stock are re-verified when you order</li>
                <li class="flex items-center gap-2"><DynamicIcon name="BadgeCheck" :size="14" class="text-brand" /> Warranty and condition are shown on every product page</li>
                <li class="flex items-center gap-2"><DynamicIcon name="Package" :size="14" class="text-slate-500" /> Pickup available during business hours</li>
              </ul>
            </div>

            <div class="mt-4 rounded-2xl bg-surface p-4 text-center text-xs leading-relaxed text-muted ring-1 ring-line">
              Need help with your order? <NuxtLink to="/contact" class="font-semibold text-brand hover:underline">Contact our team</NuxtLink>
            </div>
          </aside>
        </div>
      </ClientOnly>
    </section>

    <ConfirmDialog
      v-model="confirmClear"
      title="Clear your cart?"
      message="This removes every item from your cart. This action cannot be undone."
      confirm-label="Clear cart"
      cancel-label="Keep items"
      icon="Trash2"
      @confirm="clearCart"
    />
  </div>
</template>
