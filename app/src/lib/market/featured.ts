import type { TokenSummary } from '../data/types'
import { marketOf, progress } from './math'

/** The token nearest graduation, if one is at least half way. */
export function pickFeatured(tokens: TokenSummary[]): string | null {
  const best = tokens.filter(t => t.bondingPhase)
    .map(t => ({ id: t.id, p: progress(marketOf(t)) }))
    .sort((a, b) => b.p - a.p)[0]
  return best && best.p >= 0.5 ? best.id : null
}
