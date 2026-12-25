/** Delete an administrator account (never yourself, never the last active super admin). */
export default defineEventHandler((event) => {
  const actor = requireAdmin(event, 'users:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const target = get<{ id: string; name: string; role: string; is_active: number }>(
    'SELECT id, name, role, is_active FROM admin_users WHERE id = ?',
    [id]
  )
  if (!target) notFound('Administrator not found.')
  if (target.id === actor.id) fail(400, 'You cannot delete your own account.')
  if (target.role === 'super_admin') {
    const others = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM admin_users WHERE role = 'super_admin' AND is_active = 1 AND id != ?`,
      [id]
    )?.c ?? 0
    if (others === 0) fail(400, 'At least one active super admin is required.')
  }
  run('DELETE FROM admin_users WHERE id = ?', [id])
  return { ok: true, message: `${target.name}'s account was deleted.` }
})
