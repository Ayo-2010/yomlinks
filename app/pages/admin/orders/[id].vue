<script setup lang="ts">
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus
} from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'orders:manage' })

const route = useRoute()
const toast = useToast()
const id = computed(() => String(route.params.id || ''))

const { data, error, refresh } = await useAsyncData(`admin-order-${id.value}`, () => adminFetch<{ order: Order }>(`/api/admin/orders/${id.value}`), {
  watch: [id]
})

const order = computed<Order | null>(() => data.value?.order ?? null)

const notFoundError = computed(() => {
  const e = error.value as { statusCode?: number; status?: number; data?: { statusCode?: number } } | null
  if (!e) return false
  return (e.statusCode ?? e.status ?? e.data?.statusCode) === 404
})

useHead(() => ({
  title: order.value ? `Order ${order.value.order_number} — Yomlinks Admin` : 'Order — Yomlinks Admin'
}))

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded'
}

const PAYMENT_HINTS: Record<PaymentStatus, string> = {
  unpaid: 'No payment has been confirmed yet.',
  paid: 'Payment confirmed in full.',
  failed: 'The payment attempt did not succeed.',
  refunded: 'The customer has been refunded.'
}

/* ---------- Update form ---------- */
const form = reactive({
  status: 'pending' as OrderStatus,
  payment_status: 'unpaid' as PaymentStatus,
  admin_notes: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)

function hydrate(o: Order) {
  form.status = o.status
  form.payment_status = o.payment_status
  form.admin_notes = o.admin_notes || ''
  errors.value = {}
  formError.value = ''
}

watch(
  order,
  (o) => {
    if (o) hydrate(o)
  },
  { immediate: true }
)

const isCancelled = computed(() => order.value?.status === 'cancelled')
const paidLocked = computed(() => !!order.value && order.value.status === 'cancelled' && order.value.payment_status !== 'paid')

const hasChanges = computed(() => {
  const o = order.value
  if (!o) return false
  return (
    form.status !== o.status ||
    form.payment_status !== o.payment_status ||
    (form.admin_notes || '').trim() !== (o.admin_notes || '')
  )
})

const willCancel = computed(() => !!order.value && form.status === 'cancelled' && order.value.status !== 'cancelled')
const willMarkPaid = computed(() => !!order.value && form.payment_status === 'paid' && order.value.payment_status !== 'paid')
const willUnpay = computed(
  () => !!order.value && order.value.payment_status === 'paid' && (form.payment_status === 'unpaid' || form.payment_status === 'refunded')
)
const willAutoConfirm = computed(() => willMarkPaid.value && !!order.value && order.value.status === 'pending' && form.status === 'pending')

const items = computed(() => order.value?.items ?? [])
const payments = computed(() => order.value?.payments ?? [])
const itemCount = computed(() => items.value.reduce((sum, i) => sum + i.quantity, 0))

async function save() {
  const o = order.value
  if (!o || saving.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  if (!hasChanges.value) {
    toast.info('Nothing to save', 'Change the status, payment or notes before saving.')
    return
  }
  if (form.status === 'cancelled' && o.status !== 'cancelled' && form.payment_status === 'paid' && o.payment_status !== 'paid') {
    fields.payment_status = 'A cancelled order cannot be marked as paid at the same time. Set payment to unpaid or keep the order active.'
  }
  if (!ORDER_STATUSES.includes(form.status)) fields.status = 'Invalid order status.'
  if (!PAYMENT_STATUSES.includes(form.payment_status)) fields.payment_status = 'Invalid payment status.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  saving.value = true
  try {
    const res = await adminFetch<{ ok: boolean; order: Order; message: string }>(`/api/admin/orders/${o.id}`, {
      method: 'PUT',
      body: { status: form.status, payment_status: form.payment_status, admin_notes: form.admin_notes.trim() }
    })
    toast.success('Order updated', res.message || 'The order was saved.')
    if (res.order) {
      data.value = { order: res.order }
      hydrate(res.order)
    }
    await refresh()
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}

function resetForm() {
  if (order.value) hydrate(order.value)
}

/* ---------- Receipt ---------- */
const receiptOpen = ref(false)
const receiptBody = ref<HTMLElement | null>(null)
const printing = ref(false)

/**
 * Opens a clean print window containing only the rendered receipt, with the app's styles copied in
 * so the printed copy matches the on-screen preview exactly.
 */
function printReceipt() {
  if (!import.meta.client || !order.value) return
  const receiptEl = receiptBody.value?.querySelector('.print-area') as HTMLElement | null
  if (!receiptEl) {
    toast.error('Receipt not ready', 'Close the preview and try again.')
    return
  }
  const win = window.open('', '_blank', 'width=880,height=960')
  if (!win) {
    toast.error('Pop-up blocked', 'Allow pop-ups for this site to print, or use Ctrl+P after opening the receipt.')
    return
  }
  printing.value = true
  try {
    const head = Array.from(document.head.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((node) => node.outerHTML)
      .join('\n')
    const extra = `
      <style>
        html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @media print {
          @page { margin: 12mm; }
          body * { visibility: visible !important; }
          .print-area { position: static !important; inset: auto !important; width: auto !important; box-shadow: none !important; border: 0 !important; max-width: none !important; padding: 0 !important; }
        }
        @media screen { body { padding: 24px; } }
      </style>`
    win.document.open()
    win.document.write(
      `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>Receipt ${order.value.order_number}</title>${head}${extra}</head><body>${receiptEl.outerHTML}</body></html>`
    )
    win.document.close()
    const go = () => {
      try {
        win.focus()
        win.print()
      } catch {
        /* ignore */
      }
      printing.value = false
    }
    // Give copied stylesheets a moment to apply before opening the print dialog.
    if (win.document.readyState === 'complete') window.setTimeout(go, 350)
    else win.addEventListener('load', () => window.setTimeout(go, 350), { once: true })
    window.setTimeout(() => {
      if (printing.value) go()
    }, 1200)
  } catch {
    printing.value = false
    toast.error('Could not open the print view', 'Use Ctrl+P from the receipt preview instead.')
  }
}

/* ---------- Helpers ---------- */
function paymentBadge(status: string): string {
  switch (status) {
    case 'success':
      return 'badge-green'
    case 'failed':
      return 'badge-red'
    case 'refunded':
      return 'badge-violet'
    default:
      return 'badge-amber'
  }
}

function providerLabel(provider: string): string {
  switch (provider) {
    case 'paystack':
      return 'Paystack'
    case 'manual':
      return 'Manual entry'
    default:
      return provider.replace(/_/g, ' ')
  }
}

const waMessage = computed(() => {
  const o = order.value
  if (!o) return ''
  return `Hello ${(o.customer_name || '').split(' ')[0]}, this is a message about your order ${o.order_number}.`
})
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Sales"
      :title="order ? `Order ${order.order_number}` : 'Order'"
      :description="order ? `Placed ${formatDateTime(order.created_at)} · last updated ${timeAgo(order.updated_at)}` : 'Review payment, fulfil the order and keep internal notes.'"
    >
      <template #meta>
        <div v-if="order" class="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span class="badge" :class="orderStatusBadge(order.status)">{{ ORDER_STATUS_LABELS[order.status] || order.status }}</span>
          <span class="badge" :class="paymentStatusBadge(order.payment_status)">{{ PAYMENT_LABELS[order.payment_status] || order.payment_status }}</span>
          <span class="badge badge-slate">{{ formatMoney(order.total) }}</span>
        </div>
      </template>
      <template #actions>
        <NuxtLink to="/admin/orders" class="btn btn-outline btn-sm">
          <DynamicIcon name="ArrowLeft" :size="15" /> All orders
        </NuxtLink>
        <button v-if="order" type="button" class="btn btn-outline btn-sm" @click="receiptOpen = true">
          <DynamicIcon name="Receipt" :size="15" /> Receipt
        </button>
        <button type="button" class="btn btn-outline btn-sm" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" /> Refresh
        </button>
      </template>
    </AdminPageHeader>

    <!-- Load error -->
    <div v-if="error && !order" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl" :class="notFoundError ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'">
        <DynamicIcon :name="notFoundError ? 'ShoppingCart' : 'AlertCircle'" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">{{ notFoundError ? 'This order no longer exists' : "We couldn't load this order" }}</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">
        {{ notFoundError ? 'It may have been removed. Go back to the orders list to find other orders.' : apiError(error).message }}
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-2.5">
        <NuxtLink to="/admin/orders" class="btn btn-primary"><DynamicIcon name="ArrowLeft" :size="16" /> Back to orders</NuxtLink>
        <button v-if="!notFoundError" type="button" class="btn btn-outline" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
      </div>
    </div>

    <!-- Skeleton -->
    <div v-else-if="!order" class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
      <div class="space-y-5">
        <div class="admin-card h-72 animate-pulse" />
        <div class="admin-card h-56 animate-pulse" />
      </div>
      <div class="admin-card h-[540px] animate-pulse" />
    </div>

    <!-- Content -->
    <div v-else class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
      <!-- Left column -->
      <div class="space-y-5">
        <!-- Items -->
        <section class="admin-card overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
            <div>
              <p class="eyebrow !text-[10px]">Items</p>
              <h3 class="mt-0.5 text-base font-semibold text-ink">{{ itemCount }} item{{ itemCount === 1 ? '' : 's' }} in this order</h3>
            </div>
            <span class="text-xs text-slate-500">Ordered {{ formatDate(order.created_at) }}</span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[560px]">
              <thead class="border-b border-line bg-surface">
                <tr>
                  <th class="admin-th">Product</th>
                  <th class="admin-th text-center">Qty</th>
                  <th class="admin-th text-right">Unit price</th>
                  <th class="admin-th text-right">Line total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-for="(it, idx) in items" :key="it.id || idx">
                  <td class="admin-td">
                    <div class="flex items-center gap-3">
                      <img :src="resolveImage(it.image_url)" alt="" class="h-11 w-11 shrink-0 rounded-lg border border-line bg-slate-50 object-cover" />
                      <div class="min-w-0">
                        <p class="font-semibold text-ink">{{ it.name }}</p>
                        <p class="mt-0.5 font-mono text-[11px] text-slate-500">{{ it.sku || 'No SKU' }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="admin-td text-center font-medium tabular-nums">{{ it.quantity }}</td>
                  <td class="admin-td text-right whitespace-nowrap tabular-nums">{{ formatMoney(it.price) }}</td>
                  <td class="admin-td text-right font-semibold whitespace-nowrap tabular-nums">{{ formatMoney(it.line_total ?? it.price * it.quantity) }}</td>
                </tr>
                <tr v-if="!items.length">
                  <td colspan="4" class="px-5 py-8 text-center text-sm text-muted">No line items were recorded for this order.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Totals -->
          <dl class="space-y-1.5 border-t border-line bg-surface px-5 py-4 text-sm">
            <div class="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd class="tabular-nums">{{ formatMoney(order.subtotal) }}</dd>
            </div>
            <div class="flex justify-between text-slate-600">
              <dt>Delivery ({{ order.fulfilment_method === 'delivery' ? 'courier' : 'pickup' }})</dt>
              <dd class="tabular-nums">{{ order.shipping_fee > 0 ? formatMoney(order.shipping_fee) : 'Free' }}</dd>
            </div>
            <div class="flex justify-between border-t border-line pt-2 text-base font-semibold text-ink">
              <dt>Total</dt>
              <dd class="tabular-nums">{{ formatMoney(order.total) }}</dd>
            </div>
          </dl>
        </section>

        <!-- Customer & fulfilment -->
        <section class="admin-card p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="eyebrow !text-[10px]">Customer</p>
              <h3 class="mt-1 text-lg font-semibold tracking-[-0.02em] text-ink">{{ order.customer_name }}</h3>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <a v-if="order.phone" :href="telLink(order.phone)" class="btn btn-outline btn-sm"><DynamicIcon name="Phone" :size="14" /> Call</a>
              <a :href="`mailto:${order.email}?subject=${encodeURIComponent('Your order ' + order.order_number)}`" class="btn btn-outline btn-sm"><DynamicIcon name="Mail" :size="14" /> Email</a>
              <a
                v-if="order.phone"
                :href="whatsappLink(order.phone, waMessage)"
                target="_blank"
                rel="noopener"
                class="btn btn-outline btn-sm text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50"
              >
                <DynamicIcon name="MessageCircle" :size="14" /> WhatsApp
              </a>
            </div>
          </div>

          <div class="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Contact</p>
              <dl class="mt-2 space-y-1.5 text-sm">
                <div class="flex items-start gap-2">
                  <DynamicIcon name="Mail" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                  <dd class="break-all text-slate-700">{{ order.email }}</dd>
                </div>
                <div v-if="order.phone" class="flex items-start gap-2">
                  <DynamicIcon name="Phone" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                  <dd class="text-slate-700">{{ order.phone }}</dd>
                </div>
              </dl>
            </div>
            <div>
              <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {{ order.fulfilment_method === 'delivery' ? 'Delivery address' : 'Pickup' }}
              </p>
              <template v-if="order.fulfilment_method === 'delivery'">
                <div class="mt-2 flex items-start gap-2 text-sm text-slate-700">
                  <DynamicIcon name="MapPin" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                  <p class="leading-relaxed">
                    {{ order.address || 'No street address provided' }}<template v-if="order.city || order.state"><br />{{ [order.city, order.state].filter(Boolean).join(', ') }}</template>
                  </p>
                </div>
              </template>
              <template v-else>
                <div class="mt-2 flex items-start gap-2 text-sm text-slate-700">
                  <DynamicIcon name="Store" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                  <p class="leading-relaxed">Customer will collect in store. Contact them to arrange a pickup time.</p>
                </div>
              </template>
            </div>
          </div>

          <div v-if="order.notes" class="mt-4 rounded-xl border border-line bg-surface p-3.5">
            <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Customer notes</p>
            <p class="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{{ order.notes }}</p>
          </div>
        </section>

        <!-- Payments -->
        <section class="admin-card p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="eyebrow !text-[10px]">Payments</p>
              <h3 class="mt-0.5 text-base font-semibold text-ink">Payment records</h3>
            </div>
            <span class="badge" :class="paymentStatusBadge(order.payment_status)">{{ PAYMENT_LABELS[order.payment_status] || order.payment_status }}</span>
          </div>

          <div class="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <p class="text-slate-600">
              Method: <span class="font-medium text-ink">{{ PAYMENT_METHOD_LABELS[order.payment_method as PaymentMethod] || order.payment_method }}</span>
            </p>
            <p v-if="order.paid_at" class="text-slate-600">Paid on: <span class="font-medium text-ink">{{ formatDateTime(order.paid_at) }}</span></p>
            <p v-if="order.payment_reference" class="text-slate-600 sm:col-span-2">
              Reference: <span class="font-mono text-xs break-all text-ink">{{ order.payment_reference }}</span>
            </p>
          </div>

          <ul v-if="payments.length" class="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li v-for="p in payments" :key="p.id" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 bg-white px-3.5 py-3">
              <div class="min-w-0">
                <p class="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
                  {{ providerLabel(p.provider) }}
                  <span class="badge" :class="paymentBadge(p.status)">{{ p.status }}</span>
                </p>
                <p class="mt-0.5 font-mono text-[11px] break-all text-slate-500">{{ p.reference }}</p>
                <p class="mt-0.5 text-[11px] text-slate-400">
                  Logged {{ formatDateTime(p.created_at) }}<template v-if="p.verified_at"> · verified {{ formatDateTime(p.verified_at) }}</template>
                </p>
              </div>
              <p class="text-sm font-semibold text-ink tabular-nums">{{ formatMoney(p.amount) }}</p>
            </li>
          </ul>
          <p v-else class="mt-4 rounded-xl border border-dashed border-line bg-surface px-4 py-5 text-center text-[13px] text-muted">
            No payment records yet. Marking this order as paid will create a manual payment record.
          </p>
        </section>
      </div>

      <!-- Right column: update form -->
      <div class="space-y-5 xl:sticky xl:top-24">
        <form class="admin-card p-5" novalidate @submit.prevent="save">
          <p class="eyebrow !text-[10px]">Manage order</p>
          <h3 class="mt-1 text-base font-semibold text-ink">Status &amp; payment</h3>

          <div v-if="formError" class="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
            <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <div class="mt-4 space-y-4">
            <div>
              <label class="label" for="order-status">Order status</label>
              <select id="order-status" v-model="form.status" class="select" :class="errors.status ? 'input-invalid' : ''" :disabled="isCancelled">
                <option v-for="s in ORDER_STATUSES" :key="s" :value="s">{{ ORDER_STATUS_LABELS[s] }}</option>
              </select>
              <p v-if="errors.status" class="field-error">{{ errors.status }}</p>
              <p v-else-if="isCancelled" class="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
                <DynamicIcon name="Lock" :size="13" class="mt-0.5 shrink-0" /> This order is cancelled and cannot be reopened. Create a new order for the customer instead.
              </p>
              <p v-else class="mt-1.5 text-xs text-muted">
                {{ ORDER_STATUS_LABELS[form.status] }} — {{ order.status === form.status ? 'current stage' : 'will be saved on update' }}.
              </p>
            </div>

            <div>
              <label class="label" for="order-payment">Payment status</label>
              <select id="order-payment" v-model="form.payment_status" class="select" :class="errors.payment_status ? 'input-invalid' : ''" :disabled="paidLocked">
                <option v-for="s in PAYMENT_STATUSES" :key="s" :value="s">{{ PAYMENT_LABELS[s] }}</option>
              </select>
              <p v-if="errors.payment_status" class="field-error">{{ errors.payment_status }}</p>
              <p v-else-if="paidLocked" class="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
                <DynamicIcon name="Lock" :size="13" class="mt-0.5 shrink-0" /> Payment status is locked because this order was cancelled before payment.
              </p>
              <p v-else class="mt-1.5 text-xs text-muted">{{ PAYMENT_HINTS[form.payment_status] }}</p>
            </div>

            <!-- Mark paid warning -->
            <div v-if="willMarkPaid" class="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-[13px] leading-relaxed text-emerald-900">
              <p class="flex items-center gap-1.5 font-semibold"><DynamicIcon name="BadgeCheck" :size="15" /> Confirm you received payment</p>
              <p class="mt-1">
                Marking as paid records a manual payment of {{ formatMoney(order.total) }}.
                <template v-if="willAutoConfirm"> Because the order is still pending, it will move to <strong>Confirmed</strong> automatically.</template>
                Only do this after the money has cleared in your account.
              </p>
            </div>

            <!-- Cancel warning -->
            <div v-if="willCancel" class="rounded-xl border border-red-200 bg-red-50 p-3.5 text-[13px] leading-relaxed text-red-900">
              <p class="flex items-center gap-1.5 font-semibold"><DynamicIcon name="AlertTriangle" :size="15" /> Cancelling restores stock</p>
              <p class="mt-1">
                Reserved stock for {{ itemCount }} item{{ itemCount === 1 ? '' : 's' }} will be returned to inventory. Cancelled orders cannot be reopened — this cannot be undone.
              </p>
            </div>

            <!-- Un-pay warning -->
            <div v-if="willUnpay" class="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-relaxed text-amber-900">
              <p class="flex items-center gap-1.5 font-semibold"><DynamicIcon name="Info" :size="15" /> Payment status will be reversed</p>
              <p class="mt-1">
                {{ form.payment_status === 'refunded' ? 'Successful payments will be marked as refunded.' : 'The order will no longer count as paid.' }} This only updates the record — it does not send money back to the customer. Issue any refund through your payment provider.
              </p>
            </div>

            <div>
              <label class="label" for="order-notes">
                Admin notes
                <span class="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Staff only</span>
              </label>
              <textarea
                id="order-notes"
                v-model="form.admin_notes"
                class="textarea !min-h-[110px]"
                :class="errors.admin_notes ? 'input-invalid' : ''"
                maxlength="5000"
                placeholder="e.g. Payment confirmed via bank transfer, receipt sent on WhatsApp. Courier booked for Tuesday."
              />
              <p v-if="errors.admin_notes" class="field-error">{{ errors.admin_notes }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Never shown to the customer on their order page or receipt.</p>
            </div>
          </div>

          <div class="mt-5 flex items-center gap-2">
            <button type="submit" class="btn btn-primary flex-1" :disabled="saving || !hasChanges">
              <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
              {{ saving ? 'Saving…' : 'Save changes' }}
            </button>
            <button v-if="hasChanges" type="button" class="btn btn-outline" :disabled="saving" @click="resetForm">Discard</button>
          </div>
          <p v-if="!hasChanges" class="mt-2.5 text-center text-[11px] text-slate-400">Change a field to enable saving.</p>
        </form>

        <!-- Customer order page -->
        <div class="admin-card p-5">
          <p class="eyebrow !text-[10px]">Customer view</p>
          <p class="mt-1.5 text-[13px] leading-relaxed text-muted">The customer can follow this order using their order number and private access link:</p>
          <NuxtLink :to="`/order/${order.order_number}`" target="_blank" class="btn btn-outline btn-sm mt-3">
            <DynamicIcon name="ExternalLink" :size="14" /> Open customer order page
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Receipt preview modal -->
    <AppModal v-model="receiptOpen" title="Receipt preview" description="Check the details, then print or save as PDF." size="lg">
      <div ref="receiptBody" class="overflow-hidden rounded-xl border border-line bg-white">
        <OrderReceipt v-if="order" :order="order" />
      </div>
      <template #footer>
        <button type="button" class="btn btn-outline" @click="receiptOpen = false">Close</button>
        <button type="button" class="btn btn-primary" :disabled="printing" @click="printReceipt">
          <DynamicIcon :name="printing ? 'LoaderCircle' : 'Printer'" :size="16" :class="printing ? 'animate-spin' : ''" />
          {{ printing ? 'Opening print dialog…' : 'Print / save PDF' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
