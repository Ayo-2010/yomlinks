import type {
  Enquiry,
  EnquiryStatus,
  EnquiryType,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Promotion,
  RepairHistoryEntry,
  RepairRequest,
  RepairStatus,
  Service,
  Testimonial
} from '~~/shared/types'

/* ------------------------------ Promotions ------------------------------ */

export interface PromotionRow {
  id: string
  title: string
  subtitle: string
  description: string
  badge: string
  discount_text: string
  image_url: string
  cta_label: string
  cta_url: string
  theme: Promotion['theme']
  display_order: number
  is_active: number
  starts_at: string
  ends_at: string
  created_at: string
  updated_at: string
}

export function mapPromotion(r: PromotionRow): Promotion {
  return {
    id: r.id,
    title: r.title,
    subtitle: r.subtitle,
    description: r.description,
    badge: r.badge,
    discount_text: r.discount_text,
    image_url: r.image_url,
    cta_label: r.cta_label,
    cta_url: r.cta_url,
    theme: r.theme,
    display_order: r.display_order,
    is_active: !!r.is_active,
    starts_at: r.starts_at,
    ends_at: r.ends_at,
    created_at: r.created_at,
    updated_at: r.updated_at
  }
}

/* ------------------------------ Services ------------------------------ */

export interface ServiceRow {
  id: string
  name: string
  slug: string
  summary: string
  description: string
  image_url: string
  icon: string
  problems: string
  benefits: string
  turnaround: string
  is_published: number
  display_order: number
  created_at: string
  updated_at: string
}

export function mapService(r: ServiceRow): Service {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    summary: r.summary,
    description: r.description,
    image_url: r.image_url,
    icon: r.icon || 'Wrench',
    problems: parseJson<string[]>(r.problems, []),
    benefits: parseJson<string[]>(r.benefits, []),
    turnaround: r.turnaround,
    is_published: !!r.is_published,
    display_order: r.display_order,
    created_at: r.created_at,
    updated_at: r.updated_at
  }
}

/* ------------------------------ Categories ------------------------------ */

export function getCategoryPath(id: string | null): Array<{ id: string; name: string; slug: string }> {
  const path: Array<{ id: string; name: string; slug: string }> = []
  let current = id
  let guard = 0
  while (current && guard++ < 10) {
    const row = get<{ id: string; name: string; slug: string; parent_id: string | null }>(
      'SELECT id, name, slug, parent_id FROM categories WHERE id = ?',
      [current]
    )
    if (!row) break
    path.unshift({ id: row.id, name: row.name, slug: row.slug })
    current = row.parent_id
  }
  return path
}

/* ------------------------------ Testimonials ------------------------------ */

export interface TestimonialRow {
  id: string
  customer_name: string
  email: string
  rating: number
  review: string
  product_service: string
  image_url: string
  product_id: string | null
  status: Testimonial['status']
  is_featured: number
  created_at: string
  updated_at: string
}

export function mapTestimonial(r: TestimonialRow): Testimonial {
  return {
    id: r.id,
    customer_name: r.customer_name,
    email: r.email,
    rating: r.rating,
    review: r.review,
    product_service: r.product_service,
    image_url: r.image_url,
    product_id: r.product_id,
    status: r.status,
    is_featured: !!r.is_featured,
    created_at: r.created_at
  }
}

/* ------------------------------ Repairs ------------------------------ */

export interface RepairRow {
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
  image_urls: string
  status: RepairStatus
  internal_notes: string
  technician: string
  estimated_completion: string
  created_at: string
  updated_at: string
}

export interface RepairHistoryRow {
  id: string
  repair_id: string
  status: RepairStatus
  note: string
  is_customer_visible: number
  created_by: string | null
  created_at: string
}

export function mapRepair(r: RepairRow, history: RepairHistoryRow[] = [], opts: { internal?: boolean } = {}): RepairRequest {
  const mappedHistory: RepairHistoryEntry[] = (opts.internal ? history : history.filter((h) => h.is_customer_visible)).map((h) => ({
    id: h.id,
    status: h.status,
    note: h.note,
    is_customer_visible: !!h.is_customer_visible,
    created_by: h.created_by,
    created_at: h.created_at
  }))
  const out: RepairRequest = {
    id: r.id,
    reference: r.reference,
    full_name: r.full_name,
    phone: r.phone,
    email: r.email,
    device_type: r.device_type,
    device_brand: r.device_brand,
    device_model: r.device_model,
    problem_category: r.problem_category,
    problem_description: r.problem_description,
    preferred_date: r.preferred_date,
    notes: r.notes,
    image_urls: parseJson<string[]>(r.image_urls, []),
    status: r.status,
    internal_notes: opts.internal ? r.internal_notes : '',
    technician: r.technician,
    estimated_completion: r.estimated_completion,
    created_at: r.created_at,
    updated_at: r.updated_at,
    history: mappedHistory
  }
  return out
}

/* ------------------------------ Enquiries ------------------------------ */

export interface EnquiryRow {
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
  items: string
  status: EnquiryStatus
  internal_notes: string
  created_at: string
  updated_at: string
}

export function mapEnquiry(r: EnquiryRow): Enquiry {
  return {
    id: r.id,
    reference: r.reference,
    type: r.type,
    full_name: r.full_name,
    email: r.email,
    phone: r.phone,
    subject: r.subject,
    message: r.message,
    product_id: r.product_id,
    product_name: r.product_name ?? null,
    service_id: r.service_id,
    service_name: r.service_name ?? null,
    items: parseJson<Enquiry['items']>(r.items, []),
    status: r.status,
    internal_notes: r.internal_notes,
    created_at: r.created_at,
    updated_at: r.updated_at
  }
}

/* ------------------------------ Orders ------------------------------ */

export interface OrderRow {
  id: string
  order_number: string
  access_key: string
  customer_name: string
  email: string
  phone: string
  fulfilment_method: 'pickup' | 'delivery'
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
  stock_restored: number
  created_at: string
  updated_at: string
}

interface OrderItemRow {
  id: string
  order_id: string
  product_id: string | null
  name: string
  sku: string
  price: number
  quantity: number
  image_url: string
  line_total: number
}

interface PaymentRow {
  id: string
  order_id: string
  provider: string
  reference: string
  amount: number
  status: string
  raw_response: string
  created_at: string
  verified_at: string | null
}

export function mapOrder(row: OrderRow, opts: { includeKey?: boolean } = {}): Order {
  const items = all<OrderItemRow>('SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid ASC', [row.id]).map(
    (i): OrderItem => ({
      id: i.id,
      product_id: i.product_id,
      name: i.name,
      sku: i.sku,
      price: i.price,
      quantity: i.quantity,
      image_url: i.image_url,
      line_total: i.line_total
    })
  )
  const payments = all<PaymentRow>('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC', [row.id]).map(
    (p): PaymentRecord => ({
      id: p.id,
      order_id: p.order_id,
      provider: p.provider,
      reference: p.reference,
      amount: p.amount,
      status: p.status,
      created_at: p.created_at,
      verified_at: p.verified_at
    })
  )
  return {
    id: row.id,
    order_number: row.order_number,
    access_key: opts.includeKey ? row.access_key : undefined,
    customer_name: row.customer_name,
    email: row.email,
    phone: row.phone,
    fulfilment_method: row.fulfilment_method,
    address: row.address,
    city: row.city,
    state: row.state,
    notes: row.notes,
    subtotal: row.subtotal,
    shipping_fee: row.shipping_fee,
    total: row.total,
    status: row.status,
    payment_status: row.payment_status,
    payment_method: row.payment_method,
    payment_reference: row.payment_reference,
    paid_at: row.paid_at,
    admin_notes: row.admin_notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items,
    payments
  }
}
