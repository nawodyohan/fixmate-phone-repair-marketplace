/**
 * FixMate data driver for Supabase.
 *
 * The web app and the Expo mobile app both talk to this one module, so they
 * share exactly the same rules and the same response shapes. It answers the
 * same "/api/..." paths the offline Node server does, which is why none of the
 * web pages had to change.
 *
 * Security lives in the database (supabase/schema.sql): row level security,
 * column guards and triggers. This file only shapes requests and responses.
 */
import {
  BRANDS, MODELS, PROBLEMS, AREAS, REPAIR_CATEGORIES, PART_CATEGORIES, DEFAULT_AREA,
  model as findModel, brand as findBrand, problem as findProblem, area as findArea,
} from './catalog'
import { estimate } from './estimate'
import { distanceKm, relevanceScore } from './geo'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>
export type SupabaseLike = any

export class DriverError extends Error {
  status: number
  details: Record<string, string> | null
  constructor(status: number, message: string, details: Record<string, string> | null = null) {
    super(message)
    this.status = status
    this.details = details
  }
}

export type CallOptions = {
  query?: Record<string, string | number | boolean | null | undefined>
  body?: any
}

export const LIVE_TABLES = [
  'requests', 'quotations', 'messages', 'notifications', 'technicians', 'reviews', 'parts', 'suppliers',
] as const

/* --------------------------------------------------------------- utilities */

const camelKey = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
const snakeKey = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)

/** Top-level snake_case -> camelCase. JSON columns (services) are left alone. */
function camel<T = Row>(row: Row | null | undefined): T {
  if (!row) return row as T
  const out: Row = {}
  for (const [k, v] of Object.entries(row)) out[camelKey(k)] = v
  return out as T
}
const camelAll = (rows: Row[] | null | undefined): Row[] => (rows || []).map((r) => camel(r))

function snake(obj: Row): Row {
  const out: Row = {}
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[snakeKey(k)] = v
  return out
}

const str = (v: unknown, max = 500): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const num = (v: unknown): number | null =>
  v === null || v === undefined || v === '' ? null : Number(v)
const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

function paginate<T>(list: T[], page: number | null, perPage: number | null) {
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

/** Turns a Postgres / PostgREST / Auth error into the status codes the UI expects. */
function toError(error: any): DriverError {
  const message: string = error?.message || 'Something went wrong'
  const code: string = String(error?.code || '')
  if (code === '42501' || /row-level security/i.test(message)) {
    return new DriverError(403, /row-level security/i.test(message) ? 'You are not allowed to do that' : message)
  }
  if (code === '28000' || code === 'PGRST301' || /JWT/i.test(message)) {
    return new DriverError(401, 'Please sign in again')
  }
  if (code === 'P0002' || code === 'PGRST116') return new DriverError(404, message)
  if (code === '23505') return new DriverError(400, 'That already exists')
  if (code === '23503') return new DriverError(400, 'That item no longer exists')
  if (/Failed to fetch|NetworkError|Network request failed/i.test(message)) {
    return new DriverError(0, 'Cannot reach Supabase. Check your internet connection.')
  }
  return new DriverError(400, message)
}

function must<T = any>(res: { data: any; error: any }): T {
  if (res.error) throw toError(res.error)
  return res.data as T
}

const rangeLabel = (n: number) => n.toLocaleString('en-US')

function decodeBase64(b64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '')
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4))
  let buffer = 0, bits = 0, index = 0
  for (const ch of clean) {
    buffer = (buffer << 6) | chars.indexOf(ch)
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out[index++] = (buffer >> bits) & 0xff
    }
  }
  return out.slice(0, index)
}

/* ------------------------------------------------------------------ driver */

export function createDriver(sb: SupabaseLike) {
  type Profile = {
    id: string; name: string; email: string; phone: string | null; role: string
    area: string | null; joined: string; blocked: boolean
    technicianId: string | null; supplierId: string | null
  }

  let profileCache: { id: string; at: number; value: Profile } | null = null
  const clearProfile = () => { profileCache = null }

  async function currentProfile(): Promise<Profile | null> {
    const { data } = await sb.auth.getSession()
    const session = data?.session
    if (!session) return null
    if (profileCache && profileCache.id === session.user.id && Date.now() - profileCache.at < 15000) {
      return profileCache.value
    }
    const res = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
    if (res.error) throw toError(res.error)
    if (!res.data) return null
    const value = camel<Profile>(res.data)
    profileCache = { id: session.user.id, at: Date.now(), value }
    return value
  }

  async function requireUser(): Promise<Profile> {
    const user = await currentProfile()
    if (!user) throw new DriverError(401, 'Please sign in')
    if (user.blocked) throw new DriverError(403, 'This account has been blocked. Contact FixMate support.')
    return user
  }

  async function requireRole(...roles: string[]): Promise<Profile> {
    const user = await requireUser()
    if (!roles.includes(user.role)) throw new DriverError(403, `This area is for ${roles.join(' or ')} accounts`)
    return user
  }

  const publicUser = (u: Profile) => ({
    id: u.id, name: u.name, email: u.email, phone: u.phone ?? '', role: u.role,
    area: u.area ?? '', joined: u.joined, blocked: !!u.blocked,
    technicianId: u.technicianId || null, supplierId: u.supplierId || null,
  })

  const withDistance = (row: Row, lat: number | null, lng: number | null): Row => ({
    ...row,
    distanceKm: lat != null && lng != null ? distanceKm(lat, lng, row.lat, row.lng) : null,
  })

  /* ----------------------------------------------------------- data access */

  const allTechnicians = async (): Promise<Row[]> =>
    camelAll(must(await sb.from('technicians').select('*')))

  const allSuppliers = async (): Promise<Row[]> =>
    camelAll(must(await sb.from('suppliers').select('*')))

  const allParts = async (): Promise<Row[]> =>
    camelAll(must(await sb.from('parts').select('*')))

  async function techNames(ids: string[]): Promise<Map<string, string>> {
    const map = new Map<string, string>()
    if (!ids.length) return map
    const rows = must(await sb.from('technicians').select('id, shop_name').in('id', ids)) as Row[]
    rows.forEach((r) => map.set(r.id, r.shop_name))
    return map
  }

  /** Adds the display names and counts the screens need to a list of requests. */
  async function decorateRequests(rows: Row[]): Promise<Row[]> {
    if (!rows.length) return []
    const ids = rows.map((r) => r.id)
    const counts = new Map<string, number>()
    const quoteRows = must(await sb.from('quotations').select('request_id').in('request_id', ids)) as Row[]
    quoteRows.forEach((q) => counts.set(q.request_id, (counts.get(q.request_id) || 0) + 1))
    const assigned = [...new Set(rows.map((r) => r.assignedTechnicianId).filter(Boolean))] as string[]
    const names = await techNames(assigned)
    return rows.map((r) => ({
      ...r,
      brandName: findBrand(r.brandId)?.name || r.brandId,
      modelName: findModel(r.modelId)?.name || r.modelId,
      problemName: findProblem(r.problemId)?.name || r.problemId,
      category: findProblem(r.problemId)?.category || 'other',
      quotationCount: counts.get(r.id) || 0,
      technicianName: r.assignedTechnicianId ? names.get(r.assignedTechnicianId) || null : null,
    }))
  }

  const decorateOne = async (row: Row) => (await decorateRequests([row]))[0]

  /* ------------------------------------------------------------------ auth */

  async function sessionResult(user: Profile) {
    const { data } = await sb.auth.getSession()
    return { token: data?.session?.access_token || '', user: publicUser(user) }
  }

  async function register(body: Row) {
    const name = str(body.name, 80)
    const email = str(body.email, 120).toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''
    const role = ['customer', 'technician', 'supplier'].includes(body.role) ? body.role : 'customer'

    const errors: Record<string, string> = {}
    if (name.length < 2) errors.name = 'Enter your full name'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = 'Enter a valid email address'
    if (password.length < 6) errors.password = 'Password must be at least 6 characters'
    if (Object.keys(errors).length) throw new DriverError(400, 'Please check the form', errors)

    const place = findArea(str(body.area, 80) || DEFAULT_AREA.name)
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: {
        data: {
          name, role, phone: str(body.phone, 30), area: place.name, lat: place.lat, lng: place.lng,
          shop_name: str(body.shopName, 80), working_hours: str(body.workingHours, 80),
          about: str(body.about, 600), years_experience: num(body.yearsExperience) || 1,
          categories: Array.isArray(body.categories) ? body.categories.slice(0, 10) : [],
        },
      },
    })
    if (error) {
      if (/already|registered|exists/i.test(error.message)) {
        throw new DriverError(400, 'Please check the form', { email: 'An account already uses this email' })
      }
      throw new DriverError(400, error.message)
    }
    if (!data?.session) {
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new DriverError(400, 'Please check the form', { email: 'An account already uses this email' })
      }
      throw new DriverError(400,
        'Account created, but Supabase wants the email confirmed first. Turn off "Confirm email" in Authentication > Providers > Email, then sign in.')
    }
    clearProfile()
    const user = await currentProfile()
    if (!user) throw new DriverError(500, 'Your account was created but the profile is missing. Run supabase/schema.sql again.')
    return sessionResult(user)
  }

  async function login(body: Row) {
    const email = str(body.email, 120).toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''
    const { error } = await sb.auth.signInWithPassword({ email, password })
    if (error) {
      if (/confirm/i.test(error.message)) throw new DriverError(401, 'Confirm your email first, or turn off "Confirm email" in Supabase.')
      throw new DriverError(401, 'Email or password is incorrect')
    }
    clearProfile()
    const user = await currentProfile()
    if (!user) throw new DriverError(401, 'No FixMate profile for this account. Run supabase/schema.sql, then npm run demo:users.')
    if (user.blocked) {
      await sb.auth.signOut()
      clearProfile()
      throw new DriverError(403, 'This account has been blocked. Contact FixMate support.')
    }
    return sessionResult(user)
  }

  async function updateMe(body: Row) {
    const user = await requireUser()
    const changes: Row = {}
    if (body.name !== undefined) changes.name = str(body.name, 80)
    if (body.phone !== undefined) changes.phone = str(body.phone, 30)
    if (body.area !== undefined) changes.area = str(body.area, 80)
    if (body.password) {
      if (String(body.password).length < 6) throw new DriverError(400, 'Password must be at least 6 characters')
      const { error } = await sb.auth.updateUser({ password: String(body.password) })
      if (error) throw new DriverError(400, error.message)
    }
    if (Object.keys(changes).length) {
      must(await sb.from('profiles').update(changes).eq('id', user.id))
    }
    clearProfile()
    const fresh = await currentProfile()
    return { user: publicUser(fresh as Profile) }
  }

  /* ----------------------------------------------------------- catalogue */

  const catalog = () => ({
    brands: BRANDS, models: MODELS, problems: PROBLEMS, areas: AREAS,
    repairCategories: REPAIR_CATEGORIES, partCategories: PART_CATEGORIES, defaultArea: DEFAULT_AREA,
  })

  async function estimateRoute(body: Row) {
    const result = estimate(str(body.problemId, 40), str(body.modelId, 40) || null)
    if (!result) throw new DriverError(400, 'Choose a problem to estimate')
    const place = body.area ? findArea(str(body.area, 80)) : DEFAULT_AREA
    const lat = num(body.lat) ?? place.lat
    const lng = num(body.lng) ?? place.lng

    const technicians = (await allTechnicians())
      .filter((t) => t.categories.includes(result.category) && t.available)
      .map((t) => withDistance(t, lat, lng))
      .sort((a: Row, b: Row) => relevanceScore(a as any, a.distanceKm) - relevanceScore(b as any, b.distanceKm))
      .slice(0, 4)

    const parts = result.modelId
      ? (await allParts()).filter((p) => p.models.includes(result.modelId)).slice(0, 4)
      : []
    return { estimate: result, technicians, parts }
  }

  /* --------------------------------------------------------- technicians */

  async function listTechnicians(q: Row) {
    const place = q.area ? findArea(String(q.area)) : DEFAULT_AREA
    const lat = num(q.lat) ?? place.lat
    const lng = num(q.lng) ?? place.lng
    const search = String(q.q || '').toLowerCase().trim()
    const minRating = num(q.minRating)
    const maxPrice = num(q.maxPrice)
    const maxDistance = num(q.maxDistance)
    const sort = String(q.sort || 'relevance')

    let list = (await allTechnicians()).map((t) => withDistance(t, lat, lng))
    if (q.category) list = list.filter((t) => t.categories.includes(q.category))
    if (String(q.available) === 'true') list = list.filter((t) => t.available)
    if (String(q.verified) === 'true') list = list.filter((t) => t.verified)
    if (minRating) list = list.filter((t) => Number(t.rating) >= minRating)
    if (maxPrice) list = list.filter((t) => t.serviceChargeLow <= maxPrice)
    if (maxDistance) list = list.filter((t) => t.distanceKm != null && t.distanceKm <= maxDistance)
    if (search) {
      list = list.filter((t) =>
        `${t.shopName} ${t.name} ${t.area} ${t.about}`.toLowerCase().includes(search))
    }
    const sorters: Record<string, (a: Row, b: Row) => number> = {
      distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
      rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      price: (a, b) => a.serviceChargeLow - b.serviceChargeLow,
      experience: (a, b) => b.completedRepairs - a.completedRepairs,
      relevance: (a, b) => relevanceScore(a as any, a.distanceKm) - relevanceScore(b as any, b.distanceKm),
    }
    list.sort(sorters[sort] || sorters.relevance)
    return paginate(list, num(q.page), num(q.perPage))
  }

  async function technicianDetail(id: string, q: Row) {
    const row = must(await sb.from('technicians').select('*').eq('id', id).maybeSingle())
    if (!row) throw new DriverError(404, 'Technician not found')
    const tech = camel(row)
    const place = q.area ? findArea(String(q.area)) : DEFAULT_AREA
    const reviews = camelAll(must(
      await sb.from('reviews').select('*').eq('technician_id', id).eq('hidden', false)
        .order('date', { ascending: false })))
    const completedHere = must(await sb.rpc('fm_tech_completed_count', { p_tech: id })) as number
    const breakdown: Row = {}
    for (const key of ['repairQuality', 'serviceQuality', 'priceSatisfaction', 'timeTaken']) {
      const vals = reviews.map((r) => r[key]).filter((v) => typeof v === 'number')
      breakdown[key] = vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : 0
    }
    return {
      technician: withDistance(tech, num(q.lat) ?? place.lat, num(q.lng) ?? place.lng),
      reviews,
      stats: { completedHere: completedHere || 0, breakdown },
    }
  }

  async function updateTechnician(id: string, body: Row) {
    const user = await requireRole('technician', 'admin')
    const patch: Row = {}
    for (const key of ['shopName', 'about', 'workingHours']) {
      if (body[key] !== undefined) patch[key] = str(body[key], 600)
    }
    for (const key of ['serviceChargeLow', 'serviceChargeHigh', 'yearsExperience']) {
      if (body[key] !== undefined) patch[key] = num(body[key])
    }
    if (body.available !== undefined) patch.available = !!body.available
    if (Array.isArray(body.categories)) patch.categories = body.categories.slice(0, 10)
    if (Array.isArray(body.services)) {
      patch.services = body.services.slice(0, 20).map((s: Row) => ({
        id: s.id || `s-${Math.random().toString(36).slice(2, 8)}`,
        category: str(s.category, 30), name: str(s.name, 80),
        low: num(s.low) || 0, high: num(s.high) || 0, time: str(s.time, 40),
      }))
    }
    if (body.area !== undefined) {
      const place = findArea(str(body.area, 80))
      patch.area = place.name
      patch.lat = place.lat
      patch.lng = place.lng
      patch.city = place.name.split(' - ')[0]
    }
    if (user.role === 'admin' && body.verified !== undefined) patch.verified = !!body.verified
    const res = await sb.from('technicians').update(snake(patch)).eq('id', id).select().maybeSingle()
    const row = must(res)
    if (!row) throw new DriverError(403, 'You are not allowed to change this technician')
    return { technician: camel(row) }
  }

  async function addReview(techId: string, body: Row) {
    await requireRole('customer')
    const clamp = (v: unknown, fallback: number) =>
      Math.min(5, Math.max(1, Math.round(num(v) || fallback)))
    const rating = Math.min(5, Math.max(0, Math.round(num(body.rating) || 0)))
    if (!rating) throw new DriverError(400, 'Give a star rating from 1 to 5')
    const text = str(body.text, 1000)
    if (text.length < 5) throw new DriverError(400, 'Write a short review so other customers know what to expect')
    const row = must(await sb.from('reviews').insert({
      technician_id: techId,
      request_id: str(body.requestId, 40) || null,
      rating,
      repair_quality: clamp(body.repairQuality, rating),
      service_quality: clamp(body.serviceQuality, rating),
      price_satisfaction: clamp(body.priceSatisfaction, rating),
      time_taken: clamp(body.timeTaken, rating),
      text,
    }).select().single())
    return { review: camel(row) }
  }

  /* ----------------------------------------------------------- parts */

  async function listParts(q: Row) {
    const place = q.area ? findArea(String(q.area)) : DEFAULT_AREA
    const lat = num(q.lat) ?? place.lat
    const lng = num(q.lng) ?? place.lng
    const search = String(q.q || '').toLowerCase().trim()
    const suppliers = await allSuppliers()

    let list = (await allParts()).map((p): Row => {
      const supplier = suppliers.find((s) => s.id === p.supplierId) || null
      return {
        ...p,
        supplierName: supplier ? supplier.name : 'Unknown supplier',
        supplierArea: supplier ? supplier.area : '',
        supplierRating: supplier ? Number(supplier.rating) : 0,
        distanceKm: supplier ? distanceKm(lat, lng, supplier.lat, supplier.lng) : null,
        compatibleModels: (p.models as string[]).map((id) => findModel(id)?.name).filter(Boolean) as string[],
      }
    })
    if (q.category) list = list.filter((p) => p.category === q.category)
    if (q.quality) list = list.filter((p) => p.quality === q.quality)
    if (q.modelId) list = list.filter((p) => p.models.includes(q.modelId))
    if (q.supplierId) list = list.filter((p) => p.supplierId === q.supplierId)
    if (String(q.inStock) === 'true') list = list.filter((p) => p.inStock)
    if (num(q.maxPrice)) list = list.filter((p) => p.price <= (num(q.maxPrice) as number))
    if (search) {
      list = list.filter((p) =>
        `${p.name} ${p.note} ${p.supplierName} ${p.compatibleModels.join(' ')}`.toLowerCase().includes(search))
    }
    const sorters: Record<string, (a: Row, b: Row) => number> = {
      price_low: (a, b) => a.price - b.price,
      price_high: (a, b) => b.price - a.price,
      distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
      rating: (a, b) => b.supplierRating - a.supplierRating,
      relevance: (a, b) => Number(b.inStock) - Number(a.inStock) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
    }
    list.sort(sorters[String(q.sort || 'relevance')] || sorters.relevance)
    return paginate(list, num(q.page), num(q.perPage))
  }

  async function partDetail(id: string) {
    const row = must(await sb.from('parts').select('*').eq('id', id).maybeSingle())
    if (!row) throw new DriverError(404, 'Spare part not found')
    const part = camel(row)
    const suppliers = await allSuppliers()
    const supplier = suppliers.find((s) => s.id === part.supplierId) || null
    const alternatives = (await allParts())
      .filter((p) => p.id !== part.id && p.category === part.category &&
        p.models.some((m: string) => part.models.includes(m)))
      .map((p) => ({ ...p, supplierName: suppliers.find((s) => s.id === p.supplierId)?.name || '' }))
    return {
      part: { ...part, compatibleModels: (part.models as string[]).map((m) => findModel(m)?.name).filter(Boolean) },
      supplier,
      alternatives,
    }
  }

  async function listSuppliers() {
    const [suppliers, parts] = await Promise.all([allSuppliers(), allParts()])
    return { items: suppliers.map((s) => ({ ...s, partCount: parts.filter((p) => p.supplierId === s.id).length })) }
  }

  async function supplierParts() {
    const user = await requireRole('supplier')
    const rows = must(await sb.from('parts').select('*').eq('supplier_id', user.supplierId))
    return { items: camelAll(rows) }
  }

  async function createPart(body: Row) {
    const user = await requireRole('supplier')
    const name = str(body.name, 120)
    if (name.length < 3) throw new DriverError(400, 'Enter the part name')
    const stock = num(body.stock) || 0
    const row = must(await sb.from('parts').insert({
      name,
      category: str(body.category, 40) || 'display',
      quality: ['original', 'oem_plus', 'copy', 'refurbished'].includes(body.quality) ? body.quality : 'copy',
      models: Array.isArray(body.models) ? body.models.slice(0, 20) : [],
      note: str(body.note, 300),
      price: num(body.price) || 0,
      stock, in_stock: stock > 0,
      supplier_id: user.supplierId,
      warranty_months: num(body.warrantyMonths) || 0,
    }).select().single())
    return { part: camel(row) }
  }

  async function updatePart(id: string, body: Row) {
    await requireRole('supplier', 'admin')
    const patch: Row = {}
    if (body.name !== undefined) patch.name = str(body.name, 120)
    if (body.note !== undefined) patch.note = str(body.note, 300)
    if (body.category !== undefined) patch.category = str(body.category, 40)
    if (body.quality !== undefined) patch.quality = str(body.quality, 20)
    if (Array.isArray(body.models)) patch.models = body.models.slice(0, 20)
    if (body.price !== undefined) patch.price = num(body.price)
    if (body.warrantyMonths !== undefined) patch.warrantyMonths = num(body.warrantyMonths)
    if (body.stock !== undefined) {
      patch.stock = num(body.stock)
      patch.inStock = (patch.stock as number) > 0
    }
    const row = must(await sb.from('parts').update(snake(patch)).eq('id', id).select().maybeSingle())
    if (!row) throw new DriverError(403, 'You are not allowed to change this part')
    return { part: camel(row) }
  }

  async function deletePart(id: string) {
    await requireRole('supplier', 'admin')
    const rows = must(await sb.from('parts').delete().eq('id', id).select('id')) as Row[]
    if (!rows.length) throw new DriverError(403, 'You are not allowed to delete this part')
    return { ok: true }
  }

  /* -------------------------------------------------------- repair requests */

  async function listRequests(q: Row) {
    const user = await requireUser()
    let rows: Row[] = []
    if (user.role === 'customer') {
      rows = camelAll(must(await sb.from('requests').select('*').eq('customer_id', user.id)))
    } else if (user.role === 'technician' && user.technicianId) {
      const quoted = must(await sb.from('quotations').select('request_id').eq('technician_id', user.technicianId)) as Row[]
      const mine = camelAll(must(await sb.from('requests').select('*').eq('assigned_technician_id', user.technicianId)))
      const ids = quoted.map((x) => x.request_id)
      const viaQuote = ids.length ? camelAll(must(await sb.from('requests').select('*').in('id', ids))) : []
      const seen = new Set<string>()
      rows = [...mine, ...viaQuote].filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    } else if (user.role === 'admin') {
      rows = camelAll(must(await sb.from('requests').select('*')))
    }
    if (q.status) rows = rows.filter((r) => r.status === q.status)
    const items = (await decorateRequests(rows)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    return { items }
  }

  async function createRequest(body: Row) {
    const user = await requireRole('customer')
    const problemId = str(body.problemId, 40)
    const problem = findProblem(problemId)
    if (!problem) throw new DriverError(400, 'Choose what is wrong with the phone', { problemId: 'Required' })
    const modelId = str(body.modelId, 40)
    const mdl = findModel(modelId)
    if (!mdl) throw new DriverError(400, 'Choose your phone model', { modelId: 'Required' })

    const est = estimate(problemId, modelId)
    const place = findArea(str(body.area, 80) || user.area || DEFAULT_AREA.name)
    const brandId = str(body.brandId, 40) || mdl.brandId

    const row = must(await sb.from('requests').insert({
      customer_id: user.id, customer_name: user.name,
      brand_id: brandId, model_id: modelId, problem_id: problemId,
      brand_name: findBrand(brandId)?.name, model_name: mdl.name, problem_name: problem.name,
      category: problem.category,
      notes: str(body.notes, 1000),
      photos: Array.isArray(body.photos) ? body.photos.slice(0, 6).map((p: unknown) => str(p, 500)) : [],
      area: place.name, lat: place.lat, lng: place.lng,
      preferred_time: str(body.preferredTime, 80),
      budget_low: num(body.budgetLow), budget_high: num(body.budgetHigh),
      estimate_low: est?.totalLow ?? null, estimate_high: est?.totalHigh ?? null,
    }).select().single())
    return { request: await decorateOne(camel(row)) }
  }

  async function requestDetail(id: string) {
    await requireUser()
    const row = must(await sb.from('requests').select('*').eq('id', id).maybeSingle())
    if (!row) throw new DriverError(404, 'Repair request not found')
    const request = camel(row)
    const quoteRows = camelAll(must(await sb.from('quotations').select('*').eq('request_id', id)))
    const techs = await allTechnicians()
    const quotations = quoteRows.map((qt): Row => {
      const tech = techs.find((t) => t.id === qt.technicianId)
      return {
        ...qt,
        technicianRating: tech ? Number(tech.rating) : 0,
        technicianVerified: tech?.verified ?? false,
        technicianArea: tech?.area ?? '',
        distanceKm: tech ? distanceKm(request.lat, request.lng, tech.lat, tech.lng) : null,
      }
    }).sort((a, b) => a.priceLow - b.priceLow)
    return {
      request: await decorateOne(request),
      quotations,
      estimate: estimate(request.problemId, request.modelId),
    }
  }

  async function updateRequest(id: string, body: Row) {
    const user = await requireUser()
    const patch: Row = {}
    if (body.status !== undefined) patch.status = str(body.status, 20)
    if (body.notes !== undefined) patch.notes = str(body.notes, 1000)
    if (body.preferredTime !== undefined) patch.preferredTime = str(body.preferredTime, 80)
    if (body.budgetLow !== undefined) patch.budgetLow = num(body.budgetLow)
    if (body.budgetHigh !== undefined) patch.budgetHigh = num(body.budgetHigh)
    if (!Object.keys(patch).length) throw new DriverError(400, 'Nothing to change')
    void user
    const row = must(await sb.from('requests').update(snake(patch)).eq('id', id).select().maybeSingle())
    if (!row) throw new DriverError(403, 'You are not allowed to change this request')
    return { request: await decorateOne(camel(row)) }
  }

  /* ------------------------------------------------------------ quotations */

  async function createQuotation(requestId: string, body: Row) {
    const user = await requireRole('technician')
    const priceLow = num(body.priceLow)
    const priceHigh = num(body.priceHigh)
    if (!priceLow || !priceHigh) throw new DriverError(400, 'Enter your price range', { priceLow: 'Required' })
    if (priceHigh < priceLow) throw new DriverError(400, 'The higher price must be above the lower price')

    const existing = must(await sb.from('quotations').select('id')
      .eq('request_id', requestId).eq('technician_id', user.technicianId)) as Row[]
    if (existing.length) throw new DriverError(400, 'You have already quoted for this request')

    const row = must(await sb.from('quotations').insert({
      request_id: requestId, technician_id: user.technicianId,
      price_low: priceLow, price_high: priceHigh,
      time_estimate: str(body.timeEstimate, 60), parts_needed: str(body.partsNeeded, 200),
      available: str(body.available, 80), note: str(body.note, 600),
    }).select().single())
    return { quotation: camel(row) }
  }

  async function respondQuotation(id: string, body: Row) {
    await requireUser()
    const action = str(body.action, 20)
    if (!['accept', 'decline', 'withdraw'].includes(action)) throw new DriverError(400, 'Unknown action')
    must(await sb.rpc('fm_respond_quotation', { p_id: id, p_action: action }))
    const row = must(await sb.from('quotations').select('*').eq('id', id).maybeSingle())
    return { quotation: camel(row) }
  }

  /* ------------------------------------------------- technician workspace */

  async function technicianLeads() {
    const user = await requireRole('technician')
    const techRow = must(await sb.from('technicians').select('*').eq('id', user.technicianId).maybeSingle())
    if (!techRow) throw new DriverError(404, 'Technician profile not found')
    const tech = camel(techRow)
    const mine = must(await sb.from('quotations').select('request_id').eq('technician_id', tech.id)) as Row[]
    const quoted = new Set(mine.map((x) => x.request_id))
    const open = camelAll(must(await sb.from('requests').select('*').in('status', ['open', 'quoted'])))
    const decorated = await decorateRequests(open)
    const items = decorated.map((r) => ({
      ...r,
      distanceKm: distanceKm(tech.lat, tech.lng, r.lat, r.lng),
      alreadyQuoted: quoted.has(r.id),
      matchesCategory: tech.categories.includes(findProblem(r.problemId)?.category),
    })).sort((a, b) =>
      Number(b.matchesCategory) - Number(a.matchesCategory) ||
      (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    return { items }
  }

  async function technicianSummary() {
    const user = await requireRole('technician')
    const techRow = must(await sb.from('technicians').select('*').eq('id', user.technicianId).maybeSingle())
    if (!techRow) throw new DriverError(404, 'Technician profile not found')
    const tech = camel(techRow)

    const myQuotes = camelAll(must(await sb.from('quotations').select('*').eq('technician_id', tech.id)))
    const accepted = myQuotes.filter((q) => q.status === 'accepted')
    const jobs = camelAll(must(await sb.from('requests').select('*').eq('assigned_technician_id', tech.id)))
    const completed = jobs.filter((r) => r.status === 'completed')
    const reviews = camelAll(must(
      await sb.from('reviews').select('*').eq('technician_id', tech.id).eq('hidden', false)))
    const openLeads = (must(await sb.from('requests').select('id').in('status', ['open', 'quoted'])) as Row[]).length
    const earnings = accepted.reduce((sum, q) => sum + (q.priceLow + q.priceHigh) / 2, 0)

    const quoteRequestIds = [...new Set(myQuotes.map((q) => q.requestId))]
    const quoteRequests = quoteRequestIds.length
      ? camelAll(must(await sb.from('requests').select('*').in('id', quoteRequestIds))) : []
    const decoratedQuoteRequests = await decorateRequests(quoteRequests)

    return {
      technician: tech,
      stats: {
        openLeads,
        quotesSent: myQuotes.length,
        quotesAccepted: accepted.length,
        winRate: myQuotes.length ? Math.round((accepted.length / myQuotes.length) * 100) : 0,
        activeJobs: jobs.filter((r) => r.status === 'in_progress').length,
        completedJobs: completed.length,
        lifetimeRepairs: tech.completedRepairs,
        estimatedEarnings: Math.round(earnings),
        rating: Number(tech.rating),
        reviewCount: reviews.length,
      },
      recentReviews: [...reviews].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5),
      jobs: (await decorateRequests(jobs)).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))),
      quotations: myQuotes.map((q): Row => ({
        ...q,
        request: decoratedQuoteRequests.find((r) => r.id === q.requestId) || {},
      })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    }
  }

  /* -------------------------------------------------------------- messages */

  async function messageThreads() {
    const user = await requireUser()
    let mine = camelAll(must(await sb.from('messages').select('*').order('created_at', { ascending: true })))
    // The database already limits this to your own conversations; filter again so
    // an admin's list matches everyone else's shape.
    if (user.role === 'technician') mine = mine.filter((m) => m.technicianId === user.technicianId)
    else if (user.role !== 'admin') mine = mine.filter((m) => m.customerId === user.id)
    const myRole = user.role === 'technician' ? 'technician' : 'customer'

    const last = new Map<string, Row>()
    for (const m of mine) {
      const current = last.get(m.threadId)
      if (!current || String(m.createdAt) > String(current.createdAt)) last.set(m.threadId, m)
    }
    const techs = await allTechnicians()
    const requestIds = [...new Set([...last.values()].map((m) => m.requestId).filter(Boolean))] as string[]
    const reqs = requestIds.length
      ? camelAll(must(await sb.from('requests').select('id, model_id, problem_id').in('id', requestIds))) : []

    const items = [...last.values()].map((m) => {
      const tech = techs.find((t) => t.id === m.technicianId)
      const request = reqs.find((r) => r.id === m.requestId)
      const customerName = m.customerName || 'Customer'
      return {
        threadId: m.threadId,
        requestId: m.requestId,
        title: user.role === 'technician' ? customerName : (tech?.shopName || 'Technician'),
        subtitle: request ? `${findModel(request.modelId)?.name || ''} - ${findProblem(request.problemId)?.name || ''}` : '',
        initials: user.role === 'technician' ? initialsOf(customerName) || 'C' : (tech?.initials || 'FM'),
        lastMessage: m.text,
        lastAt: m.createdAt,
        unread: mine.filter((x) => x.threadId === m.threadId && !x.read && x.senderRole !== myRole).length,
      }
    }).sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)))
    return { items }
  }

  async function threadMessages(threadId: string) {
    await requireUser()
    const rows = camelAll(must(await sb.from('messages').select('*')
      .eq('thread_id', threadId).order('created_at', { ascending: true })))
    if (rows.some((m) => !m.read)) {
      // Best effort - the thread still opens if this fails.
      await sb.rpc('fm_mark_thread_read', { p_thread: threadId })
    }
    return { items: rows }
  }

  async function sendMessage(body: Row) {
    const user = await requireUser()
    const text = str(body.text, 1500)
    if (!text) throw new DriverError(400, 'Type a message first')
    const requestId = str(body.requestId, 40)
    const technicianId = str(body.technicianId, 40) || user.technicianId || ''
    if (!technicianId) throw new DriverError(400, 'Choose a technician to message')

    let customerId = user.id
    if (user.role === 'technician') {
      let cid = str(body.customerId, 60)
      if (requestId) {
        const r = must(await sb.from('requests').select('customer_id').eq('id', requestId).maybeSingle())
        if (r) cid = r.customer_id
      }
      if (!cid) throw new DriverError(400, 'Cannot work out who this conversation is with')
      customerId = cid
    }
    const row = must(await sb.from('messages').insert({
      request_id: requestId || null,
      customer_id: customerId,
      technician_id: technicianId,
      sender_id: user.id,
      sender_role: user.role === 'technician' ? 'technician' : 'customer',
      text,
    }).select().single())
    return { message: camel(row) }
  }

  /* ------------------------------------------- notifications, favourites */

  async function listNotifications() {
    const user = await requireUser()
    const items = camelAll(must(await sb.from('notifications').select('*')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(100)))
    return { items, unread: items.filter((n) => !n.read).length }
  }

  async function readAllNotifications() {
    const user = await requireUser()
    must(await sb.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false))
    return { ok: true }
  }

  async function readNotification(id: string) {
    const user = await requireUser()
    const row = must(await sb.from('notifications').update({ read: true })
      .eq('id', id).eq('user_id', user.id).select().maybeSingle())
    if (!row) throw new DriverError(404, 'Not found')
    return { notification: camel(row) }
  }

  async function listFavorites() {
    const user = await requireUser()
    const favs = camelAll(must(await sb.from('favorites').select('*').eq('user_id', user.id)))
    const [techs, parts] = await Promise.all([allTechnicians(), allParts()])
    const items = favs.map((f) => ({
      ...f,
      target: f.kind === 'technician'
        ? techs.find((t) => t.id === f.targetId)
        : parts.find((p) => p.id === f.targetId),
    })).filter((f) => f.target)
    return { items }
  }

  async function toggleFavorite(body: Row) {
    const user = await requireUser()
    const kind = body.kind === 'part' ? 'part' : 'technician'
    const targetId = str(body.targetId, 40)
    if (!targetId) throw new DriverError(400, 'Nothing to save')
    const existing = must(await sb.from('favorites').select('id')
      .eq('user_id', user.id).eq('kind', kind).eq('target_id', targetId)) as Row[]
    if (existing.length) {
      must(await sb.from('favorites').delete().eq('id', existing[0].id))
      return { saved: false }
    }
    must(await sb.from('favorites').insert({ user_id: user.id, kind, target_id: targetId }))
    return { saved: true }
  }

  async function upload(body: Row) {
    await requireUser()
    const match = /^data:(image\/(png|jpeg|jpg|webp|gif));base64,(.+)$/.exec(typeof body.data === 'string' ? body.data : '')
    if (!match) throw new DriverError(400, 'Only PNG, JPEG, WebP or GIF uploads are accepted')
    const bytes = decodeBase64(match[3])
    if (bytes.length > 8 * 1024 * 1024) throw new DriverError(400, 'File is larger than 8 MB')
    const ext = match[2].replace('jpeg', 'jpg')
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`
    const { error } = await sb.storage.from('request-photos').upload(name, bytes, { contentType: match[1] })
    if (error) throw new DriverError(400, error.message)
    const { data } = sb.storage.from('request-photos').getPublicUrl(name)
    return { url: data.publicUrl }
  }

  /* ----------------------------------------------------------------- admin */

  async function adminOverview() {
    await requireRole('admin')
    const [profiles, techs, suppliers, parts, reqs, quotes, reviews, reports] = await Promise.all([
      sb.from('profiles').select('role'), sb.from('technicians').select('verified'),
      sb.from('suppliers').select('id'), sb.from('parts').select('id'),
      sb.from('requests').select('*'), sb.from('quotations').select('id'),
      sb.from('reviews').select('hidden'), sb.from('reports').select('resolved'),
    ])
    const requests = camelAll(must(reqs))
    const byStatus: Record<string, number> = {}
    const byCategory: Record<string, number> = {}
    for (const r of requests) {
      byStatus[r.status] = (byStatus[r.status] || 0) + 1
      const c = findProblem(r.problemId)?.category || 'other'
      byCategory[c] = (byCategory[c] || 0) + 1
    }
    const techRows = must(techs) as Row[]
    return {
      counts: {
        users: (must(profiles) as Row[]).filter((u) => u.role === 'customer').length,
        technicians: techRows.length,
        verifiedTechnicians: techRows.filter((t) => t.verified).length,
        suppliers: (must(suppliers) as Row[]).length,
        parts: (must(parts) as Row[]).length,
        requests: requests.length,
        quotations: (must(quotes) as Row[]).length,
        reviews: (must(reviews) as Row[]).filter((r) => !r.hidden).length,
        openReports: (must(reports) as Row[]).filter((r) => !r.resolved).length,
      },
      byStatus,
      byCategory,
      recentRequests: await decorateRequests(
        [...requests].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8)),
    }
  }

  async function adminUsers() {
    await requireRole('admin')
    const rows = camelAll(must(await sb.from('profiles').select('*'))) as Profile[]
    return { items: rows.map(publicUser) }
  }

  async function adminUpdateUser(id: string, body: Row) {
    await requireRole('admin')
    const patch: Row = {}
    if (body.blocked !== undefined) patch.blocked = !!body.blocked
    if (['customer', 'technician', 'supplier', 'admin'].includes(body.role)) patch.role = body.role
    const row = must(await sb.from('profiles').update(patch).eq('id', id).select().maybeSingle())
    if (!row) throw new DriverError(404, 'User not found')
    return { user: publicUser(camel<Profile>(row)) }
  }

  async function adminReviews() {
    await requireRole('admin')
    const [reviews, techs] = await Promise.all([
      sb.from('reviews').select('*').order('date', { ascending: false }), allTechnicians()])
    const items = camelAll(must(reviews)).map((r) => ({
      ...r, technicianName: techs.find((t) => t.id === r.technicianId)?.shopName || '',
    }))
    return { items }
  }

  async function adminHideReview(id: string, body: Row) {
    await requireRole('admin')
    const row = must(await sb.from('reviews').update({ hidden: !!body.hidden }).eq('id', id).select().maybeSingle())
    if (!row) throw new DriverError(404, 'Review not found')
    return { review: camel(row) }
  }

  async function adminReports() {
    await requireRole('admin')
    const rows = must(await sb.from('reports').select('*').order('date', { ascending: false }))
    return { items: camelAll(rows) }
  }

  async function adminResolveReport(id: string, body: Row) {
    await requireRole('admin')
    const row = must(await sb.from('reports').update({ resolved: !!body.resolved }).eq('id', id).select().maybeSingle())
    if (!row) throw new DriverError(404, 'Report not found')
    return { report: camel(row) }
  }

  /* ---------------------------------------------------------------- router */

  type Handler = (p: Record<string, string>, o: CallOptions) => Promise<any> | any
  const routes: { method: string; re: RegExp; keys: string[]; handler: Handler }[] = []
  const add = (method: string, pattern: string, handler: Handler) => {
    const keys: string[] = []
    const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k: string) => { keys.push(k); return '([^/]+)' }) + '/?$')
    routes.push({ method, re, keys, handler })
  }
  const q = (o: CallOptions): Row => o.query || {}
  const b = (o: CallOptions): Row => o.body || {}

  add('GET', '/api/health', async () => {
    const res = await sb.from('technicians').select('id', { count: 'exact', head: true })
    if (res.error) throw toError(res.error)
    return { ok: true, app: 'FixMate (Supabase)', counts: { technicians: res.count ?? 0 } }
  })
  add('POST', '/api/auth/register', (_p, o) => register(b(o)))
  add('POST', '/api/auth/login', (_p, o) => login(b(o)))
  add('POST', '/api/auth/logout', async () => { await sb.auth.signOut(); clearProfile(); return { ok: true } })
  add('GET', '/api/auth/me', async () => ({ user: publicUser(await requireUser()) }))
  add('PATCH', '/api/auth/me', (_p, o) => updateMe(b(o)))
  add('GET', '/api/catalog', () => catalog())
  add('POST', '/api/estimate', (_p, o) => estimateRoute(b(o)))
  add('GET', '/api/technicians', (_p, o) => listTechnicians(q(o)))
  add('GET', '/api/technicians/:id', (p, o) => technicianDetail(p.id, q(o)))
  add('PATCH', '/api/technicians/:id', (p, o) => updateTechnician(p.id, b(o)))
  add('POST', '/api/technicians/:id/reviews', (p, o) => addReview(p.id, b(o)))
  add('GET', '/api/parts', (_p, o) => listParts(q(o)))
  add('GET', '/api/parts/:id', (p) => partDetail(p.id))
  add('GET', '/api/suppliers', () => listSuppliers())
  add('GET', '/api/supplier/parts', () => supplierParts())
  add('POST', '/api/supplier/parts', (_p, o) => createPart(b(o)))
  add('PATCH', '/api/supplier/parts/:id', (p, o) => updatePart(p.id, b(o)))
  add('DELETE', '/api/supplier/parts/:id', (p) => deletePart(p.id))
  add('GET', '/api/requests', (_p, o) => listRequests(q(o)))
  add('POST', '/api/requests', (_p, o) => createRequest(b(o)))
  add('GET', '/api/requests/:id', (p) => requestDetail(p.id))
  add('PATCH', '/api/requests/:id', (p, o) => updateRequest(p.id, b(o)))
  add('POST', '/api/requests/:id/quotations', (p, o) => createQuotation(p.id, b(o)))
  add('PATCH', '/api/quotations/:id', (p, o) => respondQuotation(p.id, b(o)))
  add('GET', '/api/technician/leads', () => technicianLeads())
  add('GET', '/api/technician/summary', () => technicianSummary())
  add('GET', '/api/messages/threads', () => messageThreads())
  add('GET', '/api/messages/:threadId', (p) => threadMessages(decodeURIComponent(p.threadId)))
  add('POST', '/api/messages', (_p, o) => sendMessage(b(o)))
  add('GET', '/api/notifications', () => listNotifications())
  add('POST', '/api/notifications/read-all', () => readAllNotifications())
  add('POST', '/api/notifications/:id/read', (p) => readNotification(p.id))
  add('GET', '/api/favorites', () => listFavorites())
  add('POST', '/api/favorites', (_p, o) => toggleFavorite(b(o)))
  add('POST', '/api/uploads', (_p, o) => upload(b(o)))
  add('GET', '/api/admin/overview', () => adminOverview())
  add('GET', '/api/admin/users', () => adminUsers())
  add('PATCH', '/api/admin/users/:id', (p, o) => adminUpdateUser(p.id, b(o)))
  add('GET', '/api/admin/reviews', () => adminReviews())
  add('PATCH', '/api/admin/reviews/:id', (p, o) => adminHideReview(p.id, b(o)))
  add('GET', '/api/admin/reports', () => adminReports())
  add('PATCH', '/api/admin/reports/:id', (p, o) => adminResolveReport(p.id, b(o)))

  async function handle<T = any>(method: string, path: string, options: CallOptions = {}): Promise<T> {
    // /api/messages/threads must win over /api/messages/:threadId - routes are checked in order.
    for (const route of routes) {
      if (route.method !== method) continue
      const m = route.re.exec(path)
      if (!m) continue
      const params: Record<string, string> = {}
      route.keys.forEach((k, i) => { params[k] = m[i + 1] })
      try {
        return (await route.handler(params, options)) as T
      } catch (err) {
        if (err instanceof DriverError) throw err
        const e = err as any
        if (e && (e.code || e.message)) throw toError(e)
        throw new DriverError(500, 'Something went wrong')
      }
    }
    throw new DriverError(404, `No route for ${method} ${path}`)
  }

  /* -------------------------------------------------------------- realtime */

  /**
   * Listens for changes made by ANY app (web, phone, another browser) and calls
   * onChange(table, payload). Returns a function that stops listening.
   */
  function subscribe(onChange: (table: string, payload: any) => void): () => void {
    const channel = sb.channel(`fixmate-live-${Math.random().toString(36).slice(2, 8)}`)
    for (const table of LIVE_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, (payload: any) => onChange(table, payload))
    }
    channel.subscribe()
    return () => { sb.removeChannel(channel) }
  }

  return { handle, subscribe, clearProfile, rangeLabel }
}

export type Driver = ReturnType<typeof createDriver>
