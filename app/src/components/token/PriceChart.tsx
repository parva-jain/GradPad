'use client'

import { useState } from 'react'
import type { Trade } from '@/lib/data/types'
import { formatDate, formatPrice, formatUsd } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Props { openPrice: number; trades: Trade[]; demoCount: number }

const H = 240

/** One step per trade. A time axis would squash bursts of trading into a single spike. */
export function PriceChart({ openPrice, trades, demoCount }: Props) {
  const [pointer, setHover] = useState<number | null>(null)
  if (trades.length === 0) {
    return <p className="border-t py-10 text-muted">No trades yet. The first buy sets this chart moving, and it opens at {formatPrice(openPrice)}.</p>
  }
  const points = [{ price: openPrice, trade: null as Trade | null }, ...trades.map(t => ({ price: t.spotPriceAfter, trade: t as Trade | null }))]
  const max = Math.max(...points.map(p => p.price)) * 1.06
  const last = points.length - 1
  // The chart can shrink under a resting pointer when the demo is reset.
  const hover = pointer === null ? null : Math.min(pointer, last)
  const x = (i: number) => (i / last) * 100
  const y = (p: number) => (1 - p / max) * 100
  const path = (from: number, to: number) =>
    points.slice(from, to + 1).map((p, i) => `${i ? 'L' : 'M'}${x(from + i).toFixed(2)} ${y(p.price).toFixed(2)}`).join('')
  const live = last - demoCount
  const graduation = points.findIndex(p => p.trade?.phase === 'uniswap')
  const shown = points[hover ?? last]
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setHover(Math.min(Math.max(Math.round(((e.clientX - box.left) / box.width) * last), 0), last))
  }

  return (
    <div>
      <p className="tnum min-h-6 text-sm text-muted">
        {hover === null ? `${trades.length} trade${trades.length === 1 ? '' : 's'} since launch`
          : shown.trade ? `${formatPrice(shown.price)} after ${shown.trade.trader === 'demo' ? 'your demo' : 'a'} ${formatUsd(shown.trade.usdc)} ${shown.trade.isBuy ? 'buy' : 'sell'}, ${formatDate(shown.trade.timestamp)}`
          : `${formatPrice(shown.price)} at launch`}
      </p>
      <div className="mt-3 flex gap-3">
        <div className="relative min-w-0 flex-1 touch-pan-y" style={{ height: H }} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-gold" role="img"
            aria-label={`Price from ${formatPrice(openPrice)} at launch to ${formatPrice(points[last].price)} after ${trades.length} trades`}>
            {[0, 50, 100].map(g => <line key={g} x1={0} x2={100} y1={g} y2={g} className="stroke-line" vectorEffect="non-scaling-stroke" />)}
            {graduation > 0 && <line x1={x(graduation - 1)} x2={x(graduation - 1)} y1={0} y2={100} className="stroke-sage" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />}
            <path d={`${path(0, last)}L100 100L0 100Z`} fill="currentColor" opacity={0.07} />
            <path d={path(0, live)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {demoCount > 0 && <path d={path(live, last)} fill="none" className="stroke-ink" strokeWidth={2} strokeLinejoin="round" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={100} className="stroke-line-strong" vectorEffect="non-scaling-stroke" />}
          </svg>
          <span className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-ink ring-2 ring-panel" style={{ left: `${x(hover ?? last)}%`, top: `${y(shown.price)}%` }} />
          {demoCount > 0 && <span className={cn('pointer-events-none absolute right-0 text-sm', points[last].price < points[last - 1].price ? 'translate-y-3' : '-translate-y-8')} style={{ top: `${y(points[last].price)}%` }}>Your trade</span>}
        </div>
        <div className="tnum relative w-20 shrink-0 text-xs text-muted" aria-hidden="true">
          <span className="absolute top-0 -translate-y-1/2">{formatPrice(max)}</span>
          <span className="absolute top-1/2 -translate-y-1/2">{formatPrice(max / 2)}</span>
          <span className="absolute top-full -translate-y-1/2">$0</span>
        </div>
      </div>
      <div className="mt-3 flex justify-between gap-4 pr-23 text-xs text-muted">
        <span>Launch</span>
        {graduation > 0 && <span className="text-sage">Dashed line: graduated</span>}
        <span>Latest trade</span>
      </div>
    </div>
  )
}
