/**
 * Application-wide state: the signed-in user, the catalogue, the chosen
 * location, saved items, notifications and toasts.
 *
 * It is one provider rather than five because every page needs most of it and
 * the data is small - the catalogue is fetched once and cached for the session.
 */

import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react'
import type { ReactNode } from 'react'
import { get, post, patch, setToken, getToken } from '../lib/api'
import { onDataChange } from '../lib/realtime'
import type { Area, Catalog, Favorite, Notification, User } from '../types'

type Toast = { id: number; text: string; tone: 'ok' | 'err' | 'info' }

interface AppValue {
  /* session */
  user: User | null
  ready: boolean
  login: (email: string, password: string) => Promise<User>
  register: (payload: Record<string, unknown>) => Promise<User>
  logout: () => void
  updateUser: (patch: Record<string, unknown>) => Promise<void>

  /* catalogue */
  catalog: Catalog | null
  brandName: (id: string) => string
  modelName: (id: string) => string
  problemName: (id: string) => string
  categoryLabel: (id: string) => string

  /* location */
  area: Area
  setArea: (a: Area) => void

  /* saved items */
  favorites: Favorite[]
  isSaved: (kind: 'technician' | 'part', id: string) => boolean
  toggleSaved: (kind: 'technician' | 'part', id: string) => Promise<void>

  /* notifications */
  notifications: Notification[]
  unread: number
  refreshNotifications: () => Promise<void>
  markAllRead: () => Promise<void>

  /* toasts */
  toast: (text: string, tone?: 'ok' | 'err' | 'info') => void
  toasts: Toast[]
}

const AppContext = createContext<AppValue | null>(null)

const AREA_KEY = 'fixmate.area'
const FALLBACK_AREA: Area = { name: 'Colombo 06 - Wellawatte', lat: 6.8742, lng: 79.8614 }

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [toasts, setToasts] = useState<Toast[]>([])
  const [area, setAreaState] = useState<Area>(() => {
    try {
      const raw = localStorage.getItem(AREA_KEY)
      if (raw) return JSON.parse(raw) as Area
    } catch { /* ignore */ }
    return FALLBACK_AREA
  })

  /* ------------------------------------------------------------- toasts -- */

  const toast = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((list) => [...list, { id, text, tone }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000)
  }, [])

  /* ---------------------------------------------------------- bootstrap -- */

  useEffect(() => {
    let alive = true
    get<Catalog>('/api/catalog')
      .then((c) => { if (alive) setCatalog(c) })
      .catch(() => { if (alive) toast('Cannot reach the FixMate server', 'err') })
    return () => { alive = false }
  }, [toast])

  useEffect(() => {
    let alive = true
    if (!getToken()) {
      setReady(true)
      return
    }
    get<{ user: User }>('/api/auth/me')
      .then(({ user: u }) => { if (alive) setUser(u) })
      .catch(() => setToken(null))
      .finally(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [])

  /* ------------------------------------------- per-user data (re)loading - */

  const refreshNotifications = useCallback(async () => {
    if (!getToken()) return
    try {
      const res = await get<{ items: Notification[] }>('/api/notifications')
      setNotifications(res.items)
    } catch { /* a failed poll is not worth surfacing */ }
  }, [])

  const refreshFavorites = useCallback(async () => {
    if (!getToken()) return
    try {
      const res = await get<{ items: Favorite[] }>('/api/favorites')
      setFavorites(res.items)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (!user) {
      setNotifications([])
      setFavorites([])
      return
    }
    refreshNotifications()
    refreshFavorites()
    const timer = setInterval(refreshNotifications, 45000)
    return () => clearInterval(timer)
  }, [user, refreshNotifications, refreshFavorites])

  // Live notifications: when a technician quotes, a customer replies, or the phone
  // app creates a repair, Supabase Realtime tells us straight away.
  useEffect(() => {
    if (!user) return
    return onDataChange((table, payload) => {
      if (table !== 'notifications') return
      if (payload?.eventType === 'INSERT' && payload.new?.title) toast(String(payload.new.title), 'info')
      refreshNotifications()
    })
  }, [user, toast, refreshNotifications])

  /* ------------------------------------------------------------ session -- */

  const login = useCallback(async (email: string, password: string) => {
    const res = await post<{ token: string; user: User }>('/api/auth/login', { email, password })
    setToken(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(async (payload: Record<string, unknown>) => {
    const res = await post<{ token: string; user: User }>('/api/auth/register', payload)
    setToken(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    setNotifications([])
    setFavorites([])
    toast('Signed out')
  }, [toast])

  const updateUser = useCallback(async (changes: Record<string, unknown>) => {
    const res = await patch<{ user: User }>('/api/auth/me', changes)
    setUser(res.user)
  }, [])

  /* ---------------------------------------------------------- favourites - */

  const isSaved = useCallback(
    (kind: 'technician' | 'part', id: string) =>
      favorites.some((f) => f.kind === kind && f.targetId === id),
    [favorites],
  )

  const toggleSaved = useCallback(async (kind: 'technician' | 'part', id: string) => {
    if (!user) {
      toast('Sign in to save this', 'err')
      return
    }
    try {
      const res = await post<{ saved: boolean }>('/api/favorites', { kind, targetId: id })
      await refreshFavorites()
      toast(res.saved ? 'Saved' : 'Removed from saved', 'ok')
    } catch {
      toast('Could not save that', 'err')
    }
  }, [user, toast, refreshFavorites])

  /* -------------------------------------------------------------- lookup - */

  const lookup = useMemo(() => ({
    brandName: (id: string) => catalog?.brands.find((b) => b.id === id)?.name ?? id,
    modelName: (id: string) => catalog?.models.find((m) => m.id === id)?.name ?? id,
    problemName: (id: string) => catalog?.problems.find((p) => p.id === id)?.name ?? id,
    categoryLabel: (id: string) =>
      catalog?.repairCategories.find((c) => c.id === id)?.label ??
      catalog?.partCategories.find((c) => c.id === id)?.label ?? id,
  }), [catalog])

  const setArea = useCallback((next: Area) => {
    setAreaState(next)
    try { localStorage.setItem(AREA_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }, [])

  const markAllRead = useCallback(async () => {
    await post('/api/notifications/read-all')
    setNotifications((list) => list.map((n) => ({ ...n, read: true })))
  }, [])

  const value: AppValue = {
    user, ready, login, register, logout, updateUser,
    catalog, ...lookup,
    area, setArea,
    favorites, isSaved, toggleSaved,
    notifications, unread: notifications.filter((n) => !n.read).length,
    refreshNotifications, markAllRead,
    toast, toasts,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
