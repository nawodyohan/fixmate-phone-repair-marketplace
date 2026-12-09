/**
 * Builds the FixMate demo database at server-data/db.json.
 *
 *   npm run seed     - seeds only if the database does not exist yet
 *   npm run reset    - wipes and rebuilds (node server/seed.mjs --force)
 *
 * Every demo account uses the password  fixmate123
 */

import { TECHNICIANS, SUPPLIERS, PARTS, REVIEWS, REPORTS } from './data/people.mjs'
import { customers, requests, quotations, messages, favorites, iso } from './data/activity.mjs'
import { hashPassword } from './lib/auth.mjs'
import { replaceAll, isSeeded, DB_FILE } from './lib/store.mjs'

const force = process.argv.includes('--force')
const PASSWORD = 'fixmate123'

if (isSeeded() && !force) {
  console.log(`[seed] ${DB_FILE} already exists - nothing to do (use "npm run reset" to rebuild).`)
  process.exit(0)
}

const pw = hashPassword(PASSWORD)
/* ------------------------------------------------------------------- users */

const users = [
  ...customers.map((c) => ({
    id: c.id, name: c.name, email: c.email, phone: c.phone, role: 'customer',
    area: c.area, password: pw, joined: c.joined, blocked: !!c.blocked, avatarColor: null,
  })),
  ...TECHNICIANS.map((t) => ({
    id: t.userId, name: t.name,
    email: `${t.shopName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')}@example.com`,
    phone: t.phone, role: 'technician', area: t.area, password: pw,
    joined: '2025-06-01', blocked: false, technicianId: t.id,
  })),
  ...SUPPLIERS.map((s) => ({
    id: s.userId, name: s.name,
    email: `${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@example.com`,
    phone: s.phone, role: 'supplier', area: s.area, password: pw,
    joined: '2025-07-01', blocked: false, supplierId: s.id,
  })),
  {
    id: 'u-a01', name: 'FixMate Admin', email: 'admin@fixmate.lk', phone: '+94 70 000 0000',
    role: 'admin', area: 'Colombo 03 - Kollupitiya', password: pw, joined: '2024-11-02', blocked: false,
  },
]

/* ---------------------------------------------------------------- requests */

/* -------------------------------------------------------------- quotations */

/* ---------------------------------------------------------------- messages */

/* ----------------------------------------------------------- notifications */

const notifications = [
  { id: 'n-001', userId: 'u-001', type: 'quotation', title: 'New quotation from iRepair Lanka', body: 'LKR 8,500 - 11,000 for your Galaxy S23 charging port.', link: '/requests/req-904', read: false, createdAt: iso(1, 9) },
  { id: 'n-002', userId: 'u-001', type: 'message', title: 'FixPoint Mobile Care replied', body: 'Yes, part and labour both. 3-month warranty on the work.', link: '/messages', read: false, createdAt: iso(1, 11) },
  { id: 'n-003', userId: 'u-001', type: 'quotation', title: '3 quotations received', body: 'Compare the quotes for your Galaxy S23 repair.', link: '/requests/req-904', read: true, createdAt: iso(2, 17) },
  { id: 'n-004', userId: 'u-t01', type: 'request', title: 'New repair request nearby', body: 'Vivo Y27 - water damage in Maharagama.', link: '/technician/leads', read: false, createdAt: iso(1, 16) },
  { id: 'n-005', userId: 'u-t01', type: 'request', title: 'New repair request nearby', body: 'Redmi 13C - speaker problem in Dehiwala.', link: '/technician/leads', read: false, createdAt: iso(0, 8) },
]

/* ------------------------------------------------------------------- write */

const db = {
  users,
  technicians: TECHNICIANS.map((t) => ({ ...t })),
  suppliers: SUPPLIERS.map((s) => ({ ...s })),
  parts: PARTS.map((p) => ({ ...p })),
  requests,
  quotations,
  reviews: REVIEWS.map((r) => ({ ...r })),
  messages,
  notifications,
  favorites,
  reports: REPORTS.map((r) => ({ ...r })),
  meta: { seededAt: new Date().toISOString(), version: 1 },
}

replaceAll(db)

console.log(`[seed] wrote ${DB_FILE}`)
console.log(`[seed] ${users.length} users, ${db.technicians.length} technicians, ${db.suppliers.length} suppliers, ${db.parts.length} parts, ${requests.length} repair requests`)
console.log('[seed] demo accounts (password: fixmate123)')
console.log('       customer   methsara@example.com')
console.log('       technician fixpoint.mobile.care@example.com')
console.log('       supplier   pettah.spare.centre@example.com')
console.log('       admin      admin@fixmate.lk')
