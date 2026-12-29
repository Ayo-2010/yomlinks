import type { MaybeRefOrGetter } from 'vue'
import type { HoursEntry, SiteSettings } from '~~/shared/types'

type JsonLdNode = Record<string, unknown>
type SeoValue = MaybeRefOrGetter<string | null | undefined>

export interface SeoBreadcrumb {
  name: string
  url?: string
  path?: string
}

export interface PageSeoOptions {
  title: SeoValue
  description: SeoValue
  /** Clean path (no query string), e.g. `/shop` or `/products/my-laptop`. */
  path: SeoValue
  /** Optional share image path or absolute URL. SVG images fall back to the PNG social card. */
  image?: SeoValue
  /** Open Graph object type. Defaults to `website`. */
  type?: MaybeRefOrGetter<'website' | 'article' | null | undefined>
  /** Schema.org page type. Defaults to `WebPage`. */
  pageType?: SeoValue
  robots?: SeoValue
  breadcrumbs?: MaybeRefOrGetter<SeoBreadcrumb[] | null | undefined>
  mainEntity?: MaybeRefOrGetter<JsonLdNode | JsonLdNode[] | null | undefined>
  schema?: MaybeRefOrGetter<JsonLdNode | JsonLdNode[] | null | undefined>
  /** Include the LocalBusiness/ComputerStore node (home, contact and about pages). */
  includeStore?: boolean
  /** Include the site-wide Organization + WebSite nodes. Defaults to true. */
  includeSite?: boolean
  datePublished?: SeoValue
  dateModified?: SeoValue
}

const DEFAULT_OG_IMAGE = '/images/og-cover.png'
const DEFAULT_DESCRIPTION =
  'Yomlinks supplies laptops, desktops, accessories, printers and computer components, with expert repairs, upgrades and business technology support.'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const DAY_ALIASES: Record<string, string> = {
  mon: 'Monday',
  monday: 'Monday',
  tue: 'Tuesday',
  tues: 'Tuesday',
  tuesday: 'Tuesday',
  wed: 'Wednesday',
  weds: 'Wednesday',
  wednesday: 'Wednesday',
  thu: 'Thursday',
  thur: 'Thursday',
  thurs: 'Thursday',
  thursday: 'Thursday',
  fri: 'Friday',
  friday: 'Friday',
  sat: 'Saturday',
  saturday: 'Saturday',
  sun: 'Sunday',
  sunday: 'Sunday'
}
const DAY_PATTERN = 'mon(?:day)?|tues?(?:day)?|wed(?:s|nesday)?|thur?s?(?:day)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?'

export function siteBaseUrl(): string {
  return String(useRuntimeConfig().public.siteUrl || 'http://localhost:3000').replace(/\/+$/, '')
}

/** Turn a root-relative path into an absolute URL on the configured site origin. */
export function absoluteSiteUrl(pathOrUrl: string | null | undefined, base = siteBaseUrl()): string {
  const raw = String(pathOrUrl || '').trim()
  if (!raw) return `${base}/`
  if (/^https?:\/\//i.test(raw)) return raw
  return `${base}${raw.startsWith('/') ? raw : `/${raw}`}`
}

function canonicalFromPath(path: string | null | undefined, base: string): string {
  const raw = String(path || '/').trim() || '/'
  if (/^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, '') || base
  const clean = (raw.split(/[?#]/)[0] || '/').replace(/\/+$/, '')
  return `${base}${clean && clean.startsWith('/') ? clean : `/${clean}`}` || `${base}/`
}

function shareImageFrom(raw: string | null | undefined, base: string): string {
  const value = String(raw || '').trim() || DEFAULT_OG_IMAGE
  const absolute = /^https?:\/\//i.test(value) ? value : `${base}${value.startsWith('/') ? value : `/${value}`}`
  // Most social crawlers do not render SVG previews; fall back to the rasterised card.
  return /\.svg(?:[?#]|$)/i.test(absolute) ? `${base}${DEFAULT_OG_IMAGE}` : absolute
}

function cleanText(value: unknown, max = 300): string {
  const text = String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= max) return text
  return `${text.slice(0, Math.max(0, max - 1)).replace(/\s+\S*$/, '')}…`
}

function dayUri(day: string): string {
  return `https://schema.org/${day}`
}

function parseDays(days: string): string[] {
  const raw = (days || '').toLowerCase().trim()
  if (!raw) return []
  if (/\b(daily|every ?day|all week|7 days)\b/.test(raw)) return [...DAY_ORDER]
  if (/\bweekdays?\b/.test(raw)) return DAY_ORDER.slice(0, 5)
  if (/\bweekends?\b/.test(raw)) return ['Saturday', 'Sunday']

  const range = raw.match(new RegExp(`\\b(${DAY_PATTERN})\\b\\s*(?:–|—|-|to|through|thru)\\s*\\b(${DAY_PATTERN})\\b`))
  if (range) {
    const start = DAY_ALIASES[range[1]!]
    const end = DAY_ALIASES[range[2]!]
    if (start && end) {
      const a = DAY_ORDER.indexOf(start)
      const b = DAY_ORDER.indexOf(end)
      if (a <= b) return DAY_ORDER.slice(a, b + 1)
      return [...DAY_ORDER.slice(a), ...DAY_ORDER.slice(0, b + 1)]
    }
  }

  const found: string[] = []
  const re = new RegExp(`\\b(${DAY_PATTERN})\\b`, 'g')
  let match: RegExpExecArray | null
  while ((match = re.exec(raw))) {
    const day = DAY_ALIASES[match[1]!]
    if (day && !found.includes(day)) found.push(day)
  }
  return DAY_ORDER.filter((d) => found.includes(d))
}

function parseClock(part: string): string | null {
  const m = (part || '').trim().match(/^(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)?\.?$/i)
  if (!m) return null
  let hour = Number(m[1])
  const minute = Math.min(59, Number(m[2] || 0))
  const suffix = (m[3] || '').toLowerCase()
  if (suffix === 'pm' && hour < 12) hour += 12
  if (suffix === 'am' && hour === 12) hour = 0
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function parseTimeRange(time: string): { opens: string; closes: string } | null {
  if (!time || /closed/i.test(time)) return null
  const parts = time.split(/\s*(?:–|—|-|to|until)\s*/i).filter(Boolean)
  if (parts.length < 2) return null
  const opens = parseClock(parts[0]!)
  const closes = parseClock(parts[1]!)
  return opens && closes ? { opens, closes } : null
}

function openingHoursSchema(hours: HoursEntry[] | undefined): JsonLdNode[] {
  const out: JsonLdNode[] = []
  for (const entry of hours || []) {
    const days = parseDays(entry.days)
    const range = parseTimeRange(entry.time)
    if (!days.length || !range) continue
    out.push({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: days.map(dayUri),
      opens: range.opens,
      closes: range.closes
    })
  }
  return out
}

function postalAddress(address: string | undefined): JsonLdNode | undefined {
  const value = cleanText(address, 200)
  if (!value) return undefined
  return {
    '@type': 'PostalAddress',
    streetAddress: value,
    addressLocality: 'Lagos',
    addressRegion: 'Lagos',
    addressCountry: 'NG'
  }
}

function socialProfiles(site: SiteSettings): string[] {
  const s = site.socials || { facebook: '', instagram: '', x: '', linkedin: '' }
  return [s.facebook, s.instagram, s.x, s.linkedin].map((v) => String(v || '').trim()).filter(Boolean)
}

function logoUrl(site: SiteSettings, base: string): string {
  return site.logoUrl ? absoluteSiteUrl(site.logoUrl, base) : absoluteSiteUrl('/favicon.svg', base)
}

function organizationSchema(site: SiteSettings, base: string): JsonLdNode {
  const name = site.businessName || 'Yomlinks'
  const phone = cleanText(site.phone, 40) || undefined
  const email = cleanText(site.email, 120) || undefined
  return {
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name,
    url: `${base}/`,
    logo: {
      '@type': 'ImageObject',
      url: logoUrl(site, base)
    },
    image: absoluteSiteUrl(DEFAULT_OG_IMAGE, base),
    description: site.tagline || DEFAULT_DESCRIPTION,
    telephone: phone,
    email,
    address: postalAddress(site.address),
    sameAs: socialProfiles(site).length ? socialProfiles(site) : undefined,
    contactPoint: phone || email
      ? [
          {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            telephone: phone,
            email,
            areaServed: 'NG',
            availableLanguage: ['en']
          }
        ]
      : undefined
  }
}

function websiteSchema(site: SiteSettings, base: string): JsonLdNode {
  const name = site.businessName || 'Yomlinks'
  return {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name,
    description: site.tagline || DEFAULT_DESCRIPTION,
    publisher: { '@id': `${base}/#organization` },
    inLanguage: 'en-NG',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${base}/shop?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  }
}

function storeSchema(site: SiteSettings, commerce: { currency?: string; paystackEnabled?: boolean; bankTransferEnabled?: boolean; payOnPickupEnabled?: boolean }, base: string): JsonLdNode {
  const name = site.businessName || 'Yomlinks'
  const payment: string[] = []
  if (commerce.payOnPickupEnabled) payment.push('Cash', 'POS on pickup')
  if (commerce.bankTransferEnabled) payment.push('Bank Transfer')
  if (commerce.paystackEnabled) payment.push('Card', 'Paystack')
  const opening = openingHoursSchema(site.hours)
  return {
    '@type': 'ComputerStore',
    '@id': `${base}/#store`,
    name,
    url: `${base}/`,
    image: absoluteSiteUrl(DEFAULT_OG_IMAGE, base),
    logo: {
      '@type': 'ImageObject',
      url: logoUrl(site, base)
    },
    description: site.tagline || DEFAULT_DESCRIPTION,
    telephone: cleanText(site.phone, 40) || undefined,
    email: cleanText(site.email, 120) || undefined,
    address: postalAddress(site.address),
    sameAs: socialProfiles(site).length ? socialProfiles(site) : undefined,
    openingHoursSpecification: opening.length ? opening : undefined,
    priceRange: '₦₦',
    currenciesAccepted: commerce.currency || 'NGN',
    paymentAccepted: payment.length ? payment.join(', ') : undefined,
    areaServed: [
      { '@type': 'City', name: 'Lagos' },
      { '@type': 'Country', name: 'Nigeria' }
    ],
    parentOrganization: { '@id': `${base}/#organization` }
  }
}

function toNodes(value: unknown): JsonLdNode[] {
  if (!value) return []
  if (Array.isArray(value)) return value.flatMap(toNodes)
  if (typeof value !== 'object') return []
  const obj = value as JsonLdNode
  if (Array.isArray(obj['@graph'])) return toNodes(obj['@graph'])
  return [obj]
}

/** Safely embed JSON-LD inside a script tag (prevents closing-tag breakout). */
function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/** Strip the tiny markdown subset used on content pages for plain-text schema values. */
function plainText(value: string): string {
  return String(value || '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\[(.+?)\]\((?:https?:\/\/|\/)[^\s)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Extract question/answer pairs from the content-page markdown subset.
 * FAQ bodies use `## Section` headings followed by a question line and its answer paragraph(s).
 */
export function extractFaqItems(markdown: string): Array<{ question: string; answer: string }> {
  const lines = String(markdown || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
  const items: Array<{ question: string; answer: string }> = []
  let question = ''
  let answerParts: string[] = []

  const flush = () => {
    const q = plainText(question)
    const a = plainText(answerParts.join(' '))
    if (q && a) items.push({ question: q, answer: a })
    question = ''
    answerParts = []
  }

  for (const line of lines) {
    if (!line) continue
    if (/^#{1,6}\s+/.test(line)) {
      flush()
      continue
    }
    const isQuestion = line.endsWith('?')
    if (isQuestion && (!question || answerParts.length)) {
      flush()
      question = line
      continue
    }
    if (question) answerParts.push(line)
  }
  flush()
  return items
}

/** Build the `mainEntity` array for a schema.org FAQPage. */
export function buildFaqMainEntity(markdown: string): JsonLdNode[] {
  return extractFaqItems(markdown).map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer
    }
  }))
}

/**
 * Sets canonical URL, Open Graph/Twitter metadata and a JSON-LD graph for a page.
 * All arguments accept refs or getters so metadata stays reactive during client navigation.
 */
export function usePageSeo(options: PageSeoOptions) {
  const { site, commerce } = useSite()
  const base = siteBaseUrl()

  const title = computed(() => cleanText(toValue(options.title), 140))
  const description = computed(() => cleanText(toValue(options.description) || site.value.tagline || DEFAULT_DESCRIPTION, 300))
  // Capture the runtime config while the Nuxt context is active; metadata getters run later.
  const canonical = computed(() => canonicalFromPath(toValue(options.path), base))
  const image = computed(() => shareImageFrom(toValue(options.image), base))
  const ogType = computed<'website' | 'article'>(() => (toValue(options.type) === 'article' ? 'article' : 'website'))
  const pageType = computed(() => cleanText(toValue(options.pageType) || 'WebPage', 60))
  const robots = computed(
    () => cleanText(toValue(options.robots) || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1', 120)
  )
  const indexable = computed(() => !/\bnoindex\b/i.test(robots.value))
  const brand = computed(() => site.value.businessName || 'Yomlinks')
  const socialTitle = computed(() => {
    if (!title.value) return brand.value
    return title.value.toLowerCase().includes(brand.value.toLowerCase()) ? title.value : `${title.value} · ${brand.value}`
  })

  const breadcrumbNodes = computed<JsonLdNode[]>(() => {
    const items = toValue(options.breadcrumbs)
    if (!items?.length) return []
    return items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: cleanText(item.name, 160),
      item: absoluteSiteUrl(item.url || item.path || '/', base)
    }))
  })

  const graph = computed<JsonLdNode[]>(() => {
    const nodes: JsonLdNode[] = []
    const includeSite = options.includeSite !== false

    if (includeSite) {
      nodes.push(organizationSchema(site.value, base))
      nodes.push(websiteSchema(site.value, base))
    }
    if (options.includeStore) nodes.push(storeSchema(site.value, commerce.value, base))

    const mainEntity = toValue(options.mainEntity)
    const datePublished = cleanText(toValue(options.datePublished), 40)
    const dateModified = cleanText(toValue(options.dateModified), 40)

    const pageNode: JsonLdNode = {
      '@type': pageType.value || 'WebPage',
      '@id': `${canonical.value}#webpage`,
      url: canonical.value,
      name: socialTitle.value,
      description: description.value,
      isPartOf: { '@id': `${base}/#website` },
      about: { '@id': `${base}/#organization` },
      inLanguage: 'en-NG',
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: image.value
      },
      breadcrumb: breadcrumbNodes.value.length ? { '@id': `${canonical.value}#breadcrumb` } : undefined,
      mainEntity: mainEntity || undefined,
      datePublished: datePublished || undefined,
      dateModified: dateModified || undefined
    }
    nodes.push(pageNode)

    if (breadcrumbNodes.value.length) {
      nodes.push({
        '@type': 'BreadcrumbList',
        '@id': `${canonical.value}#breadcrumb`,
        itemListElement: breadcrumbNodes.value
      })
    }

    nodes.push(...toNodes(toValue(options.schema)))
    return nodes
  })

  useSeoMeta({
    title: () => title.value,
    description: () => description.value,
    robots: () => robots.value,
    ogType: () => ogType.value,
    ogSiteName: () => brand.value,
    ogLocale: 'en_NG',
    ogTitle: () => socialTitle.value,
    ogDescription: () => description.value,
    ogUrl: () => canonical.value,
    ogImage: () => image.value,
    ogImageAlt: () => socialTitle.value,
    twitterCard: 'summary_large_image',
    twitterTitle: () => socialTitle.value,
    twitterDescription: () => description.value,
    twitterImage: () => image.value
  })

  // noindex pages (e.g. search results) should not send conflicting canonical or schema signals.
  useHead(() => ({
    link: indexable.value ? [{ rel: 'canonical', href: canonical.value }] : [],
    script: indexable.value
      ? [
          {
            key: 'yomlinks-jsonld',
            type: 'application/ld+json',
            innerHTML: serializeJsonLd({
              '@context': 'https://schema.org',
              '@graph': graph.value
            })
          }
        ]
      : []
  }))
}
