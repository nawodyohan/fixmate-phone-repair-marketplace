/**
 * Password hashing and session tokens.
 *
 * Both are built on node:crypto so the API server runs with zero npm
 * dependencies: scrypt for passwords and an HS256 JSON Web Token for sessions.
 */

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const SCRYPT_KEYLEN = 64

/* -------------------------------------------------------------- passwords */

export function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(plain, salt, SCRYPT_KEYLEN).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(plain, stored) {
  if (typeof stored !== 'string') return false
  const [scheme, salt, expected] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !expected) return false
  const derived = crypto.scryptSync(plain, salt, SCRYPT_KEYLEN).toString('hex')
  // timingSafeEqual throws on a length mismatch, so guard first.
  const a = Buffer.from(derived, 'hex')
  const b = Buffer.from(expected, 'hex')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

/* ------------------------------------------------------------------ tokens */

const b64url = (buf) =>
  Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const fromB64url = (str) =>
  Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64')

/**
 * Reads the signing secret from the environment, falling back to a secret
 * generated on first boot and kept in server-data/jwt.secret so sessions
 * survive a restart.
 */
export function loadSecret(dataDir) {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  const file = path.join(dataDir, 'jwt.secret')
  try {
    const existing = fs.readFileSync(file, 'utf8').trim()
    if (existing) return existing
  } catch {
    // falls through to generation
  }
  const generated = crypto.randomBytes(32).toString('hex')
  fs.mkdirSync(dataDir, { recursive: true })
  fs.writeFileSync(file, generated, { mode: 0o600 })
  return generated
}

export function signToken(payload, secret, ttlSeconds = 60 * 60 * 24 * 14) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const now = Math.floor(Date.now() / 1000)
  const body = { ...payload, iat: now, exp: now + ttlSeconds }
  const head64 = b64url(JSON.stringify(header))
  const body64 = b64url(JSON.stringify(body))
  const sig = crypto.createHmac('sha256', secret).update(`${head64}.${body64}`).digest()
  return `${head64}.${body64}.${b64url(sig)}`
}

export function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [head64, body64, sig64] = parts
  const expected = crypto.createHmac('sha256', secret).update(`${head64}.${body64}`).digest()
  const given = fromB64url(sig64)
  if (given.length !== expected.length) return null
  if (!crypto.timingSafeEqual(given, expected)) return null
  try {
    const payload = JSON.parse(fromB64url(body64).toString('utf8'))
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

export const newId = (prefix) => `${prefix}-${crypto.randomBytes(6).toString('hex')}`
