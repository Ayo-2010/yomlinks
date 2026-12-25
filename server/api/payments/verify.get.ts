/**
 * Paystack callback. The payment is confirmed ONLY through a server-side verification call —
 * client-side success parameters are never trusted.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const reference = asString(query.reference, 120) || asString(query.trxref, 120)

  const payment = reference
    ? get<{ id: string; order_id: string; reference: string; status: string }>('SELECT id, order_id, reference, status FROM payments WHERE reference = ?', [
        reference
      ])
    : undefined
  if (!payment) {
    return sendRedirect(event, '/cart?payment=unknown', 302)
  }
  const order = get<{ order_number: string; access_key: string; total: number; payment_status: string }>(
    'SELECT order_number, access_key, total, payment_status FROM orders WHERE id = ?',
    [payment.order_id]
  )
  if (!order) return sendRedirect(event, '/cart?payment=unknown', 302)

  const destination = `/order/${order.order_number}?key=${order.access_key}`

  if (order.payment_status === 'paid') return sendRedirect(event, `${destination}&payment=success`, 302)

  const result = await verifyPaystack(reference)
  const now = nowIso()
  if (result.ok && harnessAmount(result.amount, order.total)) {
    markOrderPaid(payment.order_id, {
      provider: 'paystack',
      reference,
      amount: order.total,
      raw: result.raw
    })
    return sendRedirect(event, `${destination}&payment=success`, 302)
  }

  run(`UPDATE payments SET status = 'failed', raw_response = ?, verified_at = ? WHERE reference = ?`, [
    (result.raw ?? result.message ?? '').slice(0, 8000),
    now,
    reference
  ])
  // Only flag the order as failed while it is still unpaid and pending.
  run(`UPDATE orders SET payment_status = 'failed', updated_at = ? WHERE id = ? AND payment_status = 'unpaid'`, [now, payment.order_id])
  return sendRedirect(event, `${destination}&payment=failed`, 302)
})

function harnessAmount(verified: number | undefined, expected: number): boolean {
  return typeof verified === 'number' && verified >= expected
}
