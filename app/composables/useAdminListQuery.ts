/**
 * Keeps admin list filters in sync with the URL query string.
 * Default values are omitted from the URL, and changing any filter resets `page` unless told otherwise.
 */
export function useAdminListQuery<T extends Record<string, string>>(defaults: T) {
  const route = useRoute()
  const router = useRouter()
  const keys = Object.keys(defaults) as Array<keyof T>

  const query = computed(() => {
    const out = {} as Record<keyof T, string>
    for (const k of keys) {
      const raw = route.query[String(k)]
      const v = typeof raw === 'string' ? raw : Array.isArray(raw) ? String(raw[0] ?? '') : ''
      out[k] = (v || defaults[k]) as T[keyof T]
    }
    return out
  })

  function set(patch: Partial<Record<keyof T, string | number | null | undefined>>, opts: { resetPage?: boolean } = {}) {
    const next: Record<string, string> = {}
    for (const [k, v] of Object.entries(route.query)) {
      if (typeof v === 'string' && v !== '') next[k] = v
      else if (Array.isArray(v) && v[0]) next[k] = String(v[0])
    }
    for (const [k, v] of Object.entries(patch)) {
      const key = String(k)
      const fallback = defaults[k as keyof T]
      if (v === undefined || v === null || v === '' || String(v) === fallback) delete next[key]
      else next[key] = String(v)
    }
    if (opts.resetPage !== false) delete next.page
    router.push({ path: route.path, query: next })
  }

  return { query, set }
}
