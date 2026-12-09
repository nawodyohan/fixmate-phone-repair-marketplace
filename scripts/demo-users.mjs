/**
 * Creates the FixMate demo accounts in your Supabase project and fills it with
 * demo repair requests, quotations and chats.
 *
 *   npm run demo:users
 *
 * Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server.env (the service
 * key never goes in .env or the apps - it bypasses all security).
 * Run supabase/schema.sql and supabase/seed.sql first. Safe to run twice.
 * Every demo account uses the password  fixmate123
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TECHNICIANS, SUPPLIERS, REVIEWS } from '../server/data/people.mjs'
import { customers, requests, quotations, messages, favorites } from '../server/data/activity.mjs'
import { model, problem, brand } from '../server/data/catalog.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv(file) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const eq = t.indexOf('=')
      if (eq === -1) continue
      const key = t.slice(0, eq).trim()
      if (!(key in process.env)) process.env[key] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
    }
  } catch { /* no file */ }
}
loadEnv(path.join(root, 'server.env'))

const URL_ = (process.env.SUPABASE_URL || '').replace(/\/+$/, '')
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
if (!URL_ || !KEY || URL_.includes('YOUR-PROJECT') || KEY.includes('YOUR-')) {
  console.error('\n  Missing keys. Open server.env and fill in:\n    SUPABASE_URL=https://xxxx.supabase.co\n    SUPABASE_SERVICE_ROLE_KEY=<service_role / secret key>\n')
  process.exit(1)
}

const PASSWORD = 'fixmate123'
const headers = { apikey: KEY, 'Content-Type': 'application/json' }
if (KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${KEY}`

async function call(url, method = 'GET', body, extra = {}) {
  const res = await fetch(url, { method, headers: { ...headers, ...extra }, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch { /* not json */ }
  return { ok: res.ok, status: res.status, json, text }
}

const rest = async (method, pathAndQuery, body, prefer = 'return=minimal') => {
  const r = await call(`${URL_}/rest/v1/${pathAndQuery}`, method, body, { Prefer: prefer })
  if (!r.ok) throw new Error(`${method} ${pathAndQuery} -> ${r.status} ${r.text}`)
  return r.json
}

const snake = (k) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const snakeRow = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [snake(k), v]))

async function main() {
  // The shops must already exist, otherwise sign-up would invent new ones.
  const probe = await rest('GET', 'technicians?id=eq.t-001&select=id', undefined, 'return=representation')
  if (!probe || !probe.length) {
    console.error('\n  No technicians found. Run supabase/seed.sql in the SQL editor first.\n')
    process.exit(1)
  }

  // Existing accounts, so a second run does not fail.
  const existing = new Map()
  for (let page = 1; page < 20; page++) {
    const r = await call(`${URL_}/auth/v1/admin/users?page=${page}&per_page=200`)
    if (!r.ok) throw new Error(`Could not list users: ${r.status} ${r.text}`)
    const list = r.json?.users || []
    list.forEach((u) => existing.set((u.email || '').toLowerCase(), u.id))
    if (list.length < 200) break
  }

  const idMap = {} // placeholder id (u-001, u-t01 ...) -> real auth uuid

  async function ensureUser(placeholderId, { email, name, phone, area, lat, lng, role, extra = {} }) {
    const key = email.toLowerCase()
    if (existing.has(key)) {
      idMap[placeholderId] = existing.get(key)
      return false
    }
    const r = await call(`${URL_}/auth/v1/admin/users`, 'POST', {
      email, password: PASSWORD, email_confirm: true,
      user_metadata: { name, phone, area, lat, lng },
      app_metadata: { role, ...extra },
    })
    if (!r.ok) throw new Error(`Could not create ${email}: ${r.status} ${r.text}`)
    idMap[placeholderId] = r.json.id
    return true
  }

  let created = 0
  const AREAS = { }
  // Coordinates come from the technician/supplier rows; customers use their area centre.
  const centre = { 'Colombo 06 - Wellawatte': [6.8742, 79.8614], Nugegoda: [6.8649, 79.8997], Dehiwala: [6.8511, 79.8653],
    'Colombo 04 - Bambalapitiya': [6.8921, 79.8565], Maharagama: [6.8464, 79.9265], Moratuwa: [6.7731, 79.8816] }
  void AREAS

  for (const c of customers) {
    const [lat, lng] = centre[c.area] || centre['Colombo 06 - Wellawatte']
    if (await ensureUser(c.id, { email: c.email, name: c.name, phone: c.phone, area: c.area, lat, lng, role: 'customer' })) created++
  }
  for (const t of TECHNICIANS) {
    const email = `${t.shopName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')}@example.com`
    if (await ensureUser(t.userId, { email, name: t.name, phone: t.phone, area: t.area, lat: t.lat, lng: t.lng, role: 'technician', extra: { technician_id: t.id } })) created++
  }
  for (const s of SUPPLIERS) {
    const email = `${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@example.com`
    if (await ensureUser(s.userId, { email, name: s.name, phone: s.phone, area: s.area, lat: s.lat, lng: s.lng, role: 'supplier', extra: { supplier_id: s.id } })) created++
  }
  if (await ensureUser('u-a01', { email: 'admin@fixmate.lk', name: 'FixMate Admin', phone: '+94 70 000 0000', area: 'Colombo 03 - Kollupitiya', lat: 6.9022, lng: 79.8607, role: 'admin' })) created++
  console.log(`[demo] ${created} new accounts created, ${existing.size} already existed`)

  // A blocked customer, so the admin panel has something to unblock.
  for (const c of customers.filter((x) => x.blocked)) {
    await rest('PATCH', `profiles?id=eq.${idMap[c.id]}`, { blocked: true })
  }

  // Demo activity - only once.
  const already = await rest('GET', 'requests?id=eq.req-900&select=id', undefined, 'return=representation')
  if (already && already.length) {
    console.log('[demo] demo repair requests are already there - nothing more to add')
  } else {
    const reqRows = requests.map((r) => {
      const p = problem(r.problemId)
      return {
        ...snakeRow({ ...r, customerId: undefined }),
        customer_id: idMap[r.customerId],
        brand_name: brand(r.brandId)?.name,
        model_name: model(r.modelId)?.name,
        problem_name: p?.name,
        category: p?.category,
      }
    })
    await rest('POST', 'requests', reqRows)
    await rest('POST', 'quotations', quotations.map(snakeRow))
    await rest('POST', 'messages', messages.map((m) => ({
      ...snakeRow(m), customer_id: idMap[m.customerId], sender_id: idMap[m.senderId],
    })))
    await rest('POST', 'favorites', favorites.map((f) => ({ ...snakeRow(f), user_id: idMap[f.userId] })))
    for (const rv of REVIEWS.filter((x) => x.authorId && idMap[x.authorId])) {
      await rest('PATCH', `reviews?id=eq.${rv.id}`, { author_id: idMap[rv.authorId] })
    }
    console.log(`[demo] added ${requests.length} repair requests, ${quotations.length} quotations, ${messages.length} messages`)
  }

  console.log('\n  Done. Demo logins (password: fixmate123)')
  console.log('    customer    methsara@example.com')
  console.log('    technician  fixpoint.mobile.care@example.com')
  console.log('    supplier    pettah.spare.centre@example.com')
  console.log('    admin       admin@fixmate.lk\n')
}

main().catch((err) => {
  console.error('\n[demo] failed:', err.message, '\n')
  process.exit(1)
})
