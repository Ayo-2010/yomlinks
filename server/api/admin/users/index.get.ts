import type { AdminRole } from '~~/shared/types'

interface AdminRow {
  id: string
  name: string
  email: string
  role: AdminRole
  is_active: number
  last_login_at: string | null
  created_at: string
}

/** List all administrator accounts (never exposes password hashes). */
export default defineEventHandler((event) => {
  requireAdmin(event, 'users:manage')
  const rows = all<AdminRow>(
    'SELECT id, name, email, role, is_active, last_login_at, created_at FROM admin_users ORDER BY created_at ASC'
  )
  const users = rows.map((row) => ({ ...row, is_active: !!row.is_active }))
  return { users }
})
