/** Update an existing product. */
export default defineEventHandler(async (event) => {
  const user = requireAdmin(event, 'products:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  const body = await readBody<Record<string, unknown>>(event).catch(() => ({} as Record<string, unknown>))
  saveProduct(body ?? {}, id, user.id)
  const product = hydrateProducts([getProductRowById(id)!], { specs: true, admin: true })[0]
  return { ok: true, id, product, message: product?.is_published ? 'Product updated and live on the storefront.' : 'Product saved as draft.' }
})
