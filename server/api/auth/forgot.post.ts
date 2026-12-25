export default defineEventHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const email = asString(body?.email, 254).toLowerCase()
  rateLimit(`forgot:ip:${clientIp(event)}`, 6, 15 * 60 * 1000)

  if (!email || !isEmail(email)) {
    badRequest('Please check the highlighted fields.', { email: 'Enter a valid email address.' })
  }

  const generic = {
    ok: true,
    message: 'If an account exists for that email address, password reset instructions have been sent.'
  }

  const user = get<{ id: string; name: string; email: string; is_active: number }>(
    'SELECT id, name, email, is_active FROM admin_users WHERE email = ? COLLATE NOCASE',
    [email]
  )
  if (!user || !user.is_active) return generic

  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString()
  run('DELETE FROM password_resets WHERE user_id = ?', [user.id])
  run('INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)', [
    sha256(token),
    user.id,
    expiresAt,
    nowIso()
  ])

  const siteUrl = String(useRuntimeConfig().public.siteUrl || 'http://localhost:3000').replace(/\/$/, '')
  const resetUrl = `${siteUrl}/admin/reset-password?token=${token}`
  const sent = await sendMail({
    to: user.email,
    subject: 'Reset your Yomlinks admin password',
    html: `<p>Hello ${escapeHtml(user.name)},</p><p>We received a request to reset your Yomlinks admin password. This link expires in 30 minutes:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
    text: `Reset your Yomlinks admin password (expires in 30 minutes): ${resetUrl}`
  })
  if (!sent) {
    // Without an email provider configured, the link is written to the server console
    // so the administrator can still complete the reset locally.
    console.info(`[password-reset] ${user.email}: ${resetUrl}`)
  }
  return generic
})
