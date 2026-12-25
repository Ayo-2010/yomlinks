import type { AdminRole, AdminUser, Permission } from '~~/shared/types'
import { roleCan } from '~~/shared/types'

/** Client-side admin session state. The server always re-checks the session on every admin API call. */
export function useAdminAuth() {
  const user = useState<AdminUser | null>('admin-user', () => null)
  const loaded = useState<boolean>('admin-user-loaded', () => false)

  async function fetchMe(force = false): Promise<AdminUser | null> {
    if (loaded.value && !force) return user.value
    const requestFetch = useRequestFetch()
    try {
      const res = await requestFetch<{ user: AdminUser | null }>('/api/auth/me')
      user.value = res.user ?? null
    } catch {
      user.value = null
    }
    loaded.value = true
    return user.value
  }

  async function login(email: string, password: string): Promise<AdminUser> {
    const res = await $fetch<{ user: AdminUser }>('/api/auth/login', { method: 'POST', body: { email, password } })
    user.value = res.user
    loaded.value = true
    return res.user
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      /* ignore */
    }
    user.value = null
    loaded.value = true
  }

  function can(permission: Permission): boolean {
    return !!user.value && roleCan(user.value.role as AdminRole, permission)
  }

  return { user, loaded, fetchMe, login, logout, can }
}
