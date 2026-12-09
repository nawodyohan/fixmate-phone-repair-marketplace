/**
 * A small routing layer over node:http.
 *
 * FixMate's API server deliberately has no npm dependencies, so this file
 * provides the few things an Express app would have given us: path matching
 * with :params, JSON body parsing, CORS, and a consistent error shape.
 */

import fs from 'node:fs'
import path from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
}

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const badRequest = (msg, details) => new HttpError(400, msg, details)
export const unauthorized = (msg = 'Sign in to continue') => new HttpError(401, msg)
export const forbidden = (msg = 'You do not have access to this') => new HttpError(403, msg)
export const notFound = (msg = 'Not found') => new HttpError(404, msg)

export function json(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

export function applyCors(req, res, origins) {
  const origin = req.headers.origin
  const allowed = origins.includes('*') || (origin && origins.includes(origin))
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origins.includes('*') ? '*' : origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  res.setHeader('Access-Control-Max-Age', '86400')
}

export function readBody(req, limitBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limitBytes) {
        reject(new HttpError(413, 'Upload is too large (12 MB maximum)'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      const raw = Buffer.concat(chunks).toString('utf8')
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(badRequest('Request body is not valid JSON'))
      }
    })
    req.on('error', reject)
  })
}

/** Turns "/api/requests/:id/quotations" into a matcher. */
function compile(pattern) {
  const keys = []
  const regex = new RegExp(
    `^${pattern
      .split('/')
      .map((segment) => {
        if (segment.startsWith(':')) {
          keys.push(segment.slice(1))
          return '([^/]+)'
        }
        return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      })
      .join('/')}$`,
  )
  return { regex, keys }
}

export function createRouter() {
  const routes = []
  const add = (method, pattern, handler) => {
    routes.push({ method, ...compile(pattern), handler })
  }
  return {
    get: (p, h) => add('GET', p, h),
    post: (p, h) => add('POST', p, h),
    patch: (p, h) => add('PATCH', p, h),
    put: (p, h) => add('PUT', p, h),
    delete: (p, h) => add('DELETE', p, h),
    match(method, pathname) {
      for (const route of routes) {
        if (route.method !== method) continue
        const m = route.regex.exec(pathname)
        if (!m) continue
        const params = {}
        route.keys.forEach((key, i) => { params[key] = decodeURIComponent(m[i + 1]) })
        return { handler: route.handler, params }
      }
      return null
    },
  }
}

/** Serves a built SPA from dist/ with history fallback. */
export function serveStatic(root, req, res) {
  const url = new URL(req.url, 'http://localhost')
  let rel = decodeURIComponent(url.pathname)
  if (rel.endsWith('/')) rel += 'index.html'
  let file = path.join(root, rel)
  if (!file.startsWith(root)) {
    json(res, 403, { error: 'Forbidden' })
    return true
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // History fallback so deep links such as /technicians/t-001 work.
    file = path.join(root, 'index.html')
    if (!fs.existsSync(file)) return false
  }
  const ext = path.extname(file).toLowerCase()
  const isHashed = /-[A-Za-z0-9_-]{8,}\.\w+$/.test(path.basename(file))
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isHashed ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  fs.createReadStream(file).pipe(res)
  return true
}
