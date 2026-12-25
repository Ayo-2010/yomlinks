export default defineEventHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const token = asString(body?.token, 200)
  const password = typeof body?.password === 'string' ? body.password : ''
  const confirm = typeof body?.confirmPassword === 'string' ? body.confirmPassword : ''

  rateLimit(`reset:ip:${clientIp(event)}`, 10, 15 * 60 * 1000)

  const fields: Record<string, string> = {}
  if (!token) fields.token = 'The reset link is invalid or has expired.'
  const issues = passwordIssues(password)
  if (issues.length) fields.password = `Password must contain ${issues.join(', ')}.`
  if (password !== confirm) fields.confirmPassword = 'Passwords do not match.'
  if (Object.keys(fields).length) badRequest('Please check the highlighted fields.', fields)

  const row = get<{ token_hash: string; user_id: string; expires_at: string; used_at: string | null }>(
    'SELECT * FROM password_resets WHERE token_hash = ?',
    [sha256(token)]
  )
  if (!row || row.used_at || row.expires_at < nowIso()) {
    fail(400, 'This reset link is invalid or has expired. Please request a new one.')
  }

  const now = nowIso()
  transaction(() => {
    run('UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?', [hashPassword(password), now, row.user_id])
    run('UPDATE password_resets SET used_at = ? WHERE token_hash = ?', [now, row.token_hash])
    run('DELETE FROM sessions WHERE user_id = ?', [row.user_id])
  })

  return { ok: true, message: 'Your password has been updated. You can now sign in.' }
})
