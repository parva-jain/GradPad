'use client'

import { useState } from 'react'
import { SourceNote } from '@/components/layout/SourceNote'
import { Segmented } from '@/components/ui/controls'
import type { DataResult, TokenList, TokenSummary } from '@/lib/data/types'
import { useLive } from '@/lib/data/useLive'
import { TokenCard } from './TokenCard'

const SORTS = [{ value: 'newest', label: 'Newest' }, { value: 'volume', label: 'Volume' }, { value: 'trades', label: 'Trades' }] as const
type Sort = (typeof SORTS)[number]['value']
const ORDER: Record<Sort, (a: TokenSummary, b: TokenSummary) => number> = {
  newest: (a, b) => b.createdAt - a.createdAt,
  volume: (a, b) => b.totalVolume - a.totalVolume,
  trades: (a, b) => b.tradeCount - a.tradeCount,
}

export function TokenGrid({ initial }: { initial: DataResult<TokenList> }) {
  const { result } = useLive('/api/tokens', initial)
  const [sort, setSort] = useState<Sort>('newest')
  const tokens = [...result.data.tokens].sort(ORDER[sort])
  return (
    <section aria-labelledby="tokens" className="shell pt-20">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="tokens" className="font-serif text-4xl">{tokens.length} tokens launched</h2>
          <SourceNote source={result.source} asOf={result.asOf} />
        </div>
        <Segmented label="Sort tokens" options={SORTS} value={sort} onChange={setSort} />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-5">
        {tokens.map(t => <TokenCard key={t.id} token={t} />)}
      </div>
    </section>
  )
}
