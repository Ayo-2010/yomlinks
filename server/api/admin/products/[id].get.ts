/** Full product record for the admin editor (includes drafts, cost price, specs and highlights). */
export default defineEventHandler((event) => {
  requireAdmin(event, 'products:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const row = getProductRowById(id)
  if (!row) notFound('Product not found.')
  const product = hydrateProducts([row], { specs: true, admin: true })[0]
  return { product }
})
