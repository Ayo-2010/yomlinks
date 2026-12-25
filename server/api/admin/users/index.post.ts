import { randomUUID } from 'node:crypto'
import { ROLE_LABELS, type AdminRole } from '~~/shared/types'

/** Create a new administrator account. */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'users:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const name = asString(body.name, 100)
  const email = asString(body.email, 254).toLowerCase()
  const role = asString(body.role, 40) as AdminRole
  const password = typeof body.password === 'string' ? body.password : ''

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = "Enter the administrator's full name."
  if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  else if (get('SELECT id FROM admin_users WHERE email = ? COLLATE NOCASE', [email])) errors.email = 'An administrator with this email already exists.'
  if (!(role in ROLE_LABELS)) errors.role = 'Choose a valid role.'
  const issues = passwordIssues(password)
  if (issues.length) errors.password = 'Password must contain ' + issues.join(', ') + '.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const id = randomUUID()
  const now = nowIso()
  run(
    'INSERT INTO admin_users (id, name, email, password_hash, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)',
    [id, name, email, hashPassword(password), role, now, now]
  )
  setResponseStatus(event, 201)
  return { ok: true, id, message: name + "'s account was created. They can now sign in." }
})
