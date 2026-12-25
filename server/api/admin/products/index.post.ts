/** Create a new product (draft or published). */
export default defineEventHandler(async (event) => {
  const user = requireAdmin(event, 'products:manage')
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  const id = saveProduct(body ?? {}, null, user.id)
  const product = hydrateProducts([getProductRowById(id)!], { specs: true, admin: true })[0]
  setResponseStatus(event, 201)
  return { ok: true, id, product, message: product?.is_published ? 'Product published successfully.' : 'Draft saved successfully.' }
})
