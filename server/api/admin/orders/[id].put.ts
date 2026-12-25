import type { OrderRow } from '../../../utils/content'
import { ORDER_STATUSES, PAYMENT_STATUSES, type OrderStatus, type PaymentStatus } from '~~/shared/types'

/**
 * Update order status, payment status and/or admin notes.
 * - Cancelling an order restores reserved stock (once).
 * - Paid status is only applied through verified/manual payment records.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'orders:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const order = get<OrderRow>('SELECT * FROM orders WHERE id = ?', [id])
  if (!order) notFound('Order not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const errors: Record<string, string> = {}

  const nextStatus = body.status === undefined ? order.status : (asString(body.status, 30) as OrderStatus)
  if (!ORDER_STATUSES.includes(nextStatus)) errors.status = 'Invalid order status.'
  const nextPayment = body.payment_status === undefined ? order.payment_status : (asString(body.payment_status, 30) as PaymentStatus)
  if (!PAYMENT_STATUSES.includes(nextPayment)) errors.payment_status = 'Invalid payment status.'
  const admin_notes = body.admin_notes === undefined ? order.admin_notes : asMultiline(body.admin_notes, 5000)

  if (order.status === 'cancelled' && nextStatus !== 'cancelled') {
    errors.status = 'Cancelled orders cannot be reopened. Create a new order for the customer instead.'
  }
  if (nextStatus === 'cancelled' && nextPayment === 'paid' && order.payment_status !== 'paid') {
    errors.payment_status = 'A cancelled order cannot be marked as paid at the same time.'
  }
  if (Object.keys(errors).length) badRequest(errors.status || errors.payment_status || 'Please check the highlighted fields.', errors)

  const now = nowIso()
  transaction(() => {
    // 1. Payment status changes
    if (nextPayment !== order.payment_status) {
      if (nextPayment === 'paid') {
        markOrderPaid(id, {
          provider: 'manual',
          reference: `MANUAL-${order.order_number}-${Date.now().toString(36).toUpperCase()}`,
          amount: order.total,
          raw: 'Marked as paid by an administrator.'
        })
      } else {
        run('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?', [nextPayment, now, id])
        if (nextPayment === 'unpaid' || nextPayment === 'refunded') {
          run('UPDATE orders SET paid_at = NULL WHERE id = ? AND payment_status != ?', [id, 'paid'])
        }
        if (nextPayment === 'refunded') {
          run(`UPDATE payments SET status = 'refunded' WHERE order_id = ? AND status = 'success'`, [id])
        }
      }
    }

    // 2. Order status changes
    const current = get<{ status: string; payment_status: string }>('SELECT status, payment_status FROM orders WHERE id = ?', [id])
    const resultingStatus = current?.status === 'pending' && nextPayment === 'paid' ? 'confirmed' : nextStatus
    if (resultingStatus === 'cancelled' && order.status !== 'cancelled') {
      restoreOrderStock(id, null, `Order ${order.order_number} cancelled`)
    }
    run('UPDATE orders SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?', [resultingStatus, admin_notes, now, id])
  })

  const updated = get<OrderRow>('SELECT * FROM orders WHERE id = ?', [id])!
  return { ok: true, order: mapOrder(updated), message: 'Order updated.' }
})
