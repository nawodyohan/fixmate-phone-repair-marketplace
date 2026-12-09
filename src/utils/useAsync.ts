import { useCallback, useEffect, useRef, useState } from 'react'
import { onDataChange } from '../lib/realtime'

/**
 * Runs an async loader and tracks loading/error state, cancelling the result
 * of a stale call so a slow response cannot overwrite a newer one.
 *
 * When Supabase Realtime reports a change made anywhere (this tab, another
 * browser, the phone app) the loader runs again quietly in the background, so
 * lists and detail pages stay current without a refresh.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const callId = useRef(0)

  const load = useCallback((silent: boolean) => {
    const id = ++callId.current
    if (!silent) {
      setLoading(true)
      setError(null)
    }
    loader()
      .then((result) => {
        if (id !== callId.current) return
        setData(result)
        setLoading(false)
        setError(null)
      })
      .catch((err: Error) => {
        if (id !== callId.current || silent) return
        setError(err.message || 'Request failed')
        setLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  const run = useCallback(() => load(false), [load])

  useEffect(() => {
    run()
    return () => { callId.current++ }
  }, [run])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const off = onDataChange(() => {
      clearTimeout(timer)
      timer = setTimeout(() => load(true), 400)
    })
    return () => {
      off()
      clearTimeout(timer)
    }
  }, [load])

  return { data, loading, error, reload: run, setData }
}

/** Delays a fast-changing value - used for search boxes. */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
