import { randomUUID } from 'node:crypto'
import { PAYMENT_METHODS, type PaymentMethod } from '~~/shared/types'

interface CheckoutItem {
  product_id: string
  quantity: number
}

interface ProductForOrder {
  id: string
  name: string
  sku: string
  price: number
  stock_quantity: number
  allow_backorders: number
  image_url: string | null
}

/** Create an order. Prices, stock and totals are always computed on the server. */
export default defineEventHandler(async (event) => {
  rateLimit(`order:ip:${clientIp(event)}`, 12, 60 * 60 * 1000)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  if (asString(body?.website, 100)) return { ok: true }

  const settings = getSettings()
  const commerce = settings.commerce
  if (!commerce.checkoutEnabled) {
    fail(403, 'Online ordering is currently unavailable. Please request a quote and our team will assist you.')
  }

  const customer = (body?.customer ?? {}) as Record<string, unknown>
  const full_name = asString(customer.full_name, 120)
  const email = asString(customer.email, 254).toLowerCase()
  const phone = asString(customer.phone, 30)
  const fulfilment_method = asString(body?.fulfilment_method, 20) === 'delivery' ? 'delivery' : 'pickup'
  const address = asString(customer.address, 300)
  const city = asString(customer.city, 80)
  const state = asString(customer.state, 80)
  const notes = asMultiline(body?.notes, 1000)
  const payment_method = asString(body?.payment_method, 30) as PaymentMethod

  const errors: Record<string, string> = {}
  if (full_name.length < 2) errors.full_name = 'Enter your full name.'
  if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  if (!isValidPhone(phone)) errors.phone = 'Enter a valid phone number.'
  if (!PAYMENT_METHODS.includes(payment_method)) errors.payment_method = 'Choose a payment method.'

  if (fulfilment_method === 'delivery') {
    if (!commerce.deliveryEnabled) errors.fulfilment_method = 'Delivery is currently unavailable. Please choose store pickup.'
    if (address.length < 5) errors.address = 'Enter your delivery address.'
    if (!city) errors.city = 'Enter your city.'
    if (!state) errors.state = 'Enter your state.'
  }

  if (payment_method === 'pay_on_pickup') {
    if (!commerce.payOnPickupEnabled) errors.payment_method = 'Pay on pickup is not available right now.'
    else if (fulfilment_method !== 'pickup') errors.payment_method = 'Pay on pickup is only available when you collect from our store.'
  }
  if (payment_method === 'bank_transfer' && !commerce.bankTransferEnabled) {
    errors.payment_method = 'Bank transfer is not available right now.'
  }
  if (payment_method === 'paystack' && (!commerce.paystackEnabled || !useRuntimeConfig().paystackSecretKey)) {
    errors.payment_method = 'Card payment is not available right now.'
  }

  const rawItems = Array.isArray(body?.items) ? (body.items as Array<Record<string, unknown>>).slice(0, 30) : []
  const desired: CheckoutItem[] = []
  for (const raw of rawItems) {
    const product_id = asString(raw.product_id, 60)
    const quantity = Math.min(Math.max(asInt(raw.quantity, 1), 1), 20)
    if (!product_id) continue
    const existing = desired.find((d) => d.product_id === product_id)
    if (existing) existing.quantity = Math.min(20, existing.quantity + quantity)
    else desired.push({ product_id, quantity })
  }
  if (!desired.length) badRequest('Your cart is empty. Add at least one product before checking out.')
  if (desired.length > 30) badRequest('Too many different items in one order. Please split your order or request a quote.')

  interface Line extends CheckoutItem {
    product: ProductForOrder
    lineTotal: number
  }
  const lines: Line[] = []
  for (const item of desired) {
    const product = get<ProductForOrder>(
      `SELECT p.id, p.name, p.sku, p.price, p.stock_quantity, p.allow_backorders,
        (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.display_order ASC LIMIT 1) AS image_url
       FROM products p WHERE p.id = ? AND p.is_published = 1`,
      [item.product_id]
    )
    if (!product) {
      errors.items = 'One or more items in your cart are no longer available. Please review your cart.'
      continue
    }
    if (product.stock_quantity < item.quantity && !product.allow_backorders) {
      errors.items = `Only ${product.stock_quantity} unit(s) of ${product.name} available. Please update your cart.`
      continue
    }
    lines.push({ ...item, product, lineTotal: product.price * item.quantity })
  }
  if (Object.keys(errors).length) badRequest(errors.items || 'Please check the highlighted fields.', errors)

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0)
  let shipping_fee = 0
  if (fulfilment_method === 'delivery') {
    const freeThreshold = Number(commerce.freeShippingThreshold) || 0
    shipping_fee = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : Math.max(0, Math.round(Number(commerce.shippingFee) || 0))
  }
  const total = subtotal + shipping_fee

  const orderId = randomUUID()
  const orderNumber = generateOrderNumber()
  const accessKey = randomToken(16)
  const now = nowIso()
  const paystackRef = `YL-PS-${orderNumber}`
  const paymentRef = payment_method === 'paystack' ? paystackRef : `BT-${orderNumber}`

  transaction(() => {
    run(
      `INSERT INTO orders (id, order_number, access_key, customer_name, email, phone, fulfilment_method, address, city, state, notes,
         subtotal, shipping_fee, total, status, payment_status, payment_method, payment_reference, admin_notes, stock_restored, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unpaid', ?, ?, '', 0, ?, ?)`,
      [
        orderId,
        orderNumber,
        accessKey,
        full_name,
        email,
        phone,
        fulfilment_method,
        fulfilment_method === 'delivery' ? address : '',
        fulfilment_method === 'delivery' ? city : '',
        fulfilment_method === 'delivery' ? state : '',
        notes,
        subtotal,
        shipping_fee,
        total,
        payment_method,
        paymentRef,
        now,
        now
      ]
    )
    for (const line of lines) {
      run(
        `INSERT INTO order_items (id, order_id, product_id, name, sku, price, quantity, image_url, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [randomUUID(), orderId, line.product.id, line.product.name, line.product.sku, line.product.price, line.quantity, line.product.image_url || '', line.lineTotal]
      )
      adjustStock({
        productId: line.product.id,
        change: -line.quantity,
        reason: 'order_placed',
        note: `Order ${orderNumber} placed`,
        reference: orderNumber,
        userId: null,
        allowNegative: !!line.product.allow_backorders
      })
    }
    run(
      `INSERT INTO payments (id, order_id, provider, reference, amount, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
      [randomUUID(), orderId, payment_method === 'paystack' ? 'paystack' : 'bank_transfer', paymentRef, total, now]
    )
  })

  let redirectUrl: string | null = null
  if (payment_method === 'paystack') {
    const siteUrl = String(useRuntimeConfig().public.siteUrl || 'http://localhost:3000').replace(/\/$/, '')
    const init = await initializePaystack({
      email,
      amountNaira: total,
      reference: paystackRef,
      callbackUrl: `${siteUrl}/api/payments/verify`,
      metadata: { order_number: orderNumber }
    })
    if ('error' in init) {
      transaction(() => {
        run(`UPDATE orders SET status = 'cancelled', payment_status = 'failed', admin_notes = ?, updated_at = ? WHERE id = ?`, [
          'Paystack initialisation failed — stock restored automatically.',
          nowIso(),
          orderId
        ])
        run(`UPDATE payments SET status = 'failed', verified_at = ? WHERE reference = ?`, [nowIso(), paystackRef])
        restoreOrderStock(orderId, null, `Payment could not be started for ${orderNumber}`)
      })
      fail(502, init.error)
    }
    redirectUrl = init.authorizationUrl
  }

  // Best-effort confirmation email (never blocks the response on failure)
  const linesHtml = lines
    .map((l) => `<li>${escapeHtml(l.product.name)} × ${l.quantity} — ${commerce.symbol}${(l.lineTotal).toLocaleString('en-NG')}</li>`)
    .join('')
  await sendMail({
    to: email,
    subject: `Order received — ${orderNumber}`,
    html: `<p>Hello ${escapeHtml(full_name)},</p><p>Thank you for your order <strong>${orderNumber}</strong> from ${escapeHtml(settings.site.businessName)}.</p><ul>${linesHtml}</ul><p>Total: <strong>${commerce.symbol}${total.toLocaleString('en-NG')}</strong></p><p>We will contact you shortly to confirm your order${payment_method === 'bank_transfer' ? ' and share payment details' : ''}.</p>`,
    text: `Order ${orderNumber} received. Total ${commerce.symbol}${total}.`
  }).catch(() => false)

  return {
    ok: true,
    order_number: orderNumber,
    access_key: accessKey,
    redirect_url: redirectUrl,
    payment_method
  }
})
