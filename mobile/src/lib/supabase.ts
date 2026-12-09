import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { createDriver } from '../shared/driver'

const url = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim()
const key = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim()

export const configured = Boolean(url && key && !url.includes('YOUR-PROJECT') && !key.includes('YOUR-'))

export const supabase = configured
  ? createClient(url, key, {
      auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null

/** The same data driver the web app uses - identical rules, identical data. */
export const driver = supabase ? createDriver(supabase) : null
