/** Admin image upload (product, category, brand, promo, service artwork). */
export default defineEventHandler(async (event) => {
  requireAdmin(event, 'media:upload')
  const parts = await readMultipartFormData(event)
  if (!parts?.length) badRequest('No files were uploaded.')
  const files = parts.filter((p) => p.filename && p.data?.byteLength)
  if (!files.length) badRequest('No files were uploaded.')
  if (files.length > 8) badRequest('You can upload up to 8 images at a time.')
  const urls: string[] = []
  for (const file of files) {
    urls.push(storeImage(file.data, file.type || ''))
  }
  return { ok: true, urls }
})
