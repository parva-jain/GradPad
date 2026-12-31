'use client'

import { useCallback, useEffect, useState } from 'react'
import type { DataResult } from './types'

const EVERY = 15_000

/** Starts from server data, then refreshes every 15 seconds while the tab is visible. */
export function useLive<T>(url: string, initial: DataResult<T>, paused = false) {
  const [result, setResult] = useState(initial)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(url)
      if (!res.ok) return null
      const next = await res.json() as DataResult<T>
      // Never step back from live data to an older snapshot because of one failed read.
      setResult(old => (next.asOf >= old.asOf ? next : old))
      return next
    } catch { return null }
  }, [url])

  useEffect(() => {
    if (paused) return
    const tick = () => { if (document.visibilityState === 'visible') void refresh() }
    const timer = setInterval(tick, EVERY)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [refresh, paused])

  return { result, refresh }
}
