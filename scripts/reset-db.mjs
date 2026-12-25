// Reset the Yomlinks database and uploads.
// Usage: node scripts/reset-db.mjs
// This deletes the SQLite DB and upload directory, then the next Nuxt start
// will auto-re-schema and re-seed from scripts/seed.ts (if present) or from
// the default schemas defined in server/utils/db.ts.

import { execSync } from 'node:child_process'
import { writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const projectRoot = '/Users/User/Desktop/Yomlinks' // will be overridden by process.cwd()
const dbPath = join(projectRoot, 'data', 'yomlinks.db')
const dbWAL = join(projectRoot, 'data', 'yomlinks.db-wal')
const dbSHM = join(projectRoot, 'data', 'yomlinks.db-shm')
const uploadDir = join(projectRoot, 'data', 'uploads')

function abort(msg) {
  console.error(`ERROR: ${msg}`)
  process.exit(1)
}

console.log('=== Yomlinks DB + Upload Reset ===\n')

// 1. Delete SQLite database files
if (existsSync(dbPath)) {
  rmSync(dbPath, { recursive: true, force: true })
  console.log(`Deleted: ${dbPath}`)
}
if (existsSync(dbWAL)) {
  rmSync(dbWAL, { force: true })
  console.log(`Deleted: ${dbWAL}`)
}
if (existsSync(dbSHM)) {
  rmSync(dbSHM, { force: true })
  console.log(`Deleted: ${dbSHM}`)
}

// 2. Delete uploads directory
if (existsSync(uploadDir)) {
  rmSync(uploadDir, { recursive: true, force: true })
  console.log(`Deleted: ${uploadDir}`)
}

// 3. Remove data/ directory itself if empty (optional — keep data/ folder but clear contents)
const dataDir = join(projectRoot, 'data')
if (existsSync(dataDir)) {
  const remaining = readdirSync(dataDir)
  if (remaining.length === 0) {
    rmSync(dataDir, { force: true })
    console.log(`Removed empty: ${dataDir}`)
  } else {
    console.log(`Kept data/ directory (contains: ${remaining.join(', ')})`)
  }
}

// 4. Confirm regeneration info
console.log('\n--- Next Start ---')
console.log('On the next `pnpm dev` or `pnpm build`, Nuxt will:')
console.log('  1. Auto-create ./data/yomlinks.db (Node SQLite built-in)')
console.log('  2. Auto-run ./server/utils/seed.ts seed (if it defines init() or schema)')
console.log('  3. Uploads will be created at ./data/uploads on first request')
console.log('\n--- Manual Seed (if needed) ---')
console.log('If you need to re-seed manually, run:')
console.log('  npx tsx server/utils/seed.ts   (or use the Nuxt dev startup hook)')
console.log('\n--- Reset Complete ---')