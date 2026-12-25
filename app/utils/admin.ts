/**
 * Wrapper around $fetch for admin API calls.
 * - During SSR it forwards the incoming request cookies via useRequestFetch so admin pages render with the session.
 * - On an expired/invalid session it clears local session state and returns the user to the login screen.
 */
export async function adminFetch<T>(url: string, options: Parameters<typeof $fetch>[1] = {}): Promise<T> {
  let fetcher: typeof $fetch = $fetch
  if (import.meta.server) {
    try {
      fetcher = useRequestFetch() as unknown as typeof $fetch
    } catch {
      fetcher = $fetch
    }
  }
  try {
    return await fetcher<T>(url, options)
  } catch (err: unknown) {
    const e = err as { statusCode?: number; status?: number; response?: { status?: number } }
    const status = e?.statusCode ?? e?.status ?? e?.response?.status
    if (status === 401 && import.meta.client && !url.startsWith('/api/auth/login')) {
      try {
        const auth = useAdminAuth()
        auth.user.value = null
        auth.loaded.value = false
      } catch {
        /* ignore */
      }
      const here = window.location.pathname + window.location.search
      if (!here.startsWith('/admin/login')) {
        window.location.assign(`/admin/login?redirect=${encodeURIComponent(here)}&expired=1`)
      }
    }
    throw err
  }
}

/** Build a query string from a params object, omitting empty values. */
export function toQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined || v === '' || v === false) continue
    sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function todayInputValue(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/* ------------------------------ Image uploads ------------------------------ */

export const IMAGE_ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const IMAGE_ACCEPTED_ATTR = IMAGE_ACCEPTED.join(',')
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const IMAGE_MAX_FILES_PER_UPLOAD = 8

/** Client-side pre-check before uploading. Returns valid files and human-readable messages for rejected ones. */
export function checkImageFiles(files: File[]): { valid: File[]; errors: string[] } {
  const valid: File[] = []
  const errors: string[] = []
  for (const f of files) {
    const typeOk = IMAGE_ACCEPTED.includes(f.type) || /\.(jpe?g|png|webp|gif)$/i.test(f.name)
    if (!typeOk) {
      errors.push(`${f.name}: only JPG, PNG, WEBP or GIF images are allowed.`)
      continue
    }
    if (f.size > IMAGE_MAX_BYTES) {
      errors.push(`${f.name} is ${formatBytes(f.size)} — the maximum image size is ${formatBytes(IMAGE_MAX_BYTES)}.`)
      continue
    }
    valid.push(f)
  }
  return { valid, errors }
}

/** Upload one or more images through the admin upload endpoint (chunks of 8). Returns the stored URLs. */
export async function uploadImages(files: File[]): Promise<string[]> {
  const urls: string[] = []
  for (let i = 0; i < files.length; i += IMAGE_MAX_FILES_PER_UPLOAD) {
    const chunk = files.slice(i, i + IMAGE_MAX_FILES_PER_UPLOAD)
    const fd = new FormData()
    for (const f of chunk) fd.append('files', f, f.name)
    const res = await adminFetch<{ ok: boolean; urls: string[] }>('/api/admin/upload', { method: 'POST', body: fd })
    urls.push(...(res.urls || []))
  }
  return urls
}

/** URL-safe slug preview (the server guarantees uniqueness when saving). */
export function slugify(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
}

/** Simple client-side email check used by admin forms (the server still validates). */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((value || '').trim())
}
