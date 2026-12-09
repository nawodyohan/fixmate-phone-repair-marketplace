import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BackHandler, useColorScheme } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { driver, supabase } from './lib/supabase'
import { get, post, patch } from './lib/api'
import { dark, light, type Palette } from './theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export type User = {
  id: string; name: string; email: string; phone: string; role: 'customer' | 'technician' | 'supplier' | 'admin'
  area: string; technicianId: string | null; supplierId: string | null
}
export type Screen = { name: string; params?: any }
type ThemePref = 'system' | 'light' | 'dark'

type AppValue = {
  user: User | null
  ready: boolean
  catalog: any | null
  colors: Palette
  isDark: boolean
  themePref: ThemePref
  setThemePref: (t: ThemePref) => void
  login: (email: string, password: string) => Promise<void>
  register: (payload: Record<string, unknown>) => Promise<void>
  logout: () => Promise<void>
  updateUser: (changes: Record<string, unknown>) => Promise<void>
  tab: string
  stack: Screen[]
  go: (tab: string) => void
  push: (name: string, params?: any) => void
  pop: () => void
  tick: number
  live: boolean
  notifications: any[]
  unread: number
  refreshNotifications: () => Promise<void>
  markAllRead: () => Promise<void>
  toast: (text: string, tone?: 'ok' | 'err' | 'info') => void
  toastMsg: { text: string; tone: string } | null
  favorites: any[]
  isSaved: (kind: 'technician' | 'part', id: string) => boolean
  toggleSaved: (kind: 'technician' | 'part', id: string) => Promise<void>
}

const Ctx = createContext<AppValue | null>(null)
export const useApp = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside provider')
  return v
}

const THEME_KEY = 'fixmate.theme'

export function AppProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme()
  const [themePref, setThemePrefState] = useState<ThemePref>('system')
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [catalog, setCatalog] = useState<any | null>(null)
  const [tab, setTab] = useState('home')
  const [stack, setStack] = useState<Screen[]>([])
  const [tick, setTick] = useState(0)
  const [live, setLive] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [favorites, setFavorites] = useState<any[]>([])
  const [toastMsg, setToastMsg] = useState<{ text: string; tone: string } | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const isDark = themePref === 'dark' || (themePref === 'system' && system === 'dark')
  const colors = isDark ? dark : light

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((v) => {
      if (v === 'light' || v === 'dark' || v === 'system') setThemePrefState(v)
    }).catch(() => undefined)
  }, [])
  const setThemePref = useCallback((t: ThemePref) => {
    setThemePrefState(t)
    AsyncStorage.setItem(THEME_KEY, t).catch(() => undefined)
  }, [])

  const toast = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'info') => {
    setToastMsg({ text, tone })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(null), 3800)
  }, [])

  /* navigation: a tab plus a stack of pushed screens */
  const go = useCallback((t: string) => { setTab(t); setStack([]) }, [])
  const push = useCallback((name: string, params?: any) => setStack((s) => [...s, { name, params }]), [])
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), [])
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) { setStack((s) => s.slice(0, -1)); return true }
      if (tab !== 'home') { setTab('home'); return true }
      return false
    })
    return () => sub.remove()
  }, [stack.length, tab])

  /* boot: catalogue + restore session */
  useEffect(() => {
    get<any>('/api/catalog').then(setCatalog).catch(() => undefined)
    if (!driver) { setReady(true); return }
    get<{ user: User }>('/api/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => undefined)
      .finally(() => setReady(true))
  }, [])

  /* signed out elsewhere (e.g. session expired) */
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setUser(null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const refreshNotifications = useCallback(async () => {
    try { setNotifications((await get<{ items: any[] }>('/api/notifications')).items) } catch { /* ignore */ }
  }, [])
  const refreshFavorites = useCallback(async () => {
    try { setFavorites((await get<{ items: any[] }>('/api/favorites')).items) } catch { /* ignore */ }
  }, [])

  /* live sync: any change made by the web app (or another phone) lands here */
  useEffect(() => {
    if (!user || !driver) { setLive(false); return }
    refreshNotifications()
    refreshFavorites()
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = driver.subscribe((table: string, payload: any) => {
      if (table === 'notifications') {
        if (payload?.eventType === 'INSERT' && payload.new?.title) toast(String(payload.new.title), 'info')
        refreshNotifications()
      }
      clearTimeout(timer)
      timer = setTimeout(() => setTick((n) => n + 1), 350)
    })
    setLive(true)
    return () => { stop(); clearTimeout(timer); setLive(false) }
  }, [user, refreshNotifications, refreshFavorites, toast])

  const login = useCallback(async (email: string, password: string) => {
    const r = await post<{ user: User }>('/api/auth/login', { email, password })
    setStack([]); setTab('home'); setUser(r.user)
  }, [])
  const register = useCallback(async (payload: Record<string, unknown>) => {
    const r = await post<{ user: User }>('/api/auth/register', payload)
    setStack([]); setTab('home'); setUser(r.user)
  }, [])
  const logout = useCallback(async () => {
    await post('/api/auth/logout').catch(() => undefined)
    setUser(null); setNotifications([]); setFavorites([]); setStack([]); setTab('home')
  }, [])
  const updateUser = useCallback(async (changes: Record<string, unknown>) => {
    const r = await patch<{ user: User }>('/api/auth/me', changes)
    setUser(r.user)
  }, [])

  const markAllRead = useCallback(async () => {
    await post('/api/notifications/read-all')
    setNotifications((l) => l.map((n) => ({ ...n, read: true })))
  }, [])

  const isSaved = useCallback((kind: 'technician' | 'part', id: string) =>
    favorites.some((f) => f.kind === kind && f.targetId === id), [favorites])
  const toggleSaved = useCallback(async (kind: 'technician' | 'part', id: string) => {
    const r = await post<{ saved: boolean }>('/api/favorites', { kind, targetId: id })
    await refreshFavorites()
    toast(r.saved ? 'Saved' : 'Removed from saved', 'ok')
  }, [refreshFavorites, toast])

  const value = useMemo<AppValue>(() => ({
    user, ready, catalog, colors, isDark, themePref, setThemePref, login, register, logout, updateUser,
    tab, stack, go, push, pop, tick, live, notifications, unread: notifications.filter((n) => !n.read).length,
    refreshNotifications, markAllRead, toast, toastMsg, favorites, isSaved, toggleSaved,
  }), [user, ready, catalog, colors, isDark, themePref, setThemePref, login, register, logout, updateUser,
    tab, stack, go, push, pop, tick, live, notifications, refreshNotifications, markAllRead, toast, toastMsg,
    favorites, isSaved, toggleSaved])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
