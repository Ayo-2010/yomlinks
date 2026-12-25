export default defineEventHandler((event) => {
  requireAdmin(event, 'testimonials:manage')
  const id = asString(getRouterParam(event, 'id'), 60)
  if (!get('SELECT id FROM testimonials WHERE id = ?', [id])) notFound('Testimonial not found.')
  run('DELETE FROM testimonials WHERE id = ?', [id])
  return { ok: true, message: 'Testimonial deleted.' }
})
