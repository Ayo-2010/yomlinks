import type { OrderRow } from '../../utils/content'

/** Customer order lookup — requires the order number plus the secret access key issued at checkout. */
export default defineEventHandler((event) => {
  rateLimit(`order-view:ip:${clientIp(event)}`, 60, 10 * 60 * 1000)
  const orderNumber = asString(getRouterParam(event, 'orderNumber'), 40).toUpperCase()
  const key = asString(getQuery(event).key, 120)
  if (!orderNumber || !key) notFound('Order not found.')

  const row = get<OrderRow>('SELECT * FROM orders WHERE order_number = ? AND access_key = ?', [orderNumber, key])
  if (!row) notFound('Order not found. Please check your order confirmation link.')

  return { order: mapOrder(row) }
})
