import type { OrderRow } from '../../../utils/content'

export default defineEventHandler((event) => {
  requireAdmin(event, 'orders:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const row = get<OrderRow>('SELECT * FROM orders WHERE id = ?', [id])
  if (!row) notFound('Order not found.')
  return { order: mapOrder(row) }
})
