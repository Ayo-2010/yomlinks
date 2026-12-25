export default defineEventHandler((event) => {
  requireAdmin(event, 'brands:manage')
  return { brands: getBrands() }
})
