export default defineEventHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const email = asString(body?.email, 254).toLowerCase()
  const password = typeof body?.password === 'string' ? body.password : ''

  rateLimit(`login:ip:${clientIp(event)}`, 20, 10 * 60 * 1000)

  const fields: Record<string, string> = {}
  if (!email) fields.email = 'Email address is required.'
  else if (!isEmail(email)) fields.email = 'Enter a valid email address.'
  if (!password) fields.password = 'Password is required.'
  if (Object.keys(fields).length) badRequest('Please check the highlighted fields.', fields)

  rateLimit(`login:email:${email}`, 8, 15 * 60 * 1000)

  const row = get<{
    id: string
    name: string
    email: string
    password_hash: string
    role: 'super_admin' | 'product_manager' | 'service_manager' | 'customer_support'
    is_active: number
    last_login_at: string | null
    created_at: string
  }>('SELECT * FROM admin_users WHERE email = ? COLLATE NOCASE', [email])

  // Always run a hash comparison to keep response timing consistent.
  const storedHash = row?.password_hash ?? 'scrypt$16384$8$1$00000000000000000000000000000000$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'
  const passwordOk = verifyPassword(password, storedHash)

  if (!row || !passwordOk) {
    fail(401, 'Invalid email address or password.')
  }
  if (!row.is_active) {
    fail(403, 'This administrator account has been deactivated. Contact a super admin.')
  }

  const now = nowIso()
  run('UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?', [now, now, row.id])
  createSession(event, row.id)

  return { user: toAdminUser({ ...row, last_login_at: now }) }
})
