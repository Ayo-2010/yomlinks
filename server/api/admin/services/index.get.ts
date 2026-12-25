import type { ServiceRow } from '../../../utils/content'

export default defineEventHandler((event) => {
  requireAdmin(event, 'services:manage')
  const services = all<ServiceRow>('SELECT * FROM services ORDER BY display_order ASC, name ASC').map(mapService)
  return { services }
})
