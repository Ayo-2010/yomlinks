import type { AppSettings, CommerceSettings, ContentSettings, SiteSettings, PublicBootstrap, Category, Brand } from '~~/shared/types'

export const DEFAULT_SITE: SiteSettings = {
  businessName: 'Yomlinks',
  tagline: 'Computers, Accessories & Technology Services',
  logoUrl: '',
  phone: '+234 800 000 0000',
  whatsapp: '2348000000000',
  email: 'hello@yomlinks.ng',
  address: 'Computer Village, Ikeja, Lagos, Nigeria',
  mapQuery: 'Computer Village, Ikeja, Lagos, Nigeria',
  hours: [
    { days: 'Monday – Friday', time: '9:00 AM – 6:00 PM' },
    { days: 'Saturday', time: '10:00 AM – 4:00 PM' },
    { days: 'Sunday', time: 'Closed' }
  ],
  socials: { facebook: '', instagram: '', x: '', linkedin: '' }
}

export const DEFAULT_CONTENT: ContentSettings = {
  hero: {
    eyebrow: 'Computers · Accessories · Printers · Repairs',
    heading: 'Power Your Productivity with the Right Technology.',
    highlight: 'Right Technology.',
    description:
      'Discover quality laptops, computers, accessories, and printing solutions. Get reliable products, expert technical support, and professional repair services all in one place.',
    primary_label: 'Explore Products',
    primary_href: '/shop',
    secondary_label: 'Book a Repair',
    secondary_href: '/repairs',
    badge_title: 'Expert technical support',
    badge_text: 'Repairs, upgrades & setup by experienced technicians'
  },
  trust: [
    { icon: 'ShieldCheck', title: 'Quality Products', text: 'Carefully selected devices from trusted brands, with clear condition and warranty details.' },
    { icon: 'Wrench', title: 'Professional Repairs', text: 'Hardware and software repairs handled by experienced technicians.' },
    { icon: 'Headset', title: 'Expert Technical Support', text: 'Straight answers and practical advice before and after you buy.' },
    { icon: 'HeartHandshake', title: 'Reliable Customer Service', text: 'Clear updates from enquiry to delivery or repair collection.' }
  ],
  categories_intro: {
    title: 'Shop by category',
    description: 'Everything you need for work, study, gaming and business — organised so you can find it fast.'
  },
  featured_intro: {
    title: 'Featured products',
    description: 'Hand-picked laptops, accessories and office equipment our team recommends right now.'
  },
  why: {
    title: 'Why choose Yomlinks',
    description: 'We combine a carefully curated product range with the technical know-how to keep your devices running at their best.',
    items: [
      { icon: 'Laptop', title: 'Quality Technology', text: 'Carefully selected computers and accessories to meet different needs and budgets.' },
      { icon: 'Wrench', title: 'Expert Repairs', text: 'Professional technical assistance for computer hardware and software problems.' },
      { icon: 'MessagesSquare', title: 'Customer Support', text: 'Assistance in choosing the right products and finding suitable solutions.' },
      { icon: 'Wallet', title: 'Affordable Solutions', text: 'Technology solutions for individuals, students, businesses, and organisations.' }
    ]
  },
  repairs: {
    title: 'Your Device Deserves Expert Care.',
    description: 'From hardware replacements to software troubleshooting, get professional support to keep your devices running smoothly.'
  },
  brands: {
    title: 'Brands we work with',
    description: 'We supply and service products from the brands our customers trust.'
  },
  testimonials: {
    title: 'What our customers say',
    description: 'Real feedback from customers who have bought from us or used our repair services.'
  },
  final_cta: {
    heading: 'Looking for the Right Technology Solution?',
    description: "Whether you need a new laptop, computer accessories, printing equipment, or professional repairs, we're ready to help.",
    primary_label: 'Browse Products',
    primary_href: '/shop',
    secondary_label: 'Contact Us',
    secondary_href: '/contact'
  },
  footer: {
    about: 'Yomlinks is a computer retail and technology services business supplying laptops, desktops, accessories, printers and components, backed by professional repair and support services.',
    newsletter_text: 'Occasional updates on new arrivals and special offers. No spam.',
    copyright: ''
  },
  about: {
    hero_title: 'Technology you can rely on, from people who understand it.',
    hero_text:
      'Yomlinks helps individuals, students, businesses and organisations choose, buy and maintain the right technology — from a single laptop to a complete office setup.',
    story_title: 'Our story',
    story: [
      'Yomlinks began with a simple observation: buying a computer should not feel like a gamble. Too often, customers are sold the wrong device, given vague answers about condition and warranty, or left without support once the sale is complete.',
      'We set out to do things differently. We source quality new and pre-owned devices, describe them honestly, and stand behind every sale with practical technical support. Over time, our workshop grew alongside our storefront, because the same customers who bought from us also needed upgrades, repairs and advice.',
      'Today, Yomlinks serves walk-in customers, online shoppers and businesses — supplying laptops, desktops, accessories, printers and components, and keeping them running with reliable repair and maintenance services.'
    ],
    mission:
      'To make quality technology accessible, affordable and dependable for every customer — through honest advice, well-chosen products and expert technical support.',
    vision:
      'To be the most trusted technology retail and service partner for individuals and businesses in the communities we serve.',
    values: [
      { title: 'Integrity', text: 'We describe every product accurately and give honest recommendations, even when the cheaper option is the better one for you.' },
      { title: 'Expertise', text: 'Our team stays current on hardware and software so we can diagnose problems properly and recommend solutions that last.' },
      { title: 'Customer first', text: 'We listen, respond promptly and follow through — before the sale, during the repair and after.' },
      { title: 'Quality', text: 'We choose products and components we would be comfortable using ourselves, and we do not cut corners on repairs.' }
    ],
    difference: [
      { title: 'Clear product condition', text: 'Know exactly whether a device is brand new, UK used or refurbished, with the warranty stated upfront.' },
      { title: 'One partner for buying and fixing', text: 'Buy your device, upgrade it, maintain it and repair it in the same place.' },
      { title: 'Practical business support', text: 'We advise on office equipment, networking and bulk purchases so organisations get setups that work.' }
    ],
    expertise: [
      'Laptop and desktop sales for home, study, business and gaming',
      'Accessories, peripherals and genuine components',
      'Printers, scanners and office equipment supply',
      'Hardware repairs, upgrades and part replacements',
      'Operating system installation, software setup and troubleshooting',
      'Data recovery and preventive maintenance'
    ]
  },
  contact: {
    title: 'Talk to our team',
    description: 'Questions about a product, a repair or a bulk order? Send a message, call, or reach us on WhatsApp — we usually respond during business hours.'
  },
  repairs_page: {
    title: 'Computer repair & technical services',
    description: 'From cracked screens and failing batteries to slow systems and printer faults — book a repair and track its progress online.'
  },
  services_page: {
    title: 'Services built around your technology',
    description: 'Professional repairs, upgrades, installations and business support delivered by technicians who care about doing the job properly.'
  }
}

export const DEFAULT_COMMERCE: CommerceSettings = {
  currency: 'NGN',
  symbol: '₦',
  checkoutEnabled: true,
  paystackEnabled: false,
  bankTransferEnabled: true,
  payOnPickupEnabled: true,
  deliveryEnabled: true,
  bankDetails: 'Bank name: (update in admin settings)\nAccount name: Yomlinks\nAccount number: 0000000000',
  shippingFee: 5000,
  freeShippingThreshold: 500000,
  deliveryInfo: 'Delivery is available within Lagos and nationwide via trusted couriers. Orders are dispatched after payment confirmation.',
  defaultLowStock: 3,
  defaultWarranty: '3 months warranty',
  showOutOfStock: false
}

const GROUPS = ['site', 'content', 'commerce'] as const
export type SettingsGroup = (typeof GROUPS)[number]

function deepMerge<T>(base: T, override: unknown): T {
  if (override === null || override === undefined) return base
  if (Array.isArray(base) || Array.isArray(override)) return (override ?? base) as T
  if (typeof base === 'object' && typeof override === 'object') {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) }
    for (const [k, v] of Object.entries(override as Record<string, unknown>)) {
      out[k] = k in out ? deepMerge((base as Record<string, unknown>)[k], v) : v
    }
    return out as T
  }
  return (override === undefined ? base : override) as T
}

export function getSettings(): AppSettings {
  const rows = all<{ key: string; value: string }>('SELECT key, value FROM settings')
  const stored: Record<string, unknown> = {}
  for (const r of rows) stored[r.key] = parseJson<unknown>(r.value, {})
  return {
    site: deepMerge(DEFAULT_SITE, stored.site),
    content: deepMerge(DEFAULT_CONTENT, stored.content),
    commerce: deepMerge(DEFAULT_COMMERCE, stored.commerce)
  }
}

export function saveSettingsGroup(group: SettingsGroup, patch: unknown): AppSettings {
  const current = getSettings()
  const merged = deepMerge(current[group], patch)
  run(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [group, JSON.stringify(merged), nowIso()]
  )
  return getSettings()
}

export function getPublicSettings() {
  const s = getSettings()
  return { site: s.site, content: s.content, commerce: s.commerce }
}

/* ------------------------- Category helpers ------------------------- */

interface CategoryRow {
  id: string
  parent_id: string | null
  name: string
  slug: string
  description: string
  image_url: string
  display_order: number
  is_active: number
  created_at: string
  updated_at: string
}

export function mapCategory(r: CategoryRow, count = 0): Category {
  return {
    id: r.id,
    parent_id: r.parent_id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    image_url: r.image_url,
    display_order: r.display_order,
    is_active: !!r.is_active,
    product_count: count
  }
}

/** All categories as a nested tree with product counts rolled up to parents. */
export function getCategoryTree(opts: { includeInactive?: boolean; publishedOnly?: boolean } = {}): Category[] {
  const rows = all<CategoryRow>(
    `SELECT * FROM categories ${opts.includeInactive ? '' : 'WHERE is_active = 1'} ORDER BY display_order ASC, name ASC`
  )
  const counts = all<{ category_id: string; c: number }>(
    `SELECT category_id, COUNT(*) AS c FROM products WHERE (${opts.publishedOnly ? 'is_published = 1 AND' : ''} 1=1) GROUP BY category_id`
  )
  const direct = new Map(counts.map((c) => [c.category_id, c.c]))
  const byId = new Map<string, Category>()
  for (const r of rows) byId.set(r.id, { ...mapCategory(r, direct.get(r.id) ?? 0), children: [] })
  const roots: Category[] = []
  for (const cat of byId.values()) {
    if (cat.parent_id && byId.has(cat.parent_id)) {
      byId.get(cat.parent_id)!.children!.push(cat)
    } else {
      roots.push(cat)
    }
  }
  const rollup = (cat: Category): number => {
    let total = direct.get(cat.id) ?? 0
    for (const child of cat.children ?? []) total += rollup(child)
    cat.product_count = total
    return total
  }
  roots.forEach(rollup)
  return roots
}

/** IDs of a category and all its descendants. */
export function getCategoryDescendantIds(slug: string): string[] {
  const root = get<{ id: string }>('SELECT id FROM categories WHERE slug = ?', [slug])
  if (!root) return []
  const rows = all<{ id: string; parent_id: string | null }>('SELECT id, parent_id FROM categories')
  const childrenMap = new Map<string | null, string[]>()
  for (const r of rows) {
    const list = childrenMap.get(r.parent_id) ?? []
    list.push(r.id)
    childrenMap.set(r.parent_id, list)
  }
  const ids: string[] = []
  const walk = (id: string) => {
    ids.push(id)
    for (const c of childrenMap.get(id) ?? []) walk(c)
  }
  walk(root.id)
  return ids
}

export function getBrands(opts: { activeOnly?: boolean } = {}): Brand[] {
  const rows = all<{ id: string; name: string; slug: string; logo_url: string; description: string; display_order: number; is_active: number; product_count: number }>(
    `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.is_published = 1) AS product_count
     FROM brands b ${opts.activeOnly ? 'WHERE b.is_active = 1' : ''} ORDER BY b.display_order ASC, b.name ASC`
  )
  return rows.map((r) => ({ ...r, is_active: !!r.is_active }))
}

export function buildBootstrap(): PublicBootstrap {
  const s = getSettings()
  const hasPaystack = !!useRuntimeConfig().paystackSecretKey
  return {
    site: s.site,
    content: {
      footer: s.content.footer,
      about: s.content.about,
      contact: s.content.contact,
      repairs_page: s.content.repairs_page,
      services_page: s.content.services_page
    },
    commerce: {
      currency: s.commerce.currency,
      symbol: s.commerce.symbol,
      checkoutEnabled: s.commerce.checkoutEnabled,
      paystackEnabled: s.commerce.paystackEnabled && hasPaystack,
      bankTransferEnabled: s.commerce.bankTransferEnabled,
      payOnPickupEnabled: s.commerce.payOnPickupEnabled,
      deliveryEnabled: s.commerce.deliveryEnabled,
      bankDetails: s.commerce.bankDetails,
      shippingFee: s.commerce.shippingFee,
      freeShippingThreshold: s.commerce.freeShippingThreshold,
      deliveryInfo: s.commerce.deliveryInfo
    },
    categories: getCategoryTree({ publishedOnly: true }),
    brands: getBrands({ activeOnly: true }).filter((b) => (b.product_count ?? 0) > 0 || b.logo_url)
  }
}
