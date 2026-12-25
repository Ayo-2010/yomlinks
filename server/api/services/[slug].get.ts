import type { ServiceRow } from '../../utils/content'

export default defineEventHandler((event) => {
  const slug = asString(getRouterParam(event, 'slug'), 120)
  const row = get<ServiceRow>('SELECT * FROM services WHERE slug = ? AND is_published = 1', [slug])
  if (!row) notFound('This service could not be found.')
  const others = all<ServiceRow>('SELECT * FROM services WHERE is_published = 1 AND id != ? ORDER BY display_order ASC, name ASC LIMIT 4', [
    row.id
  ]).map(mapService)
  return { service: mapService(row), others }
})
