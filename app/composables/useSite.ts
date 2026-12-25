import type { PublicBootstrap } from '~~/shared/types'

const EMPTY: PublicBootstrap = {
  site: {
    businessName: 'Yomlinks',
    tagline: 'Computers, Accessories & Technology Services',
    logoUrl: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    mapQuery: '',
    hours: [],
    socials: { facebook: '', instagram: '', x: '', linkedin: '' }
  },
  content: {
    footer: { about: '', newsletter_text: '', copyright: '' },
    about: {
      hero_title: '',
      hero_text: '',
      story_title: 'Our story',
      story: [],
      mission: '',
      vision: '',
      values: [],
      difference: [],
      expertise: []
    },
    contact: { title: 'Talk to our team', description: '' },
    repairs_page: { title: 'Computer repair & technical services', description: '' },
    services_page: { title: 'Services built around your technology', description: '' }
  },
  commerce: {
    currency: 'NGN',
    symbol: '₦',
    checkoutEnabled: true,
    paystackEnabled: false,
    bankTransferEnabled: true,
    payOnPickupEnabled: true,
    deliveryEnabled: true,
    bankDetails: '',
    shippingFee: 0,
    freeShippingThreshold: 0,
    deliveryInfo: ''
  },
  categories: [],
  brands: []
}

/** Shared storefront bootstrap data (settings, navigation categories, brands). Fetched once and reused. */
export function useBootstrap() {
  return useFetch<PublicBootstrap>('/api/public/bootstrap', {
    key: 'public-bootstrap',
    default: () => EMPTY,
    getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key] ?? nuxtApp.static.data[key]
  })
}

/** Convenience accessor for frequently used storefront values. */
export function useSite() {
  const { data } = useBootstrap()
  const site = computed(() => data.value.site)
  const content = computed(() => data.value.content)
  const commerce = computed(() => data.value.commerce)
  const symbol = computed(() => data.value.commerce.symbol || '₦')
  const categories = computed(() => data.value.categories)
  const brands = computed(() => data.value.brands)
  const money = (v: number | null | undefined) => formatMoney(v, symbol.value)
  return { bootstrap: data, site, content, commerce, symbol, categories, brands, money }
}
