import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import type { AdminRole, AdminUser, Permission } from '~~/shared/types'
import { ROLE_PERMISSIONS, roleCan } from '~~/shared/types'

const SESSION_COOKIE = 'yl_session'

/* ----------------------------- Password hashing ----------------------------- */

export function hashPassword(password: string): string {
  const N = 16384
  const r = 8
  const p = 1
  const salt = randomBytes(16)
  const key = scryptSync(password.normalize('NFKC'), salt, 64, { N, r, p, maxmem: 64 * 1024 * 1024 })
  return `scrypt$${N}$${r}$${p}$${salt.toString('hex')}$${key.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, nStr, rStr, pStr, saltHex, hashHex] = stored.split('$')
    if (scheme !== 'scrypt') return false
    const N = Number(nStr)
    const r = Number(rStr)
    const p = Number(pStr)
    const salt = Buffer.from(saltHex!, 'hex')
    const expected = Buffer.from(hashHex!, 'hex')
    const actual = scryptSync(password.normalize('NFKC'), salt, expected.length, { N, r, p, maxmem: 64 * 1024 * 1024 })
    return actual.length === expected.length && timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex')
}

export function passwordIssues(password: string): string[] {
  const issues: string[] = []
  if (password.length < 8) issues.push('at least 8 characters')
  if (!/[A-Za-z]/.test(password)) issues.push('a letter')
  if (!/[0-9]/.test(password)) issues.push('a number')
  return issues
}

/* ----------------------------- Sessions ----------------------------- */

interface AdminRow {
  id: string
  name: string
  email: string
  password_hash: string
  role: AdminRole
  is_active: number
  last_login_at: string | null
  created_at: string
}

export function toAdminUser(row: AdminRow): AdminUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    is_active: !!row.is_active,
    last_login_at: row.last_login_at,
    created_at: row.created_at
  }
}

function sessionTtlMs(): number {
  const config = useRuntimeConfig()
  const days = Number(config.sessionTtlDays) || 7
  return Math.min(Math.max(days, 1), 30) * 24 * 60 * 60 * 1000
}

function cookieIsSecure(): boolean {
  const site = String(useRuntimeConfig().public.siteUrl || '')
  return site.startsWith('https://')
}

export function createSession(event: H3Event, userId: string): void {
  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + sessionTtlMs()).toISOString()
  run(
    'INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [sha256(token), userId, expiresAt, clientIp(event), String(getHeader(event, 'user-agent') || '').slice(0, 250), nowIso()]
  )
  // Opportunistic cleanup of expired sessions
  run('DELETE FROM sessions WHERE expires_at < ?', [nowIso()])
  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieIsSecure(),
    path: '/',
    expires: new Date(expiresAt)
  })
}

export function destroySession(event: H3Event): void {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) run('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)])
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}

/** Returns the authenticated, active admin for this request, or null. */
export function getSessionUser(event: H3Event): AdminUser | null {
  const token = getCookie(event, SESSION_COOKIE)
  if (!token || token.length < 32 || token.length > 128) return null
  const row = get<AdminRow>(
    `SELECT u.* FROM sessions s JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = 1`,
    [sha256(token), nowIso()]
  )
  return row ? toAdminUser(row) : null
}

/** Server-side authorisation gate. Every admin endpoint must call this. */
export function requireAdmin(event: H3Event, permission?: Permission): AdminUser {
  const user = getSessionUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Please sign in to continue.' })
  }
  if (permission && !roleCan(user.role, permission)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'You do not have permission to perform this action.' })
  }
  return user
}

export function permissionsFor(role: AdminRole): Permission[] | ['*'] {
  return ROLE_PERMISSIONS[role]
}
