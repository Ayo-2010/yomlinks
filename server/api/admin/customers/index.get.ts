import type { RepairRow } from '../../../utils/content'

interface CustomerRecord {
  key: string
  name: string
  email: string
  phone: string
  orders: Array<{ id: string; order_number: string; total: number; status: string; payment_status: string; created_at: string }>
  repairs: Array<{ id: string; reference: string; device: string; status: string; created_at: string }>
  enquiries: Array<{ id: string; reference: string; type: string; subject: string; status: string; created_at: string }>
  total_spent: number
  last_activity: string
  created_at: string
}

/**
 * Customer directory derived from real activity (orders, repair requests, enquiries).
 * Records are matched by email address (falling back to phone number when no email exists).
 */
export default defineEventHandler((event) => {
  requireAdmin(event, 'customers:view')
  const q = asString(getQuery(event).q, 120).toLowerCase()

  const records = new Map<string, CustomerRecord>()
  const upsert = (email: string, phone: string, name: string, createdAt: string): CustomerRecord => {
    const e = (email || '').trim().toLowerCase()
    const p = phoneDigits(phone)
    const key = e || (p.length >= 7 ? `tel:${p.slice(-10)}` : `name:${name.toLowerCase().replace(/\s+/g, '-')}`)
    let rec = records.get(key)
    if (!rec) {
      rec = {
        key,
        name,
        email: e,
        phone: phone || '',
        orders: [],
        repairs: [],
        enquiries: [],
        total_spent: 0,
        last_activity: createdAt,
        created_at: createdAt
      }
      records.set(key, rec)
    } else {
      if (!rec.email && e) rec.email = e
      if (!rec.phone && phone) rec.phone = phone
      if (name && (!rec.name || rec.name.length < name.length)) rec.name = name
      if (createdAt < rec.created_at) rec.created_at = createdAt
    }
    if (createdAt > rec.last_activity) rec.last_activity = createdAt
    return rec
  }

  const orders = all<{ id: string; order_number: string; customer_name: string; email: string; phone: string; total: number; status: string; payment_status: string; created_at: string }>(
    'SELECT id, order_number, customer_name, email, phone, total, status, payment_status, created_at FROM orders ORDER BY created_at DESC'
  )
  for (const o of orders) {
    const rec = upsert(o.email, o.phone, o.customer_name, o.created_at)
    rec.orders.push({ id: o.id, order_number: o.order_number, total: o.total, status: o.status, payment_status: o.payment_status, created_at: o.created_at })
    if (o.payment_status === 'paid' && o.status !== 'cancelled') rec.total_spent += o.total
  }

  const repairs = all<RepairRow>('SELECT * FROM repair_requests ORDER BY created_at DESC')
  for (const r of repairs) {
    const rec = upsert(r.email, r.phone, r.full_name, r.created_at)
    rec.repairs.push({
      id: r.id,
      reference: r.reference,
      device: [r.device_type, r.device_brand, r.device_model].filter(Boolean).join(' · '),
      status: r.status,
      created_at: r.created_at
    })
  }

  const enquiries = all<{ id: string; reference: string; type: string; full_name: string; email: string; phone: string; subject: string; status: string; created_at: string }>(
    'SELECT id, reference, type, full_name, email, phone, subject, status, created_at FROM enquiries ORDER BY created_at DESC'
  )
  for (const e of enquiries) {
    const rec = upsert(e.email, e.phone, e.full_name, e.created_at)
    rec.enquiries.push({ id: e.id, reference: e.reference, type: e.type, subject: e.subject, status: e.status, created_at: e.created_at })
  }

  let customers = Array.from(records.values()).sort((a, b) => (a.last_activity < b.last_activity ? 1 : -1))
  if (q) {
    customers = customers.filter((c) =>
      [c.name, c.email, c.phone].some((v) => (v || '').toLowerCase().includes(q))
    )
  }

  const summary = {
    total: customers.length,
    with_orders: customers.filter((c) => c.orders.length > 0).length,
    with_repairs: customers.filter((c) => c.repairs.length > 0).length,
    total_spent: customers.reduce((s, c) => s + c.total_spent, 0)
  }

  return { customers, summary }
})
