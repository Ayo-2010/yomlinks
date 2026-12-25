import type { ServiceRow } from '../../utils/content'

/** Published services ordered for display. */
export default defineEventHandler(() => {
  const services = all<ServiceRow>('SELECT * FROM services WHERE is_published = 1 ORDER BY display_order ASC, name ASC').map(mapService)
  return { services }
})
