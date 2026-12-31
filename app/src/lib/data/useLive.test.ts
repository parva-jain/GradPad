import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { DataResult } from './types'
import { useLive } from './useLive'

const now = () => Math.floor(Date.now() / 1000)
const at = (source: DataResult<string>['source'], asOf: number): DataResult<string> => ({ data: source, source, asOf, block: 1 })
const answer = (r: DataResult<string> | null) => vi.stubGlobal('fetch', vi.fn(async () => (r ? Response.json(r) : new Response('', { status: 500 }))))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

test.each([['a failed refresh', null], ['an older snapshot', at('snapshot', 5)]])('%s keeps the newer data but stops calling it live', async (_, next) => {
  answer(next)
  const first = at('live', now())
  const h = renderHook(() => useLive('/x', first))
  await act(async () => { await h.result.current.refresh() })
  expect(h.result.current.result).toEqual({ ...first, source: 'cached' })
})

test('a page rendered long ago refreshes at once', async () => {
  const fresh = at('live', now())
  answer(fresh)
  const h = renderHook(() => useLive('/x', at('live', now() - 3600)))
  await act(async () => {})
  expect(h.result.current.result).toEqual(fresh)
})
