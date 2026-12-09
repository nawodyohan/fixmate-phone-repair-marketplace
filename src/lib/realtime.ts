/**
 * A tiny event bus for live data changes.
 *
 * Supabase Realtime tells us when ANY app (this tab, another browser, or the
 * Expo phone app) changes a repair request, quotation, message or notification.
 * Pages that load data with useAsync listen here and quietly refresh.
 */
type Listener = (table: string, payload: any) => void // eslint-disable-line @typescript-eslint/no-explicit-any

const listeners = new Set<Listener>()

export function onDataChange(listener: Listener): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function emitDataChange(table: string, payload: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  listeners.forEach((fn) => {
    try { fn(table, payload) } catch { /* one bad listener must not stop the rest */ }
  })
}
