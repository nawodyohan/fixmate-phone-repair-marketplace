/**
 * Thin API client.
 *
 * In development Vite proxies /api to the server on port 5174, so the base URL
 * is normally empty. Set VITE_API_BASE when the web app and the API live on
 * different hosts.
 */

import { DriverError } from '../shared/driver'
import { driver, useSupabase } from './supabase'

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) || ''
const TOKEN_KEY = 'fixmate.token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  // Signing out also ends the Supabase session so the next page load is signed out.
  if (!token && driver) void driver.handle('POST', '/api/auth/logout').catch(() => undefined)
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // private browsing - the session simply will not persist
  }
}

export class ApiError extends Error {
  status: number
  details: Record<string, string> | null
  constructor(status: number, message: string, details: Record<string, string> | null = null) {
    super(message)
    this.status = status
    this.details = details
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | boolean | null | undefined>
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, query } = options

  if (useSupabase) {
    if (!driver) {
      throw new ApiError(0, 'Supabase is not set up yet. Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env, then restart.')
    }
    const clean: Record<string, string | number | boolean> = {}
    for (const [k, v] of Object.entries(query || {})) {
      if (v !== null && v !== undefined && v !== '') clean[k] = v
    }
    try {
      return await driver.handle<T>(method, path, { query: clean, body })
    } catch (err) {
      if (err instanceof DriverError) {
        if (err.status === 401) setToken(null)
        throw new ApiError(err.status, err.message, err.details)
      }
      throw err
    }
  }

  let url = `${BASE}${path}`
  if (query) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value === null || value === undefined || value === '') continue
      params.set(key, String(value))
    }
    const qs = params.toString()
    if (qs) url += `?${qs}`
  }

  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the FixMate server. Is it running on port 5174?')
  }

  if (response.status === 204) return undefined as T

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const data = (payload || {}) as { error?: string; details?: Record<string, string> }
    if (response.status === 401) setToken(null)
    throw new ApiError(response.status, data.error || 'Request failed', data.details ?? null)
  }

  return payload as T
}

export const get = <T>(path: string, query?: Options['query']) => api<T>(path, { query })
export const post = <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body })
export const patch = <T>(path: string, body?: unknown) => api<T>(path, { method: 'PATCH', body })
export const del = <T>(path: string) => api<T>(path, { method: 'DELETE' })
