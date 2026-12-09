/**
 * Storage layer.
 *
 * The default driver keeps the whole database in a single JSON document at
 * server-data/db.json, which means FixMate runs with no database to install.
 * Writes are debounced and written through a temporary file so an interrupted
 * write cannot corrupt the store. server/schema.sql holds the equivalent
 * PostgreSQL schema for a production deployment.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = path.resolve(here, '..', '..', 'server-data')
export const DB_FILE = path.join(DATA_DIR, 'db.json')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')

const EMPTY = {
  users: [],
  technicians: [],
  suppliers: [],
  parts: [],
  requests: [],
  quotations: [],
  reviews: [],
  messages: [],
  notifications: [],
  favorites: [],
  reports: [],
  meta: { seededAt: null, version: 1 },
}

let db = null
let writeTimer = null
let writing = false

export function load() {
  if (db) return db
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8')
    db = { ...structuredClone(EMPTY), ...JSON.parse(raw) }
  } catch {
    db = structuredClone(EMPTY)
  }
  return db
}

export function data() {
  return load()
}

/** Writes immediately; used by the seed script and on shutdown. */
export function flush() {
  if (!db || writing) return
  writing = true
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
    const tmp = `${DB_FILE}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2))
    fs.renameSync(tmp, DB_FILE)
  } finally {
    writing = false
  }
}

/** Debounced save - many small API writes collapse into one disk write. */
export function save() {
  if (writeTimer) clearTimeout(writeTimer)
  writeTimer = setTimeout(() => {
    writeTimer = null
    flush()
  }, 120)
}

export function replaceAll(next) {
  db = { ...structuredClone(EMPTY), ...next }
  flush()
  return db
}

export function isSeeded() {
  return fs.existsSync(DB_FILE)
}

/* ------------------------------------------------------------- collections */

export const all = (name) => load()[name] || []
export const find = (name, id) => all(name).find((row) => row.id === id) || null
export const where = (name, fn) => all(name).filter(fn)

export function insert(name, row) {
  load()[name].push(row)
  save()
  return row
}

export function update(name, id, patch) {
  const row = find(name, id)
  if (!row) return null
  Object.assign(row, patch)
  save()
  return row
}

export function remove(name, id) {
  const list = load()[name]
  const index = list.findIndex((row) => row.id === id)
  if (index === -1) return false
  list.splice(index, 1)
  save()
  return true
}

process.on('SIGINT', () => { flush(); process.exit(0) })
process.on('SIGTERM', () => { flush(); process.exit(0) })
