import type { H3Event } from 'h3'
import { randomBytes } from 'node:crypto'

/* ----------------------------- API errors ----------------------------- */

export function fail(statusCode: number, message: string, fields?: Record<string, string>): never {
  throw createError({
    statusCode,
    statusMessage: message.replace(/[^\x20-\x7E]/g, ''),
    message,
    data: fields ? { fields } : undefined
  })
}
export function badRequest(message: string, fields?: Record<string, string>): never {
  fail(422, message, fields)
}
export function notFound(message = 'The requested resource was not found.'): never {
  fail(404, message)
}
export function forbidden(message = 'You do not have permission to perform this action.'): never {
  fail(403, message)
}
export function tooMany(message = 'Too many requests. Please wait a moment and try again.'): never {
  fail(429, message)
}

/* ----------------------------- Sanitising ----------------------------- */

export function asString(v: unknown, max = 5000): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v.trim().slice(0, max)
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return ''
}

export function asMultiline(v: unknown, max = 20000): string {
  return asString(v, max).replace(/\r\n/g, '\n')
}

export function asInt(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v)
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.replace(/,/g, ''))
    if (Number.isFinite(n)) return Math.trunc(n)
  }
  return fallback
}

export function asNumberOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[₦,\s]/g, ''))
  return Number.isFinite(n) ? n : null
}

export function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true' || v === 'on'
}

export function asStringArray(v: unknown, maxItems = 100, maxLen = 500): string[] {
  let arr: unknown[] = []
  if (Array.isArray(v)) arr = v
  else if (typeof v === 'string' && v.trim()) {
    try {
      const parsed = JSON.parse(v)
      arr = Array.isArray(parsed) ? parsed : v.split(/\r?\n|,/)
    } catch {
      arr = v.split(/\r?\n|,/)
    }
  }
  return arr
    .map((x) => (typeof x === 'string' ? x.trim().slice(0, maxLen) : ''))
    .filter(Boolean)
    .slice(0, maxItems)
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 90)
}

export function isEmail(v: string): boolean {
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(v)
}

export function phoneDigits(v: string): string {
  return v.replace(/\D/g, '')
}

/** Nigerian-friendly phone validation: 10–15 digits, allows leading + and formatting. */
export function isValidPhone(v: string): boolean {
  const s = v.trim()
  if (!/^\+?[0-9\s()-]+$/.test(s)) return false
  const d = phoneDigits(s)
  return d.length >= 10 && d.length <= 15
}

export function isValidUrlPath(v: string): boolean {
  return /^(\/(?!\/)[^\s]*|https?:\/\/[^\s]+)$/.test(v)
}

/* ----------------------------- Slugs & codes ----------------------------- */

const SLUG_TABLES = ['products', 'categories', 'brands', 'services', 'content_pages'] as const

export function uniqueSlug(table: (typeof SLUG_TABLES)[number], desired: string, excludeId?: string): string {
  const base = slugify(desired) || 'item'
  let candidate = base
  let i = 2
  for (;;) {
    const row = excludeId
      ? get<{ id: string }>(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`, [candidate, excludeId])
      : get<{ id: string }>(`SELECT id FROM ${table} WHERE slug = ?`, [candidate])
    if (!row) return candidate
    candidate = `${base}-${i++}`
    if (i > 500) return `${base}-${Date.now().toString(36)}`
  }
}

export function uniqueSku(desired: string, excludeId?: string): string {
  const base = (desired || 'SKU').toUpperCase().replace(/[^A-Z0-9-]/g, '-').slice(0, 40)
  let candidate = base
  let i = 2
  for (;;) {
    const row = excludeId
      ? get<{ id: string }>('SELECT id FROM products WHERE sku = ? COLLATE NOCASE AND id != ?', [candidate, excludeId])
      : get<{ id: string }>('SELECT id FROM products WHERE sku = ? COLLATE NOCASE', [candidate])
    if (!row) return candidate
    candidate = `${base}-${i++}`
  }
}

export function refCode(prefix: string, length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i++) out += alphabet[bytes[i]! % alphabet.length]
  return `YL-${prefix}-${out}`
}

/* ----------------------------- Rate limiting ----------------------------- */

const buckets = new Map<string, { count: number; resetAt: number }>()

/** Simple in-memory fixed-window limiter (per server instance). */
export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now()
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k)
    }
    return
  }
  bucket.count++
  if (bucket.count > limit) tooMany()
}

export function clientIp(event: H3Event): string {
  const fwd = getHeader(event, 'x-forwarded-for')
  const ip = fwd?.split(',')[0]?.trim() || event.node.req.socket?.remoteAddress || 'unknown'
  return ip
}

/* ----------------------------- Misc ----------------------------- */

export function randomString(length: number): string {
  return randomBytes(Math.ceil(length * 0.75)).toString('base64url').slice(0, length)
}

export function maskContact(v: string): string {
  if (v.length <= 4) return '••••'
  return `${'•'.repeat(Math.max(3, v.length - 4))}${v.slice(-4)}`
}
