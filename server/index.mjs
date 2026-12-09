/**
 * FixMate API server.
 *
 *   node server/index.mjs                 API only, port 5174
 *   node server/index.mjs --serve-static  also serves the built web app in dist/
 *
 * Runs on node:http with no npm dependencies. Data lives in
 * server-data/db.json via server/lib/store.mjs.
 */

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

import * as store from './lib/store.mjs'
import { hashPassword, verifyPassword, loadSecret, signToken, verifyToken, newId } from './lib/auth.mjs'
import { estimate } from './lib/estimate.mjs'
import { distanceKm, relevanceScore } from './lib/geo.mjs'
import {
  createRouter, json, readBody, applyCors, serveStatic,
  HttpError, badRequest, unauthorized, forbidden, notFound,
} from './lib/http.mjs'
import {
  BRANDS, MODELS, PROBLEMS, AREAS, REPAIR_CATEGORIES, PART_CATEGORIES,
  DEFAULT_AREA, model as findModel, brand as findBrand, problem as findProblem, area as findArea,
} from './data/catalog.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '..')
const DIST = path.join(ROOT, 'dist')

/* ----------------------------------------------------------- configuration */

function loadEnvFile(file) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      const value = trimmed.slice(eq + 1).trim()
      if (!(key in process.env)) process.env[key] = value
    }
  } catch {
    // no server.env - environment variables or defaults are used
  }
}
loadEnvFile(path.join(ROOT, 'server.env'))

const PORT = Number(process.env.PORT || 5174)
const SERVE_STATIC = process.argv.includes('--serve-static')
const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',').map((s) => s.trim()).filter(Boolean)

const SECRET = loadSecret(store.DATA_DIR)

if (!store.isSeeded()) {
  console.log('[fixmate] no database found - run "npm run seed" first.')
}
store.load()

/* ------------------------------------------------------------------ helpers */

const publicUser = (u) => u && ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role,
  area: u.area, joined: u.joined, blocked: !!u.blocked,
  technicianId: u.technicianId || null, supplierId: u.supplierId || null,
})

function currentUser(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  const payload = verifyToken(token, SECRET)
  if (!payload) return null
  const user = store.find('users', payload.sub)
  if (!user || user.blocked) return null
  return user
}

function requireUser(req) {
  const user = currentUser(req)
  if (!user) throw unauthorized()
  return user
}

function requireRole(req, ...roles) {
  const user = requireUser(req)
  if (!roles.includes(user.role)) throw forbidden(`This area is for ${roles.join(' or ')} accounts`)
  return user
}

const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))
const nowIso = () => new Date().toISOString()

function notify(userId, type, title, body, link) {
  if (!userId) return
  store.insert('notifications', {
    id: newId('n'), userId, type, title, body, link, read: false, createdAt: nowIso(),
  })
}

/** Recomputes a technician's rating from visible reviews. */
function recomputeRating(technicianId) {
  const visible = store.where('reviews', (r) => r.technicianId === technicianId && !r.hidden)
  const tech = store.find('technicians', technicianId)
  if (!tech) return
  if (!visible.length) {
    store.update('technicians', technicianId, { rating: 0, reviewCount: 0 })
    return
  }
  const sum = visible.reduce((acc, r) => acc + (r.rating || 0), 0)
  store.update('technicians', technicianId, {
    rating: Math.round((sum / visible.length) * 10) / 10,
    reviewCount: visible.length,
  })
}

function withDistance(row, lat, lng) {
  const d = lat != null && lng != null ? distanceKm(lat, lng, row.lat, row.lng) : null
  return { ...row, distanceKm: d }
}

function paginate(list, page, perPage) {
  const p = Math.max(1, page || 1)
  const size = Math.min(60, Math.max(1, perPage || 12))
  const start = (p - 1) * size
  return {
    items: list.slice(start, start + size),
    page: p,
    perPage: size,
    total: list.length,
    totalPages: Math.max(1, Math.ceil(list.length / size)),
  }
}

/* ------------------------------------------------------------------- routes */

const router = createRouter()

router.get('/api/health', (_req, res) => {
  const db = store.data()
  json(res, 200, {
    ok: true,
    app: 'FixMate API',
    seeded: !!db.meta?.seededAt,
    counts: {
      users: db.users.length,
      technicians: db.technicians.length,
      suppliers: db.suppliers.length,
      parts: db.parts.length,
      requests: db.requests.length,
    },
  })
})

/* ---- auth ---------------------------------------------------------------- */

router.post('/api/auth/register', async (req, res) => {
  const body = await readBody(req)
  const name = str(body.name, 80)
  const email = str(body.email, 120).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const role = ['customer', 'technician', 'supplier'].includes(body.role) ? body.role : 'customer'

  const errors = {}
  if (name.length < 2) errors.name = 'Enter your full name'
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = 'Enter a valid email address'
  if (password.length < 6) errors.password = 'Password must be at least 6 characters'
  if (store.all('users').some((u) => u.email.toLowerCase() === email)) {
    errors.email = 'An account already uses this email'
  }
  if (Object.keys(errors).length) throw badRequest('Please check the form', errors)

  const user = {
    id: newId('u'), name, email, phone: str(body.phone, 30),
    role, area: str(body.area, 80) || DEFAULT_AREA.name,
    password: hashPassword(password), joined: nowIso().slice(0, 10), blocked: false,
  }

  if (role === 'technician') {
    const techId = newId('t')
    const place = findArea(user.area)
    store.insert('technicians', {
      id: techId, userId: user.id, name, shopName: str(body.shopName, 80) || `${name}'s Repairs`,
      initials: name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(),
      lat: place.lat, lng: place.lng, area: user.area, city: user.area.split(' - ')[0],
      rating: 0, reviewCount: 0, completedRepairs: 0,
      categories: Array.isArray(body.categories) ? body.categories.slice(0, 10) : [],
      serviceChargeLow: num(body.serviceChargeLow) || 1000,
      serviceChargeHigh: num(body.serviceChargeHigh) || 5000,
      workingHours: str(body.workingHours, 80) || 'Mon-Sat, 9.00 AM - 6.00 PM',
      available: true, verified: false,
      phone: user.phone, whatsapp: user.phone,
      about: str(body.about, 600), yearsExperience: num(body.yearsExperience) || 1,
      services: [],
    })
    user.technicianId = techId
  }

  if (role === 'supplier') {
    const supId = newId('sp')
    const place = findArea(user.area)
    store.insert('suppliers', {
      id: supId, userId: user.id, name: str(body.shopName, 80) || name,
      area: user.area, city: user.area.split(' - ')[0], lat: place.lat, lng: place.lng,
      rating: 0, reviewCount: 0, phone: user.phone, verified: false,
      hours: str(body.workingHours, 80) || 'Mon-Sat, 9.00 AM - 6.00 PM',
    })
    user.supplierId = supId
  }

  store.insert('users', user)
  const token = signToken({ sub: user.id, role: user.role }, SECRET)
  json(res, 201, { token, user: publicUser(user) })
})

router.post('/api/auth/login', async (req, res) => {
  const body = await readBody(req)
  const email = str(body.email, 120).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const user = store.all('users').find((u) => u.email.toLowerCase() === email)
  if (!user || !verifyPassword(password, user.password)) {
    throw new HttpError(401, 'Email or password is incorrect')
  }
  if (user.blocked) throw forbidden('This account has been blocked. Contact FixMate support.')
  const token = signToken({ sub: user.id, role: user.role }, SECRET)
  json(res, 200, { token, user: publicUser(user) })
})

router.get('/api/auth/me', (req, res) => {
  const user = requireUser(req)
  json(res, 200, { user: publicUser(user) })
})

router.patch('/api/auth/me', async (req, res) => {
  const user = requireUser(req)
  const body = await readBody(req)
  const patch = {}
  if (body.name !== undefined) patch.name = str(body.name, 80)
  if (body.phone !== undefined) patch.phone = str(body.phone, 30)
  if (body.area !== undefined) patch.area = str(body.area, 80)
  if (body.password) {
    if (String(body.password).length < 6) throw badRequest('Password must be at least 6 characters')
    patch.password = hashPassword(String(body.password))
  }
  store.update('users', user.id, patch)
  json(res, 200, { user: publicUser(store.find('users', user.id)) })
})

/* ---- catalogue and estimate --------------------------------------------- */

router.get('/api/catalog', (_req, res) => {
  json(res, 200, {
    brands: BRANDS,
    models: MODELS,
    problems: PROBLEMS,
    areas: AREAS,
    repairCategories: REPAIR_CATEGORIES,
    partCategories: PART_CATEGORIES,
    defaultArea: DEFAULT_AREA,
  })
})

router.post('/api/estimate', async (req, res) => {
  const body = await readBody(req)
  const result = estimate(str(body.problemId, 40), str(body.modelId, 40) || null)
  if (!result) throw badRequest('Choose a problem to estimate')

  // Suggest the technicians and parts that fit this fault.
  const place = body.area ? findArea(str(body.area, 80)) : DEFAULT_AREA
  const lat = num(body.lat) ?? place.lat
  const lng = num(body.lng) ?? place.lng

  const technicians = store.all('technicians')
    .filter((t) => t.categories.includes(result.category) && t.available)
    .map((t) => withDistance(t, lat, lng))
    .sort((a, b) => relevanceScore(a, a.distanceKm) - relevanceScore(b, b.distanceKm))
    .slice(0, 4)

  const parts = result.modelId
    ? store.all('parts').filter((p) => p.models.includes(result.modelId)).slice(0, 4)
    : []

  json(res, 200, { estimate: result, technicians, parts })
})

/* ---- technicians --------------------------------------------------------- */

router.get('/api/technicians', (req, res) => {
  const q = new URL(req.url, 'http://localhost').searchParams
  const place = q.get('area') ? findArea(q.get('area')) : DEFAULT_AREA
  const lat = num(q.get('lat')) ?? place.lat
  const lng = num(q.get('lng')) ?? place.lng
  const search = (q.get('q') || '').toLowerCase().trim()
  const category = q.get('category')
  const minRating = num(q.get('minRating'))
  const maxPrice = num(q.get('maxPrice'))
  const maxDistance = num(q.get('maxDistance'))
  const sort = q.get('sort') || 'relevance'

  let list = store.all('technicians').map((t) => withDistance(t, lat, lng))

  if (category) list = list.filter((t) => t.categories.includes(category))
  if (q.get('available') === 'true') list = list.filter((t) => t.available)
  if (q.get('verified') === 'true') list = list.filter((t) => t.verified)
  if (minRating) list = list.filter((t) => t.rating >= minRating)
  if (maxPrice) list = list.filter((t) => t.serviceChargeLow <= maxPrice)
  if (maxDistance) list = list.filter((t) => t.distanceKm != null && t.distanceKm <= maxDistance)
  if (search) {
    list = list.filter((t) =>
      `${t.shopName} ${t.name} ${t.area} ${t.about}`.toLowerCase().includes(search))
  }

  const sorters = {
    distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    price: (a, b) => a.serviceChargeLow - b.serviceChargeLow,
    experience: (a, b) => b.completedRepairs - a.completedRepairs,
    relevance: (a, b) => relevanceScore(a, a.distanceKm) - relevanceScore(b, b.distanceKm),
  }
  list.sort(sorters[sort] || sorters.relevance)

  json(res, 200, paginate(list, num(q.get('page')), num(q.get('perPage'))))
})

router.get('/api/technicians/:id', (req, res, params) => {
  const tech = store.find('technicians', params.id)
  if (!tech) throw notFound('Technician not found')
  const q = new URL(req.url, 'http://localhost').searchParams
  const place = q.get('area') ? findArea(q.get('area')) : DEFAULT_AREA
  const reviews = store.where('reviews', (r) => r.technicianId === tech.id && !r.hidden)
    .sort((a, b) => b.date.localeCompare(a.date))
  const completed = store.where('requests', (r) => r.assignedTechnicianId === tech.id && r.status === 'completed')
  json(res, 200, {
    technician: withDistance(tech, num(q.get('lat')) ?? place.lat, num(q.get('lng')) ?? place.lng),
    reviews,
    stats: {
      completedHere: completed.length,
      breakdown: ['repairQuality', 'serviceQuality', 'priceSatisfaction', 'timeTaken']
        .reduce((acc, key) => {
          const vals = reviews.map((r) => r[key]).filter((v) => typeof v === 'number')
          acc[key] = vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : 0
          return acc
        }, {}),
    },
  })
})

router.patch('/api/technicians/:id', async (req, res, params) => {
  const user = requireRole(req, 'technician', 'admin')
  const tech = store.find('technicians', params.id)
  if (!tech) throw notFound('Technician not found')
  if (user.role === 'technician' && tech.userId !== user.id) throw forbidden()

  const body = await readBody(req)
  const patch = {}
  for (const key of ['shopName', 'about', 'workingHours']) {
    if (body[key] !== undefined) patch[key] = str(body[key], 600)
  }
  for (const key of ['serviceChargeLow', 'serviceChargeHigh', 'yearsExperience']) {
    if (body[key] !== undefined) patch[key] = num(body[key])
  }
  if (body.available !== undefined) patch.available = !!body.available
  if (Array.isArray(body.categories)) patch.categories = body.categories.slice(0, 10)
  if (Array.isArray(body.services)) {
    patch.services = body.services.slice(0, 20).map((s) => ({
      id: s.id || newId('s'),
      category: str(s.category, 30),
      name: str(s.name, 80),
      low: num(s.low) || 0,
      high: num(s.high) || 0,
      time: str(s.time, 40),
    }))
  }
  if (body.area !== undefined) {
    const place = findArea(str(body.area, 80))
    patch.area = place.name
    patch.lat = place.lat
    patch.lng = place.lng
  }
  // Only an admin may change the verification badge.
  if (user.role === 'admin' && body.verified !== undefined) patch.verified = !!body.verified

  json(res, 200, { technician: store.update('technicians', tech.id, patch) })
})

router.post('/api/technicians/:id/reviews', async (req, res, params) => {
  const user = requireRole(req, 'customer')
  const tech = store.find('technicians', params.id)
  if (!tech) throw notFound('Technician not found')
  const body = await readBody(req)

  const rating = Math.min(5, Math.max(1, Math.round(num(body.rating) || 0)))
  if (!rating) throw badRequest('Give a star rating from 1 to 5')
  const text = str(body.text, 1000)
  if (text.length < 5) throw badRequest('Write a short review so other customers know what to expect')

  const review = {
    id: newId('r'), technicianId: tech.id, authorId: user.id, authorName: user.name,
    requestId: str(body.requestId, 40) || null,
    rating,
    repairQuality: Math.min(5, Math.max(1, Math.round(num(body.repairQuality) || rating))),
    serviceQuality: Math.min(5, Math.max(1, Math.round(num(body.serviceQuality) || rating))),
    priceSatisfaction: Math.min(5, Math.max(1, Math.round(num(body.priceSatisfaction) || rating))),
    timeTaken: Math.min(5, Math.max(1, Math.round(num(body.timeTaken) || rating))),
    text, date: nowIso().slice(0, 10),
    verified: !!body.requestId, hidden: false,
  }
  store.insert('reviews', review)
  recomputeRating(tech.id)
  notify(tech.userId, 'review', `New ${rating}-star review`, text.slice(0, 90), `/technician/reviews`)
  json(res, 201, { review })
})

/* ---- spare parts and suppliers ------------------------------------------- */

router.get('/api/parts', (req, res) => {
  const q = new URL(req.url, 'http://localhost').searchParams
  const place = q.get('area') ? findArea(q.get('area')) : DEFAULT_AREA
  const lat = num(q.get('lat')) ?? place.lat
  const lng = num(q.get('lng')) ?? place.lng
  const search = (q.get('q') || '').toLowerCase().trim()
  const suppliers = store.all('suppliers')

  let list = store.all('parts').map((p) => {
    const supplier = suppliers.find((s) => s.id === p.supplierId) || null
    return {
      ...p,
      supplierName: supplier ? supplier.name : 'Unknown supplier',
      supplierArea: supplier ? supplier.area : '',
      supplierRating: supplier ? supplier.rating : 0,
      distanceKm: supplier ? distanceKm(lat, lng, supplier.lat, supplier.lng) : null,
      compatibleModels: p.models.map((id) => findModel(id)?.name).filter(Boolean),
    }
  })

  if (q.get('category')) list = list.filter((p) => p.category === q.get('category'))
  if (q.get('quality')) list = list.filter((p) => p.quality === q.get('quality'))
  if (q.get('modelId')) list = list.filter((p) => p.models.includes(q.get('modelId')))
  if (q.get('supplierId')) list = list.filter((p) => p.supplierId === q.get('supplierId'))
  if (q.get('inStock') === 'true') list = list.filter((p) => p.inStock)
  if (num(q.get('maxPrice'))) list = list.filter((p) => p.price <= num(q.get('maxPrice')))
  if (search) {
    list = list.filter((p) =>
      `${p.name} ${p.note} ${p.supplierName} ${p.compatibleModels.join(' ')}`.toLowerCase().includes(search))
  }

  const sort = q.get('sort') || 'relevance'
  const sorters = {
    price_low: (a, b) => a.price - b.price,
    price_high: (a, b) => b.price - a.price,
    distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
    rating: (a, b) => b.supplierRating - a.supplierRating,
    relevance: (a, b) => Number(b.inStock) - Number(a.inStock) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
  }
  list.sort(sorters[sort] || sorters.relevance)

  json(res, 200, paginate(list, num(q.get('page')), num(q.get('perPage'))))
})

router.get('/api/parts/:id', (req, res, params) => {
  const part = store.find('parts', params.id)
  if (!part) throw notFound('Spare part not found')
  const supplier = store.find('suppliers', part.supplierId)
  const alternatives = store.all('parts')
    .filter((p) => p.id !== part.id && p.models.some((m) => part.models.includes(m)) && p.category === part.category)
    .map((p) => ({ ...p, supplierName: store.find('suppliers', p.supplierId)?.name || '' }))
  json(res, 200, {
    part: { ...part, compatibleModels: part.models.map((id) => findModel(id)?.name).filter(Boolean) },
    supplier,
    alternatives,
  })
})

router.get('/api/suppliers', (_req, res) => {
  const parts = store.all('parts')
  json(res, 200, {
    items: store.all('suppliers').map((s) => ({
      ...s, partCount: parts.filter((p) => p.supplierId === s.id).length,
    })),
  })
})

/* ---- supplier dashboard -------------------------------------------------- */

router.get('/api/supplier/parts', (req, res) => {
  const user = requireRole(req, 'supplier')
  json(res, 200, { items: store.where('parts', (p) => p.supplierId === user.supplierId) })
})

router.post('/api/supplier/parts', async (req, res) => {
  const user = requireRole(req, 'supplier')
  const body = await readBody(req)
  const name = str(body.name, 120)
  if (name.length < 3) throw badRequest('Enter the part name')
  const part = {
    id: newId('p'), name,
    category: str(body.category, 40) || 'display',
    quality: ['original', 'oem_plus', 'copy', 'refurbished'].includes(body.quality) ? body.quality : 'copy',
    models: Array.isArray(body.models) ? body.models.slice(0, 20) : [],
    note: str(body.note, 300),
    price: num(body.price) || 0,
    stock: num(body.stock) || 0,
    inStock: (num(body.stock) || 0) > 0,
    supplierId: user.supplierId,
    warrantyMonths: num(body.warrantyMonths) || 0,
  }
  store.insert('parts', part)
  json(res, 201, { part })
})

router.patch('/api/supplier/parts/:id', async (req, res, params) => {
  const user = requireRole(req, 'supplier', 'admin')
  const part = store.find('parts', params.id)
  if (!part) throw notFound('Spare part not found')
  if (user.role === 'supplier' && part.supplierId !== user.supplierId) throw forbidden()
  const body = await readBody(req)
  const patch = {}
  if (body.name !== undefined) patch.name = str(body.name, 120)
  if (body.note !== undefined) patch.note = str(body.note, 300)
  if (body.category !== undefined) patch.category = str(body.category, 40)
  if (body.quality !== undefined) patch.quality = str(body.quality, 20)
  if (Array.isArray(body.models)) patch.models = body.models.slice(0, 20)
  if (body.price !== undefined) patch.price = num(body.price)
  if (body.warrantyMonths !== undefined) patch.warrantyMonths = num(body.warrantyMonths)
  if (body.stock !== undefined) {
    patch.stock = num(body.stock)
    patch.inStock = patch.stock > 0
  }
  json(res, 200, { part: store.update('parts', part.id, patch) })
})

router.delete('/api/supplier/parts/:id', (req, res, params) => {
  const user = requireRole(req, 'supplier', 'admin')
  const part = store.find('parts', params.id)
  if (!part) throw notFound('Spare part not found')
  if (user.role === 'supplier' && part.supplierId !== user.supplierId) throw forbidden()
  store.remove('parts', part.id)
  json(res, 200, { ok: true })
})

/* ---- repair requests ----------------------------------------------------- */

const decorateRequest = (r) => ({
  ...r,
  brandName: findBrand(r.brandId)?.name || r.brandId,
  modelName: findModel(r.modelId)?.name || r.modelId,
  problemName: findProblem(r.problemId)?.name || r.problemId,
  category: findProblem(r.problemId)?.category || 'other',
  quotationCount: store.where('quotations', (q) => q.requestId === r.id).length,
  technicianName: r.assignedTechnicianId
    ? store.find('technicians', r.assignedTechnicianId)?.shopName || null
    : null,
})

router.get('/api/requests', (req, res) => {
  const user = requireUser(req)
  const q = new URL(req.url, 'http://localhost').searchParams
  let list

  if (user.role === 'customer') {
    list = store.where('requests', (r) => r.customerId === user.id)
  } else if (user.role === 'technician') {
    const quoted = new Set(store.where('quotations', (x) => x.technicianId === user.technicianId).map((x) => x.requestId))
    list = store.where('requests', (r) => r.assignedTechnicianId === user.technicianId || quoted.has(r.id))
  } else if (user.role === 'admin') {
    list = store.all('requests')
  } else {
    list = []
  }

  if (q.get('status')) list = list.filter((r) => r.status === q.get('status'))
  list = list.map(decorateRequest).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  json(res, 200, { items: list })
})

router.post('/api/requests', async (req, res) => {
  const user = requireRole(req, 'customer')
  const body = await readBody(req)

  const problemId = str(body.problemId, 40)
  const problem = findProblem(problemId)
  if (!problem) throw badRequest('Choose what is wrong with the phone', { problemId: 'Required' })
  const modelId = str(body.modelId, 40)
  if (!findModel(modelId)) throw badRequest('Choose your phone model', { modelId: 'Required' })

  const est = estimate(problemId, modelId)
  const place = findArea(str(body.area, 80) || user.area)

  const request = {
    id: newId('req'),
    customerId: user.id, customerName: user.name,
    brandId: str(body.brandId, 40) || findModel(modelId).brandId,
    modelId, problemId,
    notes: str(body.notes, 1000),
    photos: Array.isArray(body.photos) ? body.photos.slice(0, 6).map((p) => str(p, 300)) : [],
    area: place.name, lat: place.lat, lng: place.lng,
    preferredTime: str(body.preferredTime, 80),
    budgetLow: num(body.budgetLow), budgetHigh: num(body.budgetHigh),
    estimateLow: est.totalLow, estimateHigh: est.totalHigh,
    status: 'open', assignedTechnicianId: null,
    createdAt: nowIso(), updatedAt: nowIso(),
  }
  store.insert('requests', request)

  // Tell nearby technicians who cover this fault that a lead is waiting.
  store.all('technicians')
    .filter((t) => t.available && t.categories.includes(problem.category))
    .map((t) => ({ t, d: distanceKm(place.lat, place.lng, t.lat, t.lng) }))
    .filter(({ d }) => d != null && d <= 15)
    .slice(0, 8)
    .forEach(({ t }) => notify(
      t.userId, 'request', 'New repair request nearby',
      `${findModel(modelId).name} - ${problem.name.toLowerCase()} in ${place.name}.`,
      '/technician/leads',
    ))

  json(res, 201, { request: decorateRequest(request) })
})

router.get('/api/requests/:id', (req, res, params) => {
  const user = requireUser(req)
  const request = store.find('requests', params.id)
  if (!request) throw notFound('Repair request not found')

  const isOwner = request.customerId === user.id
  const isAssigned = user.technicianId && request.assignedTechnicianId === user.technicianId
  const hasQuoted = user.technicianId &&
    store.where('quotations', (q) => q.requestId === request.id && q.technicianId === user.technicianId).length > 0
  const isOpenLead = user.role === 'technician' && request.status === 'open'
  if (!isOwner && !isAssigned && !hasQuoted && !isOpenLead && user.role !== 'admin') throw forbidden()

  const quotations = store.where('quotations', (q) => q.requestId === request.id)
    .map((q) => {
      const tech = store.find('technicians', q.technicianId)
      return {
        ...q,
        technicianRating: tech?.rating ?? 0,
        technicianVerified: tech?.verified ?? false,
        technicianArea: tech?.area ?? '',
        distanceKm: tech ? distanceKm(request.lat, request.lng, tech.lat, tech.lng) : null,
      }
    })
    .sort((a, b) => a.priceLow - b.priceLow)

  json(res, 200, {
    request: decorateRequest(request),
    quotations,
    estimate: estimate(request.problemId, request.modelId),
  })
})

router.patch('/api/requests/:id', async (req, res, params) => {
  const user = requireUser(req)
  const request = store.find('requests', params.id)
  if (!request) throw notFound('Repair request not found')
  const body = await readBody(req)
  const patch = { updatedAt: nowIso() }

  const isOwner = request.customerId === user.id
  const isAssigned = user.technicianId && request.assignedTechnicianId === user.technicianId

  const CUSTOMER_STATUSES = ['open', 'cancelled', 'completed']
  const TECH_STATUSES = ['in_progress', 'completed', 'open']

  if (body.status !== undefined) {
    const next = str(body.status, 20)
    if (isOwner && !CUSTOMER_STATUSES.includes(next)) throw badRequest('You cannot set that status')
    if (isAssigned && !TECH_STATUSES.includes(next)) throw badRequest('You cannot set that status')
    if (!isOwner && !isAssigned && user.role !== 'admin') throw forbidden()
    patch.status = next

    if (next === 'completed' && request.assignedTechnicianId) {
      const tech = store.find('technicians', request.assignedTechnicianId)
      if (tech) store.update('technicians', tech.id, { completedRepairs: (tech.completedRepairs || 0) + 1 })
      notify(request.customerId, 'status', 'Repair marked complete',
        'Leave a review to help other customers choose.', `/requests/${request.id}`)
    } else if (next === 'in_progress') {
      notify(request.customerId, 'status', 'Repair in progress',
        `${store.find('technicians', request.assignedTechnicianId)?.shopName || 'Your technician'} has started work.`,
        `/requests/${request.id}`)
    }
  }

  if (isOwner) {
    if (body.notes !== undefined) patch.notes = str(body.notes, 1000)
    if (body.preferredTime !== undefined) patch.preferredTime = str(body.preferredTime, 80)
    if (body.budgetLow !== undefined) patch.budgetLow = num(body.budgetLow)
    if (body.budgetHigh !== undefined) patch.budgetHigh = num(body.budgetHigh)
  } else if (!isAssigned && user.role !== 'admin') {
    throw forbidden()
  }

  json(res, 200, { request: decorateRequest(store.update('requests', request.id, patch)) })
})

/* ---- quotations ---------------------------------------------------------- */

router.post('/api/requests/:id/quotations', async (req, res, params) => {
  const user = requireRole(req, 'technician')
  const request = store.find('requests', params.id)
  if (!request) throw notFound('Repair request not found')
  if (!['open', 'quoted'].includes(request.status)) {
    throw badRequest('This request is no longer accepting quotations')
  }
  const existing = store.where('quotations',
    (q) => q.requestId === request.id && q.technicianId === user.technicianId)
  if (existing.length) throw badRequest('You have already quoted for this request')

  const body = await readBody(req)
  const priceLow = num(body.priceLow)
  const priceHigh = num(body.priceHigh)
  if (!priceLow || !priceHigh) throw badRequest('Enter your price range', { priceLow: 'Required' })
  if (priceHigh < priceLow) throw badRequest('The higher price must be above the lower price')

  const tech = store.find('technicians', user.technicianId)
  const quotation = {
    id: newId('q'), requestId: request.id, technicianId: tech.id, technicianName: tech.shopName,
    priceLow, priceHigh,
    timeEstimate: str(body.timeEstimate, 60),
    partsNeeded: str(body.partsNeeded, 200),
    available: str(body.available, 80),
    note: str(body.note, 600),
    status: 'pending', createdAt: nowIso(),
  }
  store.insert('quotations', quotation)
  if (request.status === 'open') store.update('requests', request.id, { status: 'quoted', updatedAt: nowIso() })

  notify(request.customerId, 'quotation', `New quotation from ${tech.shopName}`,
    `LKR ${priceLow.toLocaleString()} - ${priceHigh.toLocaleString()} for your ${findModel(request.modelId)?.name || 'phone'}.`,
    `/requests/${request.id}`)

  json(res, 201, { quotation })
})

router.patch('/api/quotations/:id', async (req, res, params) => {
  const user = requireUser(req)
  const quotation = store.find('quotations', params.id)
  if (!quotation) throw notFound('Quotation not found')
  const request = store.find('requests', quotation.requestId)
  const body = await readBody(req)
  const action = str(body.action, 20)

  if (action === 'accept' || action === 'decline') {
    if (!request || request.customerId !== user.id) throw forbidden()
    if (action === 'accept') {
      store.update('quotations', quotation.id, { status: 'accepted' })
      store.where('quotations', (q) => q.requestId === request.id && q.id !== quotation.id)
        .forEach((q) => {
          store.update('quotations', q.id, { status: 'declined' })
          const other = store.find('technicians', q.technicianId)
          if (other) notify(other.userId, 'quotation', 'Quotation not selected',
            `The customer chose another technician for request ${request.id}.`, '/technician/quotations')
        })
      store.update('requests', request.id, {
        status: 'in_progress', assignedTechnicianId: quotation.technicianId, updatedAt: nowIso(),
      })
      const tech = store.find('technicians', quotation.technicianId)
      if (tech) notify(tech.userId, 'quotation', 'Your quotation was accepted',
        `${request.customerName} accepted your quote. Contact them to arrange the repair.`,
        '/technician/jobs')
    } else {
      store.update('quotations', quotation.id, { status: 'declined' })
    }
  } else if (action === 'withdraw') {
    const tech = store.find('technicians', quotation.technicianId)
    if (!tech || tech.userId !== user.id) throw forbidden()
    store.update('quotations', quotation.id, { status: 'withdrawn' })
  } else {
    throw badRequest('Unknown action')
  }

  json(res, 200, { quotation: store.find('quotations', quotation.id) })
})

/* ---- technician workspace ------------------------------------------------ */

router.get('/api/technician/leads', (req, res) => {
  const user = requireRole(req, 'technician')
  const tech = store.find('technicians', user.technicianId)
  if (!tech) throw notFound('Technician profile not found')
  const quoted = new Set(store.where('quotations', (q) => q.technicianId === tech.id).map((q) => q.requestId))

  const leads = store.where('requests', (r) => ['open', 'quoted'].includes(r.status))
    .map((r) => ({
      ...decorateRequest(r),
      distanceKm: distanceKm(tech.lat, tech.lng, r.lat, r.lng),
      alreadyQuoted: quoted.has(r.id),
      matchesCategory: tech.categories.includes(findProblem(r.problemId)?.category),
    }))
    .sort((a, b) =>
      Number(b.matchesCategory) - Number(a.matchesCategory) ||
      (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))

  json(res, 200, { items: leads })
})

router.get('/api/technician/summary', (req, res) => {
  const user = requireRole(req, 'technician')
  const tech = store.find('technicians', user.technicianId)
  if (!tech) throw notFound('Technician profile not found')

  const myQuotes = store.where('quotations', (q) => q.technicianId === tech.id)
  const accepted = myQuotes.filter((q) => q.status === 'accepted')
  const jobs = store.where('requests', (r) => r.assignedTechnicianId === tech.id)
  const completed = jobs.filter((r) => r.status === 'completed')

  // Earnings use the midpoint of the accepted quote - the platform records a
  // range, not a settled invoice.
  const earnings = accepted.reduce((sum, q) => sum + (q.priceLow + q.priceHigh) / 2, 0)
  const reviews = store.where('reviews', (r) => r.technicianId === tech.id && !r.hidden)

  json(res, 200, {
    technician: tech,
    stats: {
      openLeads: store.where('requests', (r) => ['open', 'quoted'].includes(r.status)).length,
      quotesSent: myQuotes.length,
      quotesAccepted: accepted.length,
      winRate: myQuotes.length ? Math.round((accepted.length / myQuotes.length) * 100) : 0,
      activeJobs: jobs.filter((r) => r.status === 'in_progress').length,
      completedJobs: completed.length,
      lifetimeRepairs: tech.completedRepairs,
      estimatedEarnings: Math.round(earnings),
      rating: tech.rating,
      reviewCount: reviews.length,
    },
    recentReviews: reviews.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    jobs: jobs.map(decorateRequest).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    quotations: myQuotes.map((q) => ({
      ...q,
      request: decorateRequest(store.find('requests', q.requestId) || {}),
    })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  })
})

/* ---- messages ------------------------------------------------------------ */

router.get('/api/messages/threads', (req, res) => {
  const user = requireUser(req)
  const mine = store.all('messages').filter((m) =>
    user.role === 'technician' ? m.technicianId === user.technicianId : m.customerId === user.id)

  const byThread = new Map()
  for (const m of mine) {
    const current = byThread.get(m.threadId)
    if (!current || m.createdAt > current.createdAt) byThread.set(m.threadId, m)
  }

  const threads = [...byThread.values()].map((last) => {
    const tech = store.find('technicians', last.technicianId)
    const customer = store.find('users', last.customerId)
    const request = store.find('requests', last.requestId)
    return {
      threadId: last.threadId,
      requestId: last.requestId,
      title: user.role === 'technician' ? (customer?.name || 'Customer') : (tech?.shopName || 'Technician'),
      subtitle: request ? `${findModel(request.modelId)?.name || ''} - ${findProblem(request.problemId)?.name || ''}` : '',
      initials: user.role === 'technician'
        ? (customer?.name || 'C').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
        : (tech?.initials || 'FM'),
      lastMessage: last.text,
      lastAt: last.createdAt,
      unread: mine.filter((m) => m.threadId === last.threadId && !m.read &&
        m.senderRole !== (user.role === 'technician' ? 'technician' : 'customer')).length,
    }
  }).sort((a, b) => b.lastAt.localeCompare(a.lastAt))

  json(res, 200, { items: threads })
})

router.get('/api/messages/:threadId', (req, res, params) => {
  const user = requireUser(req)
  const list = store.where('messages', (m) => m.threadId === params.threadId)
  if (!list.length) return json(res, 200, { items: [] })
  const first = list[0]
  const mine = user.role === 'technician' ? first.technicianId === user.technicianId : first.customerId === user.id
  if (!mine && user.role !== 'admin') throw forbidden()

  // Mark the other side's messages as read.
  const myRole = user.role === 'technician' ? 'technician' : 'customer'
  list.filter((m) => m.senderRole !== myRole && !m.read)
    .forEach((m) => store.update('messages', m.id, { read: true }))

  json(res, 200, { items: list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)) })
})

router.post('/api/messages', async (req, res) => {
  const user = requireUser(req)
  const body = await readBody(req)
  const text = str(body.text, 1500)
  if (!text) throw badRequest('Type a message first')

  const requestId = str(body.requestId, 40)
  const technicianId = str(body.technicianId, 40)
  const request = requestId ? store.find('requests', requestId) : null
  const tech = store.find('technicians', technicianId || (user.technicianId ?? ''))
  if (!tech) throw badRequest('Choose a technician to message')

  const customerId = user.role === 'technician' ? (request?.customerId || str(body.customerId, 40)) : user.id
  if (!customerId) throw badRequest('Cannot work out who this conversation is with')

  const message = {
    id: newId('m'),
    // A thread is one customer talking to one technician about one request;
    // messages sent without a request fall back to a direct thread.
    threadId: requestId ? `${requestId}:${tech.id}` : `direct-${customerId}:${tech.id}`,
    requestId: requestId || null,
    customerId, technicianId: tech.id,
    senderId: user.id,
    senderRole: user.role === 'technician' ? 'technician' : 'customer',
    text, createdAt: nowIso(), read: false,
  }
  store.insert('messages', message)

  const recipient = user.role === 'technician' ? customerId : tech.userId
  notify(recipient, 'message',
    user.role === 'technician' ? `${tech.shopName} replied` : `New message from ${user.name}`,
    text.slice(0, 90), '/messages')

  json(res, 201, { message })
})

/* ---- notifications and favourites ---------------------------------------- */

router.get('/api/notifications', (req, res) => {
  const user = requireUser(req)
  const items = store.where('notifications', (n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  json(res, 200, { items, unread: items.filter((n) => !n.read).length })
})

router.post('/api/notifications/read-all', (req, res) => {
  const user = requireUser(req)
  store.where('notifications', (n) => n.userId === user.id && !n.read)
    .forEach((n) => store.update('notifications', n.id, { read: true }))
  json(res, 200, { ok: true })
})

router.post('/api/notifications/:id/read', (req, res, params) => {
  const user = requireUser(req)
  const n = store.find('notifications', params.id)
  if (!n || n.userId !== user.id) throw notFound()
  json(res, 200, { notification: store.update('notifications', n.id, { read: true }) })
})

router.get('/api/favorites', (req, res) => {
  const user = requireUser(req)
  const rows = store.where('favorites', (f) => f.userId === user.id)
  json(res, 200, {
    items: rows.map((f) => ({
      ...f,
      target: f.kind === 'technician' ? store.find('technicians', f.targetId) : store.find('parts', f.targetId),
    })).filter((f) => f.target),
  })
})

router.post('/api/favorites', async (req, res) => {
  const user = requireUser(req)
  const body = await readBody(req)
  const kind = body.kind === 'part' ? 'part' : 'technician'
  const targetId = str(body.targetId, 40)
  if (!targetId) throw badRequest('Nothing to save')
  const existing = store.all('favorites')
    .find((f) => f.userId === user.id && f.kind === kind && f.targetId === targetId)
  if (existing) {
    store.remove('favorites', existing.id)
    return json(res, 200, { saved: false })
  }
  store.insert('favorites', { id: newId('f'), userId: user.id, kind, targetId, createdAt: nowIso() })
  json(res, 201, { saved: true })
})

/* ---- uploads ------------------------------------------------------------- */

router.post('/api/uploads', async (req, res) => {
  requireUser(req)
  const body = await readBody(req)
  const dataUrl = typeof body.data === 'string' ? body.data : ''
  const match = /^data:(image\/(png|jpeg|jpg|webp|gif)|video\/mp4);base64,(.+)$/.exec(dataUrl)
  if (!match) throw badRequest('Only PNG, JPEG, WebP, GIF or MP4 uploads are accepted')
  const ext = match[1] === 'video/mp4' ? 'mp4' : match[1].split('/')[1].replace('jpeg', 'jpg')
  const buffer = Buffer.from(match[3], 'base64')
  if (buffer.length > 8 * 1024 * 1024) throw badRequest('File is larger than 8 MB')
  const name = `${crypto.randomBytes(8).toString('hex')}.${ext}`
  fs.mkdirSync(store.UPLOAD_DIR, { recursive: true })
  fs.writeFileSync(path.join(store.UPLOAD_DIR, name), buffer)
  json(res, 201, { url: `/uploads/${name}` })
})

/* ---- admin --------------------------------------------------------------- */

router.get('/api/admin/overview', (req, res) => {
  requireRole(req, 'admin')
  const db = store.data()
  const byStatus = db.requests.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1
    return acc
  }, {})
  const byCategory = db.requests.reduce((acc, r) => {
    const c = findProblem(r.problemId)?.category || 'other'
    acc[c] = (acc[c] || 0) + 1
    return acc
  }, {})
  json(res, 200, {
    counts: {
      users: db.users.filter((u) => u.role === 'customer').length,
      technicians: db.technicians.length,
      verifiedTechnicians: db.technicians.filter((t) => t.verified).length,
      suppliers: db.suppliers.length,
      parts: db.parts.length,
      requests: db.requests.length,
      quotations: db.quotations.length,
      reviews: db.reviews.filter((r) => !r.hidden).length,
      openReports: db.reports.filter((r) => !r.resolved).length,
    },
    byStatus,
    byCategory,
    recentRequests: db.requests.map(decorateRequest)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8),
  })
})

router.get('/api/admin/users', (req, res) => {
  requireRole(req, 'admin')
  json(res, 200, { items: store.all('users').map(publicUser) })
})

router.patch('/api/admin/users/:id', async (req, res, params) => {
  requireRole(req, 'admin')
  const target = store.find('users', params.id)
  if (!target) throw notFound('User not found')
  const body = await readBody(req)
  const patch = {}
  if (body.blocked !== undefined) patch.blocked = !!body.blocked
  if (body.role !== undefined && ['customer', 'technician', 'supplier', 'admin'].includes(body.role)) {
    patch.role = body.role
  }
  json(res, 200, { user: publicUser(store.update('users', target.id, patch)) })
})

router.get('/api/admin/reviews', (req, res) => {
  requireRole(req, 'admin')
  const items = store.all('reviews').map((r) => ({
    ...r, technicianName: store.find('technicians', r.technicianId)?.shopName || '',
  })).sort((a, b) => b.date.localeCompare(a.date))
  json(res, 200, { items })
})

router.patch('/api/admin/reviews/:id', async (req, res, params) => {
  requireRole(req, 'admin')
  const review = store.find('reviews', params.id)
  if (!review) throw notFound('Review not found')
  const body = await readBody(req)
  const updated = store.update('reviews', review.id, { hidden: !!body.hidden })
  recomputeRating(review.technicianId)
  json(res, 200, { review: updated })
})

router.get('/api/admin/reports', (req, res) => {
  requireRole(req, 'admin')
  json(res, 200, {
    items: store.all('reports').sort((a, b) => b.date.localeCompare(a.date)),
  })
})

router.patch('/api/admin/reports/:id', async (req, res, params) => {
  requireRole(req, 'admin')
  const report = store.find('reports', params.id)
  if (!report) throw notFound('Report not found')
  const body = await readBody(req)
  json(res, 200, { report: store.update('reports', report.id, { resolved: !!body.resolved }) })
})

/* --------------------------------------------------------------- the server */

const server = http.createServer(async (req, res) => {
  applyCors(req, res, CORS_ORIGINS)
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const url = new URL(req.url, 'http://localhost')
  const pathname = url.pathname

  // Uploaded photos
  if (pathname.startsWith('/uploads/')) {
    const file = path.join(store.UPLOAD_DIR, path.basename(pathname))
    if (fs.existsSync(file)) {
      res.writeHead(200, { 'Cache-Control': 'public, max-age=604800' })
      fs.createReadStream(file).pipe(res)
      return
    }
    json(res, 404, { error: 'File not found' })
    return
  }

  if (pathname.startsWith('/api/')) {
    const match = router.match(req.method, pathname)
    if (!match) {
      json(res, 404, { error: `No route for ${req.method} ${pathname}` })
      return
    }
    try {
      await match.handler(req, res, match.params)
    } catch (err) {
      if (err instanceof HttpError) {
        json(res, err.status, { error: err.message, details: err.details || null })
      } else {
        console.error('[fixmate] unhandled error:', err)
        json(res, 500, { error: 'Something went wrong on the server' })
      }
    }
    return
  }

  if (SERVE_STATIC && fs.existsSync(DIST)) {
    if (serveStatic(DIST, req, res)) return
  }

  json(res, 404, {
    error: 'Not found',
    hint: SERVE_STATIC ? undefined : 'The web app runs separately on http://localhost:5173',
  })
})

server.listen(PORT, () => {
  console.log(`[fixmate] API listening on http://localhost:${PORT}`)
  if (SERVE_STATIC) console.log(`[fixmate] serving the built web app from ${DIST}`)
  else console.log('[fixmate] web app: http://localhost:5173 (npm run dev:web)')
})
