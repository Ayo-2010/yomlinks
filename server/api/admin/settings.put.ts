import { roleCan } from '~~/shared/types'

/** Update one or more settings groups. Each group is permission-checked individually. */
export default defineEventHandler(async (event) => {
  const user = requireAdmin(event)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const groups: Array<'site' | 'content' | 'commerce'> = ['site', 'content', 'commerce']
  const provided = groups.filter((g) => body && body[g] !== undefined && body[g] !== null)

  if (!provided.length) badRequest('Nothing to save.')
  for (const group of provided) {
    const needed = group === 'content' ? 'content:manage' : 'settings:manage'
    if (!roleCan(user.role, needed)) forbidden(`You do not have permission to update ${group} settings.`)
    if (typeof body[group] !== 'object' || Array.isArray(body[group])) badRequest(`Invalid ${group} settings payload.`)
  }

  // Light validation for the critical site fields
  const site = body.site as Record<string, unknown> | undefined
  if (site) {
    const errors: Record<string, string> = {}
    if (site.businessName !== undefined && asString(site.businessName, 100).length < 2) errors.businessName = 'Business name is required.'
    if (site.email !== undefined && !isEmail(asString(site.email, 254))) errors.email = 'Enter a valid business email address.'
    if (site.whatsapp !== undefined && phoneDigits(asString(site.whatsapp, 30)).length < 10) errors.whatsapp = 'Enter a valid WhatsApp number with country code.'
    if (site.logoUrl !== undefined) {
      const logo = asString(site.logoUrl, 500)
      if (logo && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(logo)) errors.logoUrl = 'Invalid logo URL.'
    }
    if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)
  }

  const commerce = body.commerce as Record<string, unknown> | undefined
  if (commerce) {
    const errors: Record<string, string> = {}
    if (commerce.shippingFee !== undefined && (asNumberOrNull(commerce.shippingFee) ?? -1) < 0) errors.shippingFee = 'Shipping fee cannot be negative.'
    if (commerce.freeShippingThreshold !== undefined && (asNumberOrNull(commerce.freeShippingThreshold) ?? -1) < 0)
      errors.freeShippingThreshold = 'Threshold cannot be negative.'
    if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)
  }

  for (const group of provided) {
    saveSettingsGroup(group, body[group])
  }
  return { ok: true, settings: getSettings(), message: 'Settings saved successfully.' }
})
