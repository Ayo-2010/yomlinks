import type { ContentPage } from '~~/shared/types'

interface PageRow {
  id: string
  slug: string
  title: string
  body: string
  meta_description: string
  is_published: number
  created_at: string
  updated_at: string
}

/** Published informational page (FAQs, warranty, shipping, privacy...). */
export default defineEventHandler((event) => {
  const slug = asString(getRouterParam(event, 'slug'), 120)
  const row = get<PageRow>('SELECT * FROM content_pages WHERE slug = ? AND is_published = 1', [slug])
  if (!row) notFound('This page could not be found.')
  const page: ContentPage = { ...row, is_published: !!row.is_published }
  return { page }
})
