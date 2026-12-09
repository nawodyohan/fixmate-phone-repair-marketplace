import { driver } from './supabase'
import { DriverError } from '../shared/driver'

export class ApiError extends Error {
  status: number
  details: Record<string, string> | null
  constructor(status: number, message: string, details: Record<string, string> | null = null) {
    super(message)
    this.status = status
    this.details = details
  }
}

type Query = Record<string, string | number | boolean | null | undefined>

async function call<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  if (!driver) throw new ApiError(0, 'Supabase is not set up. Fill in mobile/.env and restart Expo.')
  const clean: Record<string, string | number | boolean> = {}
  for (const [k, v] of Object.entries(query || {})) if (v !== null && v !== undefined && v !== '') clean[k] = v
  try {
    return await driver.handle<T>(method, path, { query: clean, body })
  } catch (err) {
    if (err instanceof DriverError) throw new ApiError(err.status, err.message, err.details)
    throw err
  }
}

export const get = <T,>(path: string, query?: Query) => call<T>('GET', path, undefined, query)
export const post = <T,>(path: string, body?: unknown) => call<T>('POST', path, body)
export const patch = <T,>(path: string, body?: unknown) => call<T>('PATCH', path, body)
