import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { TokenSummary } from '../data/types'
import { demoBuy, demoSell, startDemo, useDemo } from './demo'
import { pickFeatured } from './featured'
import type { Market } from './math'

const abni: Market = {
  kind: 'curve', tokenReserve: 169834584151301586692830661n, assetReserve: 5299274023n,
  k: 900000000000000000000000000000000000n, virtualReserve: 1500000000n, threshold: 5000000000n,
}
const fresh: Market = { kind: 'curve', tokenReserve: 10n ** 27n, assetReserve: 1500000000n, k: 15n * 10n ** 35n, virtualReserve: 1500000000n, threshold: 5000000000n }
const pool: Market = { kind: 'pool', tokenReserve: 10n ** 26n, assetReserve: 5000000000n }
const usd = (n: number) => BigInt(n) * 1000000n

beforeEach(() => localStorage.clear())
afterEach(() => { cleanup(); vi.restoreAllMocks() })

test('starting balance can always graduate the token', () => {
  expect(startDemo(abni, 100).usdc).toBe(usd(2000))
  expect(startDemo(fresh, 100).usdc).toBe(usd(6500))
  expect(startDemo(pool, 100).usdc).toBe(usd(2000))
})

test('three buys graduate ABNI, then trading continues on the pool', () => {
  let s = startDemo(abni, 100)
  const seen = [500, 500, 250].map(n => {
    const r = demoBuy(s, usd(n), 100, 1)
    if (!r.ok) throw new Error('refused')
    s = r.state
    return r.graduated
  })
  expect(seen).toEqual([false, false, true])
  expect(s.market.kind).toBe('pool')
  expect(s.usdc).toBe(usd(750))
  expect(s.trades.map(t => t.trader)).toEqual(['demo', 'demo', 'demo'])
  const after = demoSell(s, s.tokens, 2)
  expect(after.ok && after.state.tokens).toBe(0n)
})

test('refuses to spend more than it has', () => {
  const s = startDemo(abni, 100)
  expect(demoBuy(s, s.usdc + 1n, 100, 1)).toEqual({ ok: false, reason: 'balance' })
  expect(demoSell(s, 1n, 1)).toEqual({ ok: false, reason: 'balance' })
})

const mount = (live: Market = abni) => renderHook(({ m }) => useDemo('0xAbC', m, 100), { initialProps: { m: live } })

test('survives a remount, and reset returns to live data', () => {
  const a = mount()
  act(() => { a.result.current.buy(usd(100)) })
  a.unmount()
  const b = mount()
  expect(b.result.current.state.usdc).toBe(usd(1900))
  act(() => b.result.current.reset())
  expect(b.result.current.state).toEqual(startDemo(abni, 100))
})

test('live data replaces an untouched demo only', () => {
  const h = mount()
  h.rerender({ m: fresh })
  expect(h.result.current.state.market).toEqual(fresh)
  act(() => { h.result.current.buy(usd(100)) })
  h.rerender({ m: abni })
  expect(h.result.current.state.base).toEqual(fresh)
})

test('works when storage is corrupt or blocked', () => {
  localStorage.setItem('gradpad:demo:v1:0xabc', '{"usdc":"x"')
  expect(mount().result.current.state.usdc).toBe(usd(2000))
  cleanup()
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  const h = mount()
  act(() => { h.result.current.buy(usd(100)) })
  expect(h.result.current.state.usdc).toBe(usd(1900))
})

test('features the token closest to graduating', () => {
  const t = (id: string, raised: bigint, bondingPhase = true) => ({
    id, bondingPhase, curveK: '1', tokenReserve: '1', assetReserve: String(1500000000n + raised), virtualReserve: '1500000000',
    graduationThreshold: '5000000000', uniTokenReserve: '1', uniAssetReserve: '1',
  }) as unknown as TokenSummary
  expect(pickFeatured([t('a', usd(100)), t('b', usd(3799)), t('c', usd(5000), false)])).toBe('b')
  expect(pickFeatured([t('a', usd(100))])).toBeNull()
})
