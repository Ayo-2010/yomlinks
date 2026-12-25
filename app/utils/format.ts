import type { Product } from '~~/shared/types'

/** Format an amount in Naira (or the configured currency symbol). */
export function formatMoney(value: number | null | undefined, symbol = '₦'): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return `${symbol}0`
  return `${symbol}${Math.round(n).toLocaleString('en-NG')}`
}

export function formatNumber(value: number | null | undefined): string {
  return Number(value ?? 0).toLocaleString('en-NG')
}

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = {}): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', ...opts })
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })}`
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return '—'
  const diff = Date.now() - then
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(iso)
}

export function initials(name: string): string {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

export function discountPercent(price: number, previous: number | null | undefined): number | null {
  if (!previous || previous <= price) return null
  return Math.round(((previous - price) / previous) * 100)
}

export function productBadges(p: Product): Array<{ label: string; class: string }> {
  const badges: Array<{ label: string; class: string }> = []
  if (p.stock_status === 'out_of_stock') badges.push({ label: 'Out of Stock', class: 'bg-slate-800 text-white' })
  else if (p.stock_status === 'low_stock') badges.push({ label: 'Limited Stock', class: 'bg-amber-500 text-white' })
  if (p.discount_percent && p.show_discount_badge) badges.push({ label: `-${p.discount_percent}%`, class: 'bg-red-600 text-white' })
  if (p.is_new_arrival) badges.push({ label: 'New Arrival', class: 'bg-cyan-500 text-white' })
  if (p.is_best_seller) badges.push({ label: 'Best Seller', class: 'bg-ink text-white' })
  if (p.is_featured && !p.is_best_seller && !p.is_new_arrival) badges.push({ label: 'Featured', class: 'bg-blue-600 text-white' })
  return badges
}

const CATEGORY_ICONS: Record<string, string> = {
  computers: 'Laptop',
  'business-laptops': 'Laptop',
  'gaming-laptops': 'Gamepad2',
  'desktop-computers': 'PcCase',
  'all-in-one-pcs': 'Monitor',
  workstations: 'Server',
  accessories: 'Keyboard',
  keyboards: 'Keyboard',
  mice: 'Mouse',
  monitors: 'Monitor',
  headphones: 'Headset',
  'laptop-bags': 'ShoppingBag',
  'laptop-chargers': 'Plug',
  'usb-hubs': 'Usb',
  'external-storage': 'HardDrive',
  webcams: 'Webcam',
  printers: 'Printer',
  'inkjet-printers': 'Printer',
  'laser-printers': 'Printer',
  'multifunction-printers': 'Printer',
  scanners: 'ScanLine',
  toners: 'Package',
  'ink-cartridges': 'Package',
  'printing-accessories': 'Package',
  components: 'Cpu',
  'graphics-cards': 'Gamepad2',
  'memory-ram': 'MemoryStick',
  'power-supplies': 'Plug',
  networking: 'Router',
  routers: 'Router',
  switches: 'Network',
  modems: 'Wifi',
  'network-accessories': 'Cable',
  storage: 'HardDrive',
  'office-equipment': 'Projector',
  projectors: 'Projector'
}

/** Pick a representative icon for a category slug (categories don't store icons in the database). */
export function categoryIcon(slug: string | null | undefined): string {
  return CATEGORY_ICONS[slug || ''] ?? 'Boxes'
}

export function resolveImage(url: string | null | undefined, fallback = '/images/categories/computers.svg'): string {
  return url && url.trim() ? url : fallback
}

/** Build a WhatsApp deep link with a pre-filled message. */
export function whatsappLink(number: string, message: string): string {
  const digits = (number || '').replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function telLink(number: string): string {
  return `tel:${(number || '').replace(/[^\d+]/g, '')}`
}

/** Turn a YouTube/Vimeo/Google Maps-friendly query into an embed URL. */
export function mapEmbedUrl(query: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query || 'Lagos, Nigeria')}&output=embed`
}

/** Render the tiny markdown subset used by content pages into safe HTML. */
export function renderBasicMarkdown(md: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const inline = (s: string) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2" rel="noopener">$1</a>')
  const lines = (md || '').replace(/\r\n/g, '\n').split('\n')
  const html: string[] = []
  let listOpen = false
  const closeList = () => {
    if (listOpen) {
      html.push('</ul>')
      listOpen = false
    }
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      closeList()
      continue
    }
    if (line.startsWith('### ')) {
      closeList()
      html.push(`<h3>${inline(line.slice(4))}</h3>`)
    } else if (line.startsWith('## ')) {
      closeList()
      html.push(`<h2>${inline(line.slice(3))}</h2>`)
    } else if (line.startsWith('# ')) {
      closeList()
      html.push(`<h2>${inline(line.slice(2))}</h2>`)
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!listOpen) {
        html.push('<ul>')
        listOpen = true
      }
      html.push(`<li>${inline(line.slice(2))}</li>`)
    } else {
      closeList()
      html.push(`<p>${inline(line)}</p>`)
    }
  }
  closeList()
  return html.join('\n')
}
