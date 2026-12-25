// Shared domain types & constants used by both the Nitro server and the Vue app.

export type AdminRole = 'super_admin' | 'product_manager' | 'service_manager' | 'customer_support'

export type Permission =
  | 'dashboard:view'
  | 'products:manage'
  | 'categories:manage'
  | 'brands:manage'
  | 'inventory:manage'
  | 'services:manage'
  | 'repairs:manage'
  | 'enquiries:manage'
  | 'orders:manage'
  | 'customers:view'
  | 'testimonials:manage'
  | 'promotions:manage'
  | 'content:manage'
  | 'settings:manage'
  | 'users:manage'
  | 'media:upload'

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[] | ['*']> = {
  super_admin: ['*'],
  product_manager: ['dashboard:view', 'products:manage', 'categories:manage', 'brands:manage', 'inventory:manage', 'media:upload'],
  service_manager: ['dashboard:view', 'services:manage', 'repairs:manage', 'customers:view', 'media:upload'],
  customer_support: ['dashboard:view', 'enquiries:manage', 'orders:manage', 'customers:view', 'testimonials:manage', 'media:upload']
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  product_manager: 'Product Manager',
  service_manager: 'Service Manager',
  customer_support: 'Customer Support'
}

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  super_admin: 'Full access to every module, settings and admin accounts.',
  product_manager: 'Products, categories, brands and inventory.',
  service_manager: 'Repair requests and technical services.',
  customer_support: 'Enquiries, orders, testimonials and customer records.'
}

export function roleCan(role: AdminRole, permission: Permission): boolean {
  const perms: readonly string[] = ROLE_PERMISSIONS[role]
  return perms.includes('*') || perms.includes(permission)
}

export const REPAIR_STATUSES = [
  'received',
  'under_review',
  'device_received',
  'diagnosing',
  'awaiting_approval',
  'repairing',
  'ready_for_collection',
  'completed',
  'cancelled'
] as const
export type RepairStatus = (typeof REPAIR_STATUSES)[number]

export const REPAIR_STATUS_LABELS: Record<RepairStatus, string> = {
  received: 'Request Received',
  under_review: 'Under Review',
  device_received: 'Device Received',
  diagnosing: 'Diagnosis in Progress',
  awaiting_approval: 'Awaiting Customer Approval',
  repairing: 'Repair in Progress',
  ready_for_collection: 'Ready for Collection',
  completed: 'Completed',
  cancelled: 'Cancelled'
}

export const REPAIR_PROBLEM_CATEGORIES = [
  'Hardware fault',
  'Screen / display issue',
  'Keyboard / touchpad issue',
  'Battery / charging issue',
  'Slow performance / upgrades',
  'Operating system / software',
  'Virus / malware',
  'Data recovery',
  'Printer / scanner issue',
  'Network / connectivity',
  'Preventive maintenance',
  'Other'
] as const

export const DEVICE_TYPES = ['Laptop', 'Desktop', 'Printer', 'All-in-One', 'Other'] as const

export const ENQUIRY_TYPES = ['general', 'product', 'quote', 'service'] as const
export type EnquiryType = (typeof ENQUIRY_TYPES)[number]

export const ENQUIRY_TYPE_LABELS: Record<EnquiryType, string> = {
  general: 'General enquiry',
  product: 'Product enquiry',
  quote: 'Quote request',
  service: 'Service enquiry'
}

export const ENQUIRY_STATUSES = ['new', 'in_progress', 'responded', 'resolved', 'archived'] as const
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]
export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  in_progress: 'In Progress',
  responded: 'Responded',
  resolved: 'Resolved',
  archived: 'Archived'
}

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'ready_for_pickup', 'shipped', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  ready_for_pickup: 'Ready for Pickup',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
}

export const PAYMENT_STATUSES = ['unpaid', 'paid', 'failed', 'refunded'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const PAYMENT_METHODS = ['paystack', 'bank_transfer', 'pay_on_pickup'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  paystack: 'Card / Transfer (Paystack)',
  bank_transfer: 'Bank Transfer',
  pay_on_pickup: 'Pay on Pickup'
}

export const FULFILMENT_METHODS = ['pickup', 'delivery'] as const
export type FulfilmentMethod = (typeof FULFILMENT_METHODS)[number]

export const PRODUCT_TYPES = [
  'laptop',
  'desktop',
  'all-in-one',
  'workstation',
  'monitor',
  'accessory',
  'printer',
  'scanner',
  'component',
  'storage',
  'networking',
  'office-equipment',
  'other'
] as const

export const PRODUCT_CONDITIONS = ['New', 'UK Used', 'Refurbished', 'Open Box'] as const

export const TESTIMONIAL_STATUSES = ['pending', 'approved', 'rejected'] as const

export const PROMO_THEMES = ['blue', 'dark', 'cyan', 'amber'] as const

export interface AdminUser {
  id: string
  name: string
  email: string
  role: AdminRole
  is_active: boolean
  last_login_at: string | null
  created_at: string
}

export interface Category {
  id: string
  parent_id: string | null
  name: string
  slug: string
  description: string
  image_url: string
  display_order: number
  is_active: boolean
  product_count?: number
  children?: Category[]
}

export interface Brand {
  id: string
  name: string
  slug: string
  logo_url: string
  description: string
  display_order: number
  is_active: boolean
  product_count?: number
}

export interface ProductImage {
  id?: string
  url: string
  alt: string
  display_order: number
}

export interface ProductSpec {
  label: string
  value: string
  display_order?: number
}

export interface ProductInput {
  name: string
  slug: string
  sku: string
  brand_id: string | null
  category_id: string | null
  product_type: string
  short_description: string
  description: string
  price: number
  previous_price: number | null
  cost_price: number | null
  stock_quantity: number
  min_stock_level: number
  allow_backorders: boolean
  warranty: string
  condition: string
  weight: string
  colour: string
  model_number: string
  manufacturer: string
  tags: string[]
  related_product_ids: string[]
  is_published: boolean
  is_featured: boolean
  is_best_seller: boolean
  is_new_arrival: boolean
  show_discount_badge: boolean
  images: ProductImage[]
  specifications: ProductSpec[]
  highlights: string[]
}

export interface Product {
  id: string
  name: string
  slug: string
  sku: string
  brand_id: string | null
  brand_name?: string | null
  brand_slug?: string | null
  category_id: string | null
  category_name?: string | null
  category_slug?: string | null
  product_type: string
  short_description: string
  description: string
  price: number
  previous_price: number | null
  cost_price?: number | null
  stock_quantity: number
  min_stock_level: number
  allow_backorders: boolean
  warranty: string
  condition: string
  weight: string
  colour: string
  model_number: string
  manufacturer: string
  tags: string[]
  related_product_ids?: string[]
  is_published: boolean
  is_featured: boolean
  is_best_seller: boolean
  is_new_arrival: boolean
  show_discount_badge: boolean
  views: number
  sales_count: number
  created_at: string
  updated_at: string
  images: ProductImage[]
  specifications?: ProductSpec[]
  highlights?: string[]
  primary_image?: string
  in_stock?: boolean
  stock_status?: 'in_stock' | 'low_stock' | 'out_of_stock'
  discount_percent?: number | null
}

export interface ProductListResult {
  items: Product[]
  total: number
  page: number
  pages: number
  limit: number
}

export interface Service {
  id: string
  name: string
  slug: string
  summary: string
  description: string
  image_url: string
  icon: string
  problems: string[]
  benefits: string[]
  turnaround: string
  is_published: boolean
  display_order: number
  created_at?: string
  updated_at?: string
}

export interface RepairHistoryEntry {
  id: string
  status: RepairStatus
  note: string
  is_customer_visible: boolean
  created_by: string | null
  created_at: string
}

export interface RepairRequest {
  id: string
  reference: string
  full_name: string
  phone: string
  email: string
  device_type: string
  device_brand: string
  device_model: string
  problem_category: string
  problem_description: string
  preferred_date: string
  notes: string
  image_urls: string[]
  status: RepairStatus
  internal_notes: string
  technician: string
  estimated_completion: string
  created_at: string
  updated_at: string
  history?: RepairHistoryEntry[]
}

export interface Enquiry {
  id: string
  reference: string
  type: EnquiryType
  full_name: string
  email: string
  phone: string
  subject: string
  message: string
  product_id: string | null
  product_name?: string | null
  service_id: string | null
  service_name?: string | null
  items: Array<{ name: string; quantity: number; price?: number; sku?: string }>
  status: EnquiryStatus
  internal_notes: string
  created_at: string
  updated_at: string
}

export interface Testimonial {
  id: string
  customer_name: string
  email?: string
  rating: number
  review: string
  product_service: string
  image_url: string
  product_id?: string | null
  status: 'pending' | 'approved' | 'rejected'
  is_featured: boolean
  created_at: string
}

export interface Promotion {
  id: string
  title: string
  subtitle: string
  description: string
  badge: string
  discount_text: string
  image_url: string
  cta_label: string
  cta_url: string
  theme: (typeof PROMO_THEMES)[number]
  display_order: number
  is_active: boolean
  starts_at: string
  ends_at: string
  created_at?: string
  updated_at?: string
}

export interface OrderItem {
  id?: string
  product_id: string | null
  name: string
  sku: string
  price: number
  quantity: number
  image_url: string
  line_total?: number
}

export interface Order {
  id: string
  order_number: string
  access_key?: string
  customer_name: string
  email: string
  phone: string
  fulfilment_method: FulfilmentMethod
  address: string
  city: string
  state: string
  notes: string
  subtotal: number
  shipping_fee: number
  total: number
  status: OrderStatus
  payment_status: PaymentStatus
  payment_method: PaymentMethod
  payment_reference: string
  paid_at: string | null
  admin_notes: string
  created_at: string
  updated_at: string
  items?: OrderItem[]
  payments?: PaymentRecord[]
}

export interface PaymentRecord {
  id: string
  order_id: string
  provider: string
  reference: string
  amount: number
  status: string
  raw_response?: string | null
  created_at: string
  verified_at?: string | null
}

export interface InventoryMovement {
  id: string
  product_id: string
  product_name?: string
  change: number
  reason: string
  note: string
  reference: string
  balance_after: number
  created_by: string | null
  created_by_name?: string | null
  created_at: string
}

export interface ContentPage {
  id: string
  slug: string
  title: string
  body: string
  meta_description: string
  is_published: boolean
  created_at?: string
  updated_at?: string
}

export interface HoursEntry {
  days: string
  time: string
}

export interface SiteSettings {
  businessName: string
  tagline: string
  logoUrl: string
  phone: string
  whatsapp: string
  email: string
  address: string
  mapQuery: string
  hours: HoursEntry[]
  socials: { facebook: string; instagram: string; x: string; linkedin: string }
}

export interface TrustItem {
  icon: string
  title: string
  text: string
}

export interface ValueItem {
  title: string
  text: string
}

export interface ContentSettings {
  hero: {
    eyebrow: string
    heading: string
    highlight: string
    description: string
    primary_label: string
    primary_href: string
    secondary_label: string
    secondary_href: string
    badge_title: string
    badge_text: string
  }
  trust: TrustItem[]
  categories_intro: { title: string; description: string }
  featured_intro: { title: string; description: string }
  why: { title: string; description: string; items: Array<{ icon: string; title: string; text: string }> }
  repairs: { title: string; description: string }
  brands: { title: string; description: string }
  testimonials: { title: string; description: string }
  final_cta: { heading: string; description: string; primary_label: string; primary_href: string; secondary_label: string; secondary_href: string }
  footer: { about: string; newsletter_text: string; copyright: string }
  about: {
    hero_title: string
    hero_text: string
    story_title: string
    story: string[]
    mission: string
    vision: string
    values: ValueItem[]
    difference: ValueItem[]
    expertise: string[]
  }
  contact: { title: string; description: string }
  repairs_page: { title: string; description: string }
  services_page: { title: string; description: string }
}

export interface CommerceSettings {
  currency: string
  symbol: string
  checkoutEnabled: boolean
  paystackEnabled: boolean
  bankTransferEnabled: boolean
  payOnPickupEnabled: boolean
  deliveryEnabled: boolean
  bankDetails: string
  shippingFee: number
  freeShippingThreshold: number
  deliveryInfo: string
  defaultLowStock: number
  defaultWarranty: string
  showOutOfStock: boolean
}

export interface AppSettings {
  site: SiteSettings
  content: ContentSettings
  commerce: CommerceSettings
}

export interface ShopFilterState {
  category: string
  brands: string[]
  condition: string
  min: number | null
  max: number | null
  availability: string
  onSale: boolean
  featured: boolean
}

export interface HomeData {
  featured: Product[]
  newArrivals: Product[]
  promotions: Promotion[]
  services: Service[]
  testimonials: Testimonial[]
  brands: Brand[]
  stats: { products: number; categories: number; brands: number; services: number }
  content: ContentSettings
  commerce: CommerceSettings
  site: SiteSettings
}

// ---------- API response shapes ----------
export interface PublicBootstrap {
  site: SiteSettings
  content: Pick<ContentSettings, 'footer' | 'about' | 'contact' | 'repairs_page' | 'services_page'>
  commerce: Pick<
    CommerceSettings,
    | 'currency'
    | 'symbol'
    | 'checkoutEnabled'
    | 'paystackEnabled'
    | 'bankTransferEnabled'
    | 'payOnPickupEnabled'
    | 'deliveryEnabled'
    | 'bankDetails'
    | 'shippingFee'
    | 'freeShippingThreshold'
    | 'deliveryInfo'
  >
  categories: Category[]
  brands: Brand[]
}

export interface CustomerSummary {
  key: string
  name: string
  email: string
  phone: string
  orders: number
  repairs: number
  enquiries: number
  total_spent: number
  last_activity: string
  created_at: string
}

export interface ApiError {
  statusCode: number
  statusMessage?: string
  message: string
  data?: { fields?: Record<string, string> }
}
