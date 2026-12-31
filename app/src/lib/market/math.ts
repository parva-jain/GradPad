import type { TokenSummary } from '../data/types'

/** Raw integers: USDC has 6 decimals, tokens 18. Rounding mirrors the contracts exactly. */
export type Market =
  | { kind: 'curve'; tokenReserve: bigint; assetReserve: bigint; k: bigint; virtualReserve: bigint; threshold: bigint }
  | { kind: 'pool'; tokenReserve: bigint; assetReserve: bigint }

export interface Quote {
  out: bigint
  /** Platform fee in USDC. Only curve buys pay one. */
  fee: bigint
  next: Market
  graduated: boolean
  /** Average price against the spot price before the trade, without the platform fee. 0.01 is 1%. */
  priceImpact: number
}

const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b

export function marketOf(t: TokenSummary): Market {
  if (!t.bondingPhase && t.uniTokenReserve && t.uniAssetReserve) {
    return { kind: 'pool', tokenReserve: BigInt(t.uniTokenReserve), assetReserve: BigInt(t.uniAssetReserve) }
  }
  return {
    kind: 'curve', tokenReserve: BigInt(t.tokenReserve), assetReserve: BigInt(t.assetReserve), k: BigInt(t.curveK),
    virtualReserve: BigInt(t.virtualReserve), threshold: BigInt(t.graduationThreshold),
  }
}

/** USDC per whole token. */
export function spotPrice(m: Market): number {
  return m.tokenReserve === 0n ? 0 : (Number(m.assetReserve) / Number(m.tokenReserve)) * 1e12
}

export function raised(m: Market): bigint {
  return m.kind === 'pool' ? 0n : m.assetReserve > m.virtualReserve ? m.assetReserve - m.virtualReserve : 0n
}

export function progress(m: Market): number {
  if (m.kind === 'pool') return 1
  return m.threshold === 0n ? 0 : Math.min(Number(raised(m)) / Number(m.threshold), 1)
}

// Uniswap V2 getAmountOut, including its 0.3% fee.
function poolOut(amountIn: bigint, reserveIn: bigint, reserveOut: bigint): bigint {
  const withFee = amountIn * 997n
  return (withFee * reserveOut) / (reserveIn * 1000n + withFee)
}

const impact = (paid: number, spot: number) => (spot === 0 ? 0 : Math.max(paid / spot - 1, 0))

export function quoteBuy(m: Market, usdcIn: bigint, buyFeeBps: number): Quote {
  const spot = spotPrice(m)
  if (m.kind === 'pool') {
    const out = poolOut(usdcIn, m.assetReserve, m.tokenReserve)
    return {
      out, fee: 0n, graduated: false, priceImpact: out === 0n ? 0 : impact((Number(usdcIn) / Number(out)) * 1e12, spot),
      next: { ...m, assetReserve: m.assetReserve + usdcIn, tokenReserve: m.tokenReserve - out },
    }
  }
  const fee = (usdcIn * BigInt(buyFeeBps)) / 10_000n
  const net = usdcIn - fee
  const assetReserve = m.assetReserve + net
  const tokenReserve = ceilDiv(m.k, assetReserve)
  const out = m.tokenReserve - tokenReserve
  const after: Market = { ...m, assetReserve, tokenReserve }
  const graduated = raised(after) >= m.threshold
  return {
    out, fee, graduated, priceImpact: out === 0n ? 0 : impact((Number(net) / Number(out)) * 1e12, spot),
    // Only real USDC moves to Uniswap; the virtual reserve does not, so the price drops here.
    next: graduated ? { kind: 'pool', tokenReserve, assetReserve: raised(after) } : after,
  }
}

export function quoteSell(m: Market, tokensIn: bigint): Quote {
  const spot = spotPrice(m)
  const tokenReserve = m.tokenReserve + tokensIn
  const out = m.kind === 'pool'
    ? poolOut(tokensIn, m.tokenReserve, m.assetReserve)
    : m.assetReserve - ceilDiv(m.k, tokenReserve)
  const got = tokensIn === 0n ? 0 : (Number(out) / Number(tokensIn)) * 1e12
  return {
    out, fee: 0n, graduated: false, priceImpact: spot === 0 || tokensIn === 0n ? 0 : Math.max(1 - got / spot, 0),
    next: { ...m, tokenReserve, assetReserve: m.assetReserve - out },
  }
}

/** Smallest buy, including the platform fee, that graduates the token. */
export function usdcToGraduate(m: Market, buyFeeBps: number): bigint {
  if (m.kind === 'pool') return 0n
  const need = m.threshold - raised(m)
  if (need <= 0n) return 0n
  const bps = BigInt(buyFeeBps)
  const net = (gross: bigint) => gross - (gross * bps) / 10_000n
  let gross = (need * 10_000n) / (10_000n - bps)
  while (net(gross) < need) gross++
  while (gross > 0n && net(gross - 1n) >= need) gross--
  return gross
}

/** Never 0 for a real quote, so a trade always carries some protection. */
export function minOut(out: bigint, slippageBps: number): bigint {
  const min = (out * BigInt(10_000 - slippageBps)) / 10_000n
  return min === 0n && out > 0n ? 1n : min
}
