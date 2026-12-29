// Reset the Yomlinks database and uploads.
// Usage: node scripts/reset-db.mjs   (or: pnpm reset-db)
// Deletes the SQLite DB and upload directory. The next `pnpm dev` / `pnpm start`
// auto-creates the schema and re-seeds the starter catalogue from server/utils/seed.ts.

import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const projectRoot = process.cwd()
const dataDir = join(projectRoot, 'data')
const dbPath = process.env.NUXT_DATABASE_PATH
  ? resolve(projectRoot, process.env.NUXT_DATABASE_PATH)
  : join(dataDir, 'yomlinks.db')
const uploadDir = process.env.NUXT_UPLOAD_DIR
  ? resolve(projectRoot, process.env.NUXT_UPLOAD_DIR)
  : join(dataDir, 'uploads')

console.log('=== Yomlinks DB + Upload Reset ===\n')
console.log(`Database: ${dbPath}`)
console.log(`Uploads:  ${uploadDir}\n`)

// 1. Delete SQLite database files (including WAL/SHM sidecars)
for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`]) {
  if (existsSync(file)) {
    rmSync(file, { force: true })
    console.log(`Deleted: ${file}`)
  }
}

// 2. Delete uploads directory
if (existsSync(uploadDir)) {
  rmSync(uploadDir, { recursive: true, force: true })
  console.log(`Deleted: ${uploadDir}`)
}

// 3. Keep a clean data/ directory (entry point expects it to exist)
if (existsSync(dataDir)) {
  const remaining = readdirSync(dataDir)
  if (remaining.length === 0) {
    console.log(`Kept empty data/ directory: ${dataDir}`)
  } else {
    console.log(`Kept data/ directory (contains: ${remaining.join(', ')})`)
  }
}

console.log('\n--- Next Start ---')
console.log('On the next `pnpm dev` or `pnpm start`, Yomlinks will:')
console.log('  1. Auto-create the SQLite database and schema (Node built-in node:sqlite)')
console.log('  2. Auto-seed settings, the first admin and the starter catalogue')
console.log('  3. Recreate the uploads directory on first upload')
console.log('\n--- Seed Admin ---')
console.log('  Email:    admin@yomlinks.ng')
console.log('  Password: Yomlinks@2026')
console.log('\n--- Reset Complete ---')
