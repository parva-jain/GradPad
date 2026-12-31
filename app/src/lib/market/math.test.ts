import { describe, expect, test } from 'vitest'
import { minOut, progress, quoteBuy, quoteSell, spotPrice, usdcToGraduate, type Market } from './math'
import { parseAmount } from './amount'

// Read from the live contracts: ABNI at block 77530552.
export const abni: Market = {
  kind: 'curve', tokenReserve: 169834584151301586692830661n, assetReserve: 5299274023n,
  k: 900000000000000000000000000000000000n, virtualReserve: 1500000000n, threshold: 5000000000n,
}

describe('curve', () => {
  test.each([
    [1000000n, 32042604479376289540347n],
    [99000000n, 3114629557399712808648994n],
    [495000000n, 14508826959372522829846009n],
  ])('matches contract buy %s', (net, out) => expect(quoteBuy(abni, net, 0).out).toBe(out))

  test('fee comes off first', () => {
    const q = quoteBuy(abni, 100000000n, 100)
    expect(q.fee).toBe(1000000n)
    expect(q.out).toBe(3114629557399712808648994n)
  })
  test('matches contract sell', () => expect(quoteSell(abni, 10n ** 24n).out).toBe(31019913n))
  test('spot price and progress', () => {
    expect(spotPrice(abni)).toBeCloseTo(0.0000312026, 10)
    expect(progress(abni)).toBeCloseTo(0.75985, 5)
  })
  test('price impact is positive both ways', () => {
    expect(quoteBuy(abni, 500000000n, 100).priceImpact).toBeGreaterThan(0)
    expect(quoteSell(abni, 10n ** 25n).priceImpact).toBeGreaterThan(0)
  })
  test('graduating buy opens the pool below the curve price', () => {
    expect(usdcToGraduate(abni, 100)).toBe(1212854522n)
    expect(quoteBuy(abni, 1212854521n, 100).graduated).toBe(false)
    const q = quoteBuy(abni, 1212854522n, 100)
    expect(q.graduated).toBe(true)
    expect(q.out).toBe(31373045689763125154369122n)
    expect(q.next).toEqual({ kind: 'pool', tokenReserve: 138461538461538461538461539n, assetReserve: 5000000000n })
    expect(spotPrice(q.next)).toBeCloseTo(0.0000361111, 10)
  })
  test('buying past the target sends everything to the pool', () => {
    const q = quoteBuy(abni, 2000000000n, 100)
    expect(q.next).toMatchObject({ kind: 'pool', assetReserve: 3799274023n + 1980000000n })
  })
})

test('pool uses the Uniswap V2 formula and no platform fee', () => {
  const pool: Market = { kind: 'pool', tokenReserve: 1000000n, assetReserve: 500000n }
  expect(quoteBuy(pool, 1000n, 100)).toMatchObject({ out: 1990n, fee: 0n, graduated: false })
  expect(quoteSell(pool, 1000n).out).toBe(498n)
})

test('minimum output', () => {
  expect(minOut(10000n, 100)).toBe(9900n)
  expect(minOut(1n, 100)).toBe(1n)
})

test.each([
  ['1,000', 1000000000n], [' 12.5 ', 12500000n], ['.5', 500000n], ['5.', 5000000n], ['1,234,567.89', 1234567890000n],
])('parses %j', (text, value) => expect(parseAmount(text, 6)).toEqual({ ok: true, value }))

test.each([
  ['', 'empty'], ['.', 'invalid'], ['1e3', 'invalid'], ['-5', 'invalid'], ['1,00', 'invalid'], ['abc', 'invalid'],
  ['0', 'zero'], ['0.000000', 'zero'], ['1.1234567', 'decimals'],
])('refuses %j', (text, reason) => expect(parseAmount(text, 6)).toEqual({ ok: false, reason }))
