import { ROLE_LABELS, type AdminRole } from '~~/shared/types'

/** Update an administrator: name, role, active state and/or password. */
export default defineEventHandler(async (event) => {
  const actor = requireAdmin(event, 'users:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const target = get<{ id: string; name: string; email: string; role: AdminRole; is_active: number }>(
    'SELECT id, name, email, role, is_active FROM admin_users WHERE id = ?',
    [id]
  )
  if (!target) notFound('Administrator not found.')

  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = body.name === undefined ? target.name : asString(body.name, 100)
  const role = (body.role === undefined ? target.role : asString(body.role, 40)) as AdminRole
  const is_active = body.is_active === undefined ? !!target.is_active : asBool(body.is_active)
  const password = typeof body.password === 'string' ? body.password : ''

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Enter the administrator\'s full name.'
  if (!(role in ROLE_LABELS)) errors.role = 'Choose a valid role.'
  if (password) {
    const issues = passwordIssues(password)
    if (issues.length) errors.password = `Password must contain ${issues.join(', ')}.`
  }

  // Protect against locking the platform out of all super admins
  const otherActiveSupers = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM admin_users WHERE role = 'super_admin' AND is_active = 1 AND id != ?`,
    [id]
  )?.c ?? 0
  if (target.role === 'super_admin' && target.is_active && (role !== 'super_admin' || !is_active) && otherActiveSupers === 0) {
    errors.role = 'At least one active super admin is required.'
  }
  if (id === actor.id && (!is_active || role !== actor.role)) {
    errors.role = 'You cannot deactivate or change the role of your own account.'
  }
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  transaction(() => {
    run('UPDATE admin_users SET name = ?, role = ?, is_active = ?, updated_at = ? WHERE id = ?', [name, role, boolInt(is_active), nowIso(), id])
    if (password) {
      run('UPDATE admin_users SET password_hash = ? WHERE id = ?', [hashPassword(password), id])
    }
    if (!is_active || password) {
      // Force sign-out everywhere when deactivated or when the password is reset by an admin
      const token = getCookie(event, 'yl_session')
      if (id === actor.id && token) run('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?', [id, sha256(token)])
      else run('DELETE FROM sessions WHERE user_id = ?', [id])
    }
  })

  return { ok: true, message: `${name}'s account has been updated.` }
})
