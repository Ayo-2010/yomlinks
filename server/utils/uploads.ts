import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
}

export function getUploadDir(): string {
  const config = useRuntimeConfig()
  const dir = resolveFromRoot(String(config.uploadDir || './data/uploads'))
  mkdirSync(dir, { recursive: true })
  return dir
}

/** Check file signatures so an uploaded "image" really is an image. */
function matchesSignature(buf: Uint8Array, mime: string): boolean {
  const b = buf
  if (mime === 'image/jpeg' || mime === 'image/jpg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
  if (mime === 'image/png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
  if (mime === 'image/gif') return b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46
  if (mime === 'image/webp') return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  return false
}

/** Validate and persist an uploaded image. Returns the public URL path. */
export function storeImage(data: Uint8Array, mime: string): string {
  const normalized = (mime || '').toLowerCase().split(';')[0]!.trim()
  const ext = MIME_EXT[normalized]
  if (!ext) badRequest('Only JPG, PNG, WEBP or GIF images can be uploaded.')
  if (data.byteLength === 0) badRequest('The uploaded file is empty.')
  if (data.byteLength > MAX_IMAGE_BYTES) badRequest('Images must be 5MB or smaller.')
  if (!matchesSignature(data, normalized)) badRequest('The uploaded file is not a valid image.')
  const filename = `${randomUUID()}.${ext}`
  writeFileSync(join(getUploadDir(), filename), data)
  return `/uploads/${filename}`
}

export function uploadExists(filename: string): boolean {
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif)$/.test(filename)) return false
  return existsSync(join(getUploadDir(), filename))
}

export function mimeForFile(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase()
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'gif') return 'image/gif'
  return 'application/octet-stream'
}
