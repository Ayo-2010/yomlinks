import { createReadStream, statSync } from 'node:fs'
import { join } from 'node:path'

/** Serves uploaded media from the runtime upload directory. */
export default defineEventHandler((event) => {
  const filename = getRouterParam(event, 'path') ?? ''
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif)$/.test(filename) || !uploadExists(filename)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'File not found.' })
  }
  const file = join(getUploadDir(), filename)
  setHeader(event, 'Content-Type', mimeForFile(filename))
  setHeader(event, 'Content-Length', statSync(file).size)
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  return sendStream(event, createReadStream(file))
})
