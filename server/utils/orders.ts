import { randomUUID, randomInt } from 'node:crypto'

/** Generate a readable, unique order number like ORD-261214-7K3Q. */
export function generateOrderNumber(): string {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = ''
    for (let i = 0; i < 4; i++) suffix += alphabet[randomInt(alphabet.length)]
    const number = `ORD-${ymd}-${suffix}`
    if (!get('SELECT id FROM orders WHERE order_number = ?', [number])) return number
  }
  return `ORD-${ymd}-${Date.now().toString(36).toUpperCase()}`
}

/** Restore reserved stock for a cancelled order (idempotent). */
export function restoreOrderStock(orderId: string, userId: string | null, reason = 'Order cancelled — stock restored'): void {
  const order = get<{ id: string; order_number: string; stock_restored: number; status: string }>(
    'SELECT id, order_number, stock_restored, status FROM orders WHERE id = ?',
    [orderId]
  )
  if (!order || order.stock_restored) return
  const items = all<{ product_id: string | null; quantity: number; name: string }>(
    'SELECT product_id, quantity, name FROM order_items WHERE order_id = ?',
    [orderId]
  )
  for (const item of items) {
    if (!item.product_id) continue
    const exists = get<{ id: string }>('SELECT id FROM products WHERE id = ?', [item.product_id])
    if (!exists) continue
    adjustStock({
      productId: item.product_id,
      change: item.quantity,
      reason: 'order_cancelled',
      note: reason,
      reference: order.order_number,
      userId,
      allowNegative: true
    })
  }
  run('UPDATE orders SET stock_restored = 1, updated_at = ? WHERE id = ?', [nowIso(), orderId])
}

/** Record a verified payment and update the order accordingly. Idempotent. */
export function markOrderPaid(orderId: string, info: { provider: string; reference: string; amount: number; raw?: string }): void {
  const order = get<{ id: string; status: string; payment_status: string; order_number: string; total: number }>(
    'SELECT id, status, payment_status, order_number, total FROM orders WHERE id = ?',
    [orderId]
  )
  if (!order) return
  const now = nowIso()
  transaction(() => {
    run(
      `INSERT INTO payments (id, order_id, provider, reference, amount, status, raw_response, created_at, verified_at)
       VALUES (?, ?, ?, ?, ?, 'success', ?, ?, ?)
       ON CONFLICT(reference) DO UPDATE SET status = 'success', raw_response = excluded.raw_response, verified_at = excluded.verified_at`,
      [randomUUID(), orderId, info.provider, info.reference, info.amount, (info.raw ?? '').slice(0, 8000), now, now]
    )
    if (order.payment_status !== 'paid') {
      const nextStatus = order.status === 'pending' ? 'confirmed' : order.status
      run(
        `UPDATE orders SET payment_status = 'paid', paid_at = ?, payment_reference = ?, status = ?, updated_at = ? WHERE id = ?`,
        [now, info.reference, nextStatus, now, orderId]
      )
    }
  })
}

/* ------------------------------ Paystack ------------------------------ */

interface PaystackInitResponse {
  status: boolean
  message: string
  data?: { authorization_url: string; access_code: string; reference: string }
}

export async function initializePaystack(args: {
  email: string
  amountNaira: number
  reference: string
  callbackUrl: string
  metadata?: Record<string, unknown>
}): Promise<{ authorizationUrl: string } | { error: string }> {
  const key = String(useRuntimeConfig().paystackSecretKey || '')
  if (!key) return { error: 'Online card payments are not configured yet. Please choose another payment method.' }
  try {
    const res = await $fetch<PaystackInitResponse>('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: {
        email: args.email,
        amount: Math.round(args.amountNaira * 100),
        reference: args.reference,
        callback_url: args.callbackUrl,
        metadata: args.metadata ?? {}
      }
    })
    if (!res.status || !res.data?.authorization_url) return { error: res.message || 'Unable to start the payment. Please try again.' }
    return { authorizationUrl: res.data.authorization_url }
  } catch (err: unknown) {
    const message =
      (err as { data?: { message?: string } })?.data?.message || 'Unable to reach the payment provider. Please try again or choose another payment method.'
    console.error('[paystack:init]', err)
    return { error: message }
  }
}

interface PaystackVerifyResponse {
  status: boolean
  message: string
  data?: { status: string; amount: number; reference: string; currency: string; paid_at?: string; gateway_response?: string }
}

export async function verifyPaystack(reference: string): Promise<{ ok: boolean; amount?: number; raw?: string; message?: string }> {
  const key = String(useRuntimeConfig().paystackSecretKey || '')
  if (!key) return { ok: false, message: 'Paystack is not configured.' }
  try {
    const res = await $fetch<PaystackVerifyResponse>(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${key}` }
    })
    const raw = JSON.stringify(res).slice(0, 8000)
    if (res.status && res.data && res.data.status === 'success') {
      return { ok: true, amount: Math.round(res.data.amount / 100), raw }
    }
    return { ok: false, raw, message: res.data?.gateway_response || res.message || 'Payment was not successful.' }
  } catch (err) {
    console.error('[paystack:verify]', err)
    return { ok: false, message: 'Unable to verify payment right now.' }
  }
}
