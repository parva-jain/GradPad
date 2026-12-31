import Link from 'next/link'
import { Emblem } from '@/components/brand/Emblem'
import { Seal } from '@/components/brand/Seal'
import type { TokenSummary } from '@/lib/data/types'
import { displayName, formatPercent, formatPrice, formatUsd } from '@/lib/format'
import { marketOf, progress, spotPrice } from '@/lib/market/math'

function Sparkline({ values }: { values: number[] }) {
  const [min, max] = [Math.min(...values), Math.max(...values)]
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * 100).toFixed(1)} ${(30 - ((v - min) / (max - min || 1)) * 28).toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-10 w-full overflow-visible text-gold" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function TokenCard({ token }: { token: TokenSummary }) {
  const market = marketOf(token)
  const share = progress(market)
  const name = displayName(token)
  return (
    <Link href={`/token/${token.id}`} data-symbol={token.symbol}
      className="flex min-w-0 flex-col rounded-lg border bg-panel p-5 transition-colors hover:border-gold">
      <div className="flex items-center gap-3.5">
        <Emblem address={token.id} size={48} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-serif text-xl"><bdi>{name}</bdi></h3>
          <p className="truncate text-sm text-muted"><bdi>{token.symbol}</bdi></p>
        </div>
        {!token.bondingPhase && <Seal graduated size={44} />}
      </div>
      <div className="my-5 flex h-10 items-center">
        {token.sparkline.length > 1 ? <Sparkline values={token.sparkline} /> : <p className="text-sm text-muted">{token.tradeCount === 0 ? 'No trades yet' : 'One trade so far'}</p>}
      </div>
      <dl className="tnum mt-auto grid grid-cols-[1.7fr_1.2fr_auto] gap-3 text-sm [&_dt]:text-muted">
        <div><dt>Price</dt><dd>{formatPrice(spotPrice(market))}</dd></div>
        <div><dt>Volume</dt><dd>{formatUsd(token.totalVolume)}</dd></div>
        <div><dt>Trades</dt><dd>{token.tradeCount}</dd></div>
      </dl>
      <div className="mt-4 h-1 bg-raised"><div className={token.bondingPhase ? 'h-full bg-gold' : 'h-full bg-sage'} style={{ width: `${share * 100}%` }} /></div>
      <p className="tnum mt-2 text-sm text-muted">{token.bondingPhase ? `${formatPercent(share, 0)} of target raised` : 'Graduated'}</p>
    </Link>
  )
}
