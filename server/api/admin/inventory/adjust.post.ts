const REASONS: Record<string, string> = {
  restock: 'Stock received / restock',
  return: 'Customer return',
  damage: 'Damaged or lost stock',
  correction: 'Inventory count correction',
  transfer: 'Stock transfer',
  other: 'Other adjustment'
}

/** Manual stock adjustment with an auditable inventory movement entry. */
export default defineEventHandler(async (event) => {
  const user = requireAdmin(event, 'inventory:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const product_id = asString(body.product_id, 60)
  const mode = asString(body.mode, 10)
  const quantity = asInt(body.quantity, Number.NaN)
  const reasonKey = asString(body.reason, 30) || 'correction'
  const note = asString(body.note, 300)

  const errors: Record<string, string> = {}
  if (!product_id || !get('SELECT id FROM products WHERE id = ?', [product_id])) errors.product_id = 'Select a product.'
  if (!['add', 'remove', 'set'].includes(mode)) errors.mode = 'Choose add, remove or set.'
  if (!Number.isFinite(quantity) || quantity < 0) errors.quantity = 'Enter a valid quantity.'
  else if (mode !== 'set' && quantity < 1) errors.quantity = 'Quantity must be at least 1.'
  else if (quantity > 100000) errors.quantity = 'Quantity is too large.'
  if (!REASONS[reasonKey]) errors.reason = 'Choose a reason.'
  if (Object.keys(errors).length) badRequest('Please check the highlighted fields.', errors)

  const product = get<{ id: string; name: string; stock_quantity: number }>('SELECT id, name, stock_quantity FROM products WHERE id = ?', [product_id])!
  const change = mode === 'add' ? quantity : mode === 'remove' ? -quantity : quantity - product.stock_quantity
  if (change === 0) badRequest('The stock level is already ' + product.stock_quantity + ' — nothing to adjust.')
  if (mode === 'remove' && quantity > product.stock_quantity) {
    badRequest(`Cannot remove ${quantity} units — only ${product.stock_quantity} in stock.`)
  }

  const balance = transaction(() =>
    adjustStock({
      productId: product_id,
      change,
      reason: reasonKey,
      note: [REASONS[reasonKey], note].filter(Boolean).join(note ? ' — ' : ''),
      reference: 'MANUAL',
      userId: user.id
    })
  )

  return {
    ok: true,
    stock_quantity: balance,
    message: `${product.name}: stock ${change > 0 ? 'increased' : 'reduced'} by ${Math.abs(change)} to ${balance}.`
  }
})
