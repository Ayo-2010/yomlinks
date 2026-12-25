/** Sends transactional email through Resend when configured. Falls back to logging. */
export async function sendMail(opts: { to: string; subject: string; html: string; text?: string }): Promise<boolean> {
  const config = useRuntimeConfig()
  const apiKey = String(config.resendApiKey || '')
  if (!apiKey) {
    console.info(`[mail:not-configured] To: ${opts.to} | Subject: ${opts.subject}`)
    return false
  }
  try {
    await $fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: {
        from: String(config.mailFrom),
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        text: opts.text ?? opts.html.replace(/<[^>]+>/g, ' ')
      }
    })
    return true
  } catch (err) {
    console.error('[mail:error]', err instanceof Error ? err.message : err)
    return false
  }
}

export function escapeHtml(v: string): string {
  return v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}
