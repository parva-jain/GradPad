'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Trade } from '../data/types'
import { quoteBuy, quoteSell, spotPrice, usdcToGraduate, type Market, type Quote } from './math'

export interface DemoState { base: Market; market: Market; usdc: bigint; tokens: bigint; trades: Trade[] }
export type DemoResult = { ok: true; state: DemoState; graduated: boolean } | { ok: false; reason: 'balance' }

const STEP = 500_000_000n // 500 USDC

export function startDemo(m: Market, buyFeeBps: number): DemoState {
  const need = (usdcToGraduate(m, buyFeeBps) * 125n) / 100n
  const usdc = m.kind === 'pool' ? 4n * STEP : (need / STEP + (need % STEP === 0n ? 0n : 1n)) * STEP
  return { base: m, market: m, usdc: usdc === 0n ? 4n * STEP : usdc, tokens: 0n, trades: [] }
}

function record(s: DemoState, q: Quote, isBuy: boolean, usdc: bigint, tokens: bigint, now: number): Trade[] {
  const u = Number(usdc) / 1e6
  const t = Number(tokens) / 1e18
  return [...s.trades, {
    id: `demo-${s.trades.length}`, trader: 'demo', isBuy, usdc: u, tokens: t, price: t === 0 ? 0 : u / t,
    spotPriceAfter: spotPrice(q.next), timestamp: now, phase: s.market.kind === 'pool' ? 'uniswap' : 'bonding',
  }]
}

export function demoBuy(s: DemoState, usdc: bigint, buyFeeBps: number, now: number): DemoResult {
  if (usdc > s.usdc) return { ok: false, reason: 'balance' }
  const q = quoteBuy(s.market, usdc, buyFeeBps)
  return {
    ok: true, graduated: q.graduated,
    state: { ...s, market: q.next, usdc: s.usdc - usdc, tokens: s.tokens + q.out, trades: record(s, q, true, usdc - q.fee, q.out, now) },
  }
}

export function demoSell(s: DemoState, tokens: bigint, now: number): DemoResult {
  if (tokens > s.tokens) return { ok: false, reason: 'balance' }
  const q = quoteSell(s.market, tokens)
  return {
    ok: true, graduated: false,
    state: { ...s, market: q.next, usdc: s.usdc + q.out, tokens: s.tokens - tokens, trades: record(s, q, false, q.out, tokens, now) },
  }
}

const encode = (s: DemoState) => JSON.stringify(s, (_, v) => (typeof v === 'bigint' ? `${v}n` : v))

function isMarket(m: unknown): m is Market {
  const x = m as Record<string, unknown> | null
  if (!x || typeof x.tokenReserve !== 'bigint' || typeof x.assetReserve !== 'bigint') return false
  return x.kind === 'pool' || (x.kind === 'curve' && ['k', 'virtualReserve', 'threshold'].every(f => typeof x[f] === 'bigint'))
}

function load(key: string): DemoState | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const s = JSON.parse(raw, (_, v) => (typeof v === 'string' && /^\d+n$/.test(v) ? BigInt(v.slice(0, -1)) : v))
    const valid = isMarket(s?.base) && isMarket(s?.market) && typeof s.usdc === 'bigint' && typeof s.tokens === 'bigint'
      && Array.isArray(s.trades) && s.trades.length > 0
      && s.trades.every((t: Trade) => Number.isFinite(t?.spotPriceAfter) && Number.isFinite(t?.usdc) && Number.isFinite(t?.tokens))
    return valid ? s : null
  } catch { return null }
}

function save(key: string, s: DemoState | null) {
  try {
    if (s) localStorage.setItem(key, encode(s))
    else localStorage.removeItem(key)
  } catch { /* Storage is blocked or full: the demo lives in memory for this visit. */ }
}

/** `saved` is null until the visitor trades, so an untouched demo follows live data. */
export function useDemo(address: string, live: Market, buyFeeBps: number) {
  const key = `gradpad:demo:v1:${address.toLowerCase()}`
  const [saved, setSaved] = useState<DemoState | null>(null)
  // Read after mount: the server cannot see storage, and the first render must match it.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSaved(load(key)) }, [key])

  const start = useMemo(() => startDemo(live, buyFeeBps), [live, buyFeeBps])
  const state = saved ?? start

  const apply = useCallback((r: DemoResult) => {
    if (r.ok) { setSaved(r.state); save(key, r.state) }
    return r
  }, [key])
  const now = () => Math.floor(Date.now() / 1000)

  return {
    state,
    buy: (usdc: bigint) => apply(demoBuy(state, usdc, buyFeeBps, now())),
    sell: (tokens: bigint) => apply(demoSell(state, tokens, now())),
    reset: () => { setSaved(null); save(key, null) },
  }
}
