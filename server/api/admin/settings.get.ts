import { roleCan } from '~~/shared/types'

/** Full settings (site, homepage/content and commerce) for the admin settings and content editors. */
export default defineEventHandler((event) => {
  const user = requireAdmin(event)
  if (!roleCan(user.role, 'settings:manage') && !roleCan(user.role, 'content:manage')) forbidden()
  return { settings: getSettings() }
})
