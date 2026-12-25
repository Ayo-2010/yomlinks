import type { Permission } from '~~/shared/types'

const PUBLIC_ADMIN_PAGES = ['/admin/login', '/admin/forgot-password', '/admin/reset-password']

/** Guards every /admin page: requires a valid session and, where the page declares one, a role permission. */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/admin')) return

  const auth = useAdminAuth()
  if (PUBLIC_ADMIN_PAGES.includes(to.path)) {
    // Already signed-in users are taken straight to the dashboard.
    if (to.path === '/admin/login') {
      const existing = await auth.fetchMe()
      if (existing) return navigateTo(typeof to.query.redirect === 'string' && to.query.redirect.startsWith('/admin') ? to.query.redirect : '/admin')
    }
    return
  }

  const user = await auth.fetchMe()
  if (!user) {
    return navigateTo({ path: '/admin/login', query: to.fullPath && to.fullPath !== '/admin' ? { redirect: to.fullPath } : undefined })
  }

  const permission = to.meta.permission as Permission | undefined
  if (permission && !auth.can(permission)) {
    return navigateTo({ path: '/admin', query: { denied: '1' } })
  }
})
