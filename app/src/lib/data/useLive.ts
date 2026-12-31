'use client'

import { useCallback, useEffect, useState } from 'react'
import type { DataResult } from './types'

const EVERY = 15_000

/** Keeps the newest data we have, but stops presenting it as live. */
const notLive = <T,>(r: DataResult<T>): DataResult<T> => (r.source === 'live' ? { ...r, source: 'cached' } : r)

/** Starts from server data, then refreshes every 15 seconds while the tab is visible. */
export function useLive<T>(url: string, initial: DataResult<T>, paused = false) {
  const [result, setResult] = useState(initial)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(String(res.status))
      const next = await res.json() as DataResult<T>
      setResult(old => (next.asOf >= old.asOf ? next : notLive(old)))
      return next
    } catch {
      setResult(notLive)
      return null
    }
  }, [url])

  useEffect(() => {
    if (paused) return
    const tick = () => { if (document.visibilityState === 'visible') void refresh() }
    // The page itself may have been rendered long ago.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes only after the response
    if (initial.source !== 'snapshot' && Date.now() / 1000 - initial.asOf > 60) void refresh()
    const timer = setInterval(tick, EVERY)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [refresh, paused, initial.source, initial.asOf])

  return { result, refresh }
}
