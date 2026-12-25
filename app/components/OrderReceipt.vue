<script setup lang="ts">
import type { Order } from '~~/shared/types'

const props = defineProps<{
  order: Order
}>()

const { site, commerce } = useSite()
const symbol = computed(() => commerce.value.symbol || '₦')

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: 'Unpaid',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded'
}

const items = computed(() => props.order.items ?? [])
const itemCount = computed(() => items.value.reduce((sum, i) => sum + i.quantity, 0))
</script>

<template>
  <div class="print-area mx-auto max-w-2xl bg-white p-6 text-ink sm:p-8">
    <!-- Header -->
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
      <div>
        <p class="text-xl font-bold tracking-[-0.03em] text-ink">{{ site.businessName }}</p>
        <p v-if="site.tagline" class="mt-0.5 text-xs text-slate-500">{{ site.tagline }}</p>
        <div class="mt-2 space-y-0.5 text-xs text-slate-600">
          <p v-if="site.address">{{ site.address }}</p>
          <p v-if="site.phone">{{ site.phone }}</p>
          <p v-if="site.email">{{ site.email }}</p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Sales receipt</p>
        <p class="mt-1 font-mono text-lg font-bold text-ink">{{ order.order_number }}</p>
        <p class="mt-1 text-xs text-slate-600">Issued {{ formatDate(order.created_at) }}</p>
        <span class="mt-2 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold" :class="order.payment_status === 'paid' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'">
          {{ PAYMENT_LABELS[order.payment_status] || order.payment_status }}
        </span>
      </div>
    </div>

    <!-- Customer & fulfilment -->
    <div class="grid gap-5 border-b border-slate-200 py-5 text-xs sm:grid-cols-2">
      <div>
        <p class="font-semibold tracking-wide text-slate-500 uppercase">Billed to</p>
        <p class="mt-1.5 text-sm font-semibold text-ink">{{ order.customer_name }}</p>
        <p class="mt-0.5 text-slate-600">{{ order.email }}</p>
        <p v-if="order.phone" class="text-slate-600">{{ order.phone }}</p>
      </div>
      <div>
        <p class="font-semibold tracking-wide text-slate-500 uppercase">Fulfilment</p>
        <p class="mt-1.5 text-sm font-semibold text-ink">{{ order.fulfilment_method === 'delivery' ? 'Delivery' : 'Pickup' }}</p>
        <template v-if="order.fulfilment_method === 'delivery'">
          <p v-if="order.address" class="mt-0.5 text-slate-600">{{ order.address }}</p>
          <p v-if="order.city || order.state" class="text-slate-600">{{ [order.city, order.state].filter(Boolean).join(', ') }}</p>
        </template>
        <p class="mt-1 text-slate-600">Payment: {{ PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method }}</p>
        <p v-if="order.paid_at" class="text-slate-600">Paid {{ formatDate(order.paid_at) }}</p>
        <p v-if="order.payment_reference" class="mt-0.5 font-mono text-[10px] break-all text-slate-500">Ref: {{ order.payment_reference }}</p>
      </div>
    </div>

    <!-- Items -->
    <table class="mt-5 w-full text-left text-sm">
      <thead>
        <tr class="border-b border-slate-200 text-[11px] tracking-wide text-slate-500 uppercase">
          <th class="py-2 font-semibold">Item</th>
          <th class="py-2 text-center font-semibold">Qty</th>
          <th class="py-2 text-right font-semibold">Unit price</th>
          <th class="py-2 text-right font-semibold">Amount</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        <tr v-for="(it, idx) in items" :key="it.id || idx">
          <td class="py-2.5 pr-3">
            <p class="font-medium text-ink">{{ it.name }}</p>
            <p v-if="it.sku" class="mt-0.5 font-mono text-[10px] text-slate-500">{{ it.sku }}</p>
          </td>
          <td class="py-2.5 text-center tabular-nums">{{ it.quantity }}</td>
          <td class="py-2.5 text-right whitespace-nowrap tabular-nums">{{ formatMoney(it.price, symbol) }}</td>
          <td class="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{{ formatMoney(it.line_total ?? it.price * it.quantity, symbol) }}</td>
        </tr>
        <tr v-if="!items.length">
          <td colspan="4" class="py-4 text-center text-xs text-slate-500">No line items were recorded for this order.</td>
        </tr>
      </tbody>
    </table>

    <!-- Totals -->
    <div class="mt-4 flex justify-end border-t border-slate-200 pt-4">
      <dl class="w-full max-w-xs space-y-1.5 text-sm">
        <div class="flex justify-between text-slate-600">
          <dt>Subtotal ({{ itemCount }} item{{ itemCount === 1 ? '' : 's' }})</dt>
          <dd class="tabular-nums">{{ formatMoney(order.subtotal, symbol) }}</dd>
        </div>
        <div class="flex justify-between text-slate-600">
          <dt>Delivery</dt>
          <dd class="tabular-nums">{{ order.shipping_fee > 0 ? formatMoney(order.shipping_fee, symbol) : 'Free' }}</dd>
        </div>
        <div class="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold text-ink">
          <dt>Total</dt>
          <dd class="tabular-nums">{{ formatMoney(order.total, symbol) }}</dd>
        </div>
        <div class="flex justify-between text-xs text-slate-500">
          <dt>Amount {{ order.payment_status === 'paid' ? 'paid' : 'due' }}</dt>
          <dd class="tabular-nums">{{ formatMoney(order.payment_status === 'paid' ? order.total : 0, symbol) }}</dd>
        </div>
      </dl>
    </div>

    <div v-if="order.notes" class="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
      <p class="font-semibold text-slate-700">Customer notes</p>
      <p class="mt-1 whitespace-pre-line">{{ order.notes }}</p>
    </div>

    <p class="mt-6 border-t border-slate-200 pt-4 text-center text-[11px] text-slate-500">
      Thank you for shopping with {{ site.businessName }}. Please keep this receipt for your records and warranty claims.
    </p>
  </div>
</template>
