import { PROMO_THEMES } from '~~/shared/types'

export default defineEventHandler(async (event) => {
  requireAdmin(event, 'promotions:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  if (!get('SELECT id FROM promotions WHERE id = ?', [id])) notFound('Promotion not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const title = asString(body.title, 120)
  const description = asMultiline(body.description, 600)
  const image_url = asString(body.image_url, 500)
  const cta_label = asString(body.cta_label, 60) || 'Shop now'
  const cta_url = asString(body.cta_url, 300) || '/shop'
  const theme = asString(body.theme, 20)

  const errors: Record<string, string> = {}
  if (title.length < 2) errors.title = 'Title is required.'
  if (description.length < 10) errors.description = 'Write a short description (at least 10 characters).'
  if (image_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(image_url)) errors.image_url = 'Invalid image URL.'
  if (!isValidUrlPath(cta_url)) errors.cta_url = 'Button link must start with "/" or "https://".'
  if (!PROMO_THEMES.includes(theme as (typeof PROMO_THEMES)[number])) errors.theme = 'Choose a valid colour theme.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  run(
    `UPDATE promotions SET title = ?, subtitle = ?, description = ?, badge = ?, discount_text = ?, image_url = ?, cta_label = ?, cta_url = ?,
       theme = ?, display_order = ?, is_active = ?, starts_at = ?, ends_at = ?, updated_at = ? WHERE id = ?`,
    [
      title,
      asString(body.subtitle, 140),
      description,
      asString(body.badge, 60),
      asString(body.discount_text, 80),
      image_url,
      cta_label,
      cta_url,
      theme,
      asInt(body.display_order, 0),
      boolInt(body.is_active === undefined ? true : asBool(body.is_active)),
      asString(body.starts_at, 30),
      asString(body.ends_at, 30),
      nowIso(),
      id
    ]
  )
  return { ok: true, id, message: `Promotion "${title}" updated.` }
})
