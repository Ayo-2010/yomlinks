export default defineEventHandler(async (event) => {
  const user = requireAdmin(event)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : ''
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''

  const fields: Record<string, string> = {}
  const row = get<{ password_hash: string }>('SELECT password_hash FROM admin_users WHERE id = ?', [user.id])
  if (!row || !verifyPassword(currentPassword, row.password_hash)) fields.currentPassword = 'Your current password is incorrect.'
  const issues = passwordIssues(newPassword)
  if (issues.length) fields.newPassword = `Password must contain ${issues.join(', ')}.`
  if (Object.keys(fields).length) badRequest('Please check the highlighted fields.', fields)

  run('UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?', [hashPassword(newPassword), nowIso(), user.id])
  const currentToken = getCookie(event, 'yl_session')
  if (currentToken) run('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?', [user.id, sha256(currentToken)])

  return { ok: true, message: 'Password changed successfully.' }
})
