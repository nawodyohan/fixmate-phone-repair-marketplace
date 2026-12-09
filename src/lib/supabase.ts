/**
 * Supabase connection for the web app.
 *
 * VITE_DB_DRIVER chooses where data lives:
 *   supabase  (default once VITE_SUPABASE_URL is set) - shared cloud database
 *   server    - the old local Node server, for offline demos
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createDriver, type Driver } from '../shared/driver'
import { emitDataChange } from './realtime'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const key = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
)?.trim()

const requested = (import.meta.env.VITE_DB_DRIVER as string | undefined)?.trim()

/** True when this build should read and write Supabase instead of the local server. */
export const useSupabase = requested ? requested === 'supabase' : Boolean(url)

export const supabaseConfigured = Boolean(url && key && !url.includes('YOUR-PROJECT') && !key.includes('YOUR-'))

export const supabase: SupabaseClient | null =
  useSupabase && supabaseConfigured
    ? createClient(url as string, key as string, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null

export const driver: Driver | null = supabase ? createDriver(supabase) : null

// Start listening for live changes once somebody is signed in.
if (supabase && driver) {
  let stop: (() => void) | null = null
  supabase.auth.onAuthStateChange((_event, session) => {
    // Deferred: supabase-js must not be called from inside its own auth callback.
    setTimeout(() => {
      if (session && !stop) stop = driver.subscribe(emitDataChange)
      if (!session && stop) {
        stop()
        stop = null
      }
    }, 0)
  })
}
