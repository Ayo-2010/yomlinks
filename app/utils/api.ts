/** Normalise errors thrown by $fetch / useFetch into a predictable shape. */
export function apiError(err: unknown): { message: string; fields: Record<string, string>; status: number } {
  const e = err as {
    data?: { message?: string; data?: { fields?: Record<string, string> }; fields?: Record<string, string> }
    statusCode?: number
    status?: number
    message?: string
  }
  const fields = e?.data?.data?.fields ?? e?.data?.fields ?? {}
  let message = e?.data?.message || ''
  if (!message) {
    const status = e?.statusCode ?? e?.status
    if (status === 401) message = 'Your session has expired. Please sign in again.'
    else if (status === 403) message = 'You do not have permission to perform this action.'
    else if (status === 404) message = 'The requested item could not be found.'
    else if (status === 429) message = 'Too many requests. Please wait a moment and try again.'
    else if (status && status >= 500) message = 'Something went wrong on our side. Please try again.'
    else message = e?.message && !/fetch|network/i.test(e.message) ? e.message : 'Network error — please check your connection and try again.'
  }
  return { message, fields, status: e?.statusCode ?? e?.status ?? 0 }
}
