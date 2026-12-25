import type { EnquiryType } from '~~/shared/types'

export interface EnquiryContext {
  type: EnquiryType
  product_id?: string | null
  product_name?: string
  service_id?: string | null
  service_name?: string
  subject?: string
  message?: string
  quantity?: number
}

/** Global UI overlay state shared by the storefront layout and pages. */
export function useUi() {
  const quickViewSlug = useState<string | null>('ui-quickview', () => null)
  const enquiry = useState<EnquiryContext & { open: boolean }>('ui-enquiry', () => ({ open: false, type: 'general' }))
  const testimonialOpen = useState<boolean>('ui-testimonial', () => false)
  const searchOpen = useState<boolean>('ui-search', () => false)
  const mobileMenuOpen = useState<boolean>('ui-mobile-menu', () => false)

  function openQuickView(slug: string) {
    quickViewSlug.value = slug
  }
  function closeQuickView() {
    quickViewSlug.value = null
  }
  function openEnquiry(ctx: Partial<EnquiryContext> = {}) {
    enquiry.value = { type: 'general', ...ctx, open: true }
  }
  function closeEnquiry() {
    enquiry.value = { ...enquiry.value, open: false }
  }
  function openTestimonial() {
    testimonialOpen.value = true
  }
  function closeTestimonial() {
    testimonialOpen.value = false
  }

  return {
    quickViewSlug,
    enquiry,
    testimonialOpen,
    searchOpen,
    mobileMenuOpen,
    openQuickView,
    closeQuickView,
    openEnquiry,
    closeEnquiry,
    openTestimonial,
    closeTestimonial
  }
}
