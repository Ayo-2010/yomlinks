import type { PromotionRow } from '../../../utils/content'

export default defineEventHandler((event) => {
  requireAdmin(event, 'promotions:manage')
  const promotions = all<PromotionRow>('SELECT * FROM promotions ORDER BY display_order ASC, created_at DESC').map(mapPromotion)
  return { promotions }
})
