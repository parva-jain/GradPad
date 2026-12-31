'use client'

import { useState } from 'react'
import { Seal } from '@/components/brand/Seal'
import { formatTokens, formatUsdc } from '@/lib/format'
import type { useDemo } from '@/lib/market/demo'
import { TradeForm, type TradeInput } from './TradeForm'

export function DemoTrade({ symbol, buyFeeBps, demo }: { symbol: string; buyFeeBps: number; demo: ReturnType<typeof useDemo> }) {
  const { state } = demo
  const [last, setLast] = useState('')
  const graduatedHere = state.base.kind === 'curve' && state.market.kind === 'pool'

  function trade({ side, amount, quote }: TradeInput) {
    const r = side === 'buy' ? demo.buy(amount) : demo.sell(amount)
    if (!r.ok) return
    setLast(side === 'buy'
      ? `Bought ${formatTokens(quote.out)} ${symbol} for ${formatUsdc(amount)} USDC.`
      : `Sold ${formatTokens(amount)} ${symbol} for ${formatUsdc(quote.out)} USDC.`)
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-sm text-gold">Demo: no wallet needed, no real funds</p>
        {state.trades.length > 0 && (
          <button type="button" onClick={() => { demo.reset(); setLast('') }} className="min-h-6 shrink-0 text-sm text-muted underline underline-offset-4 hover:text-ink">Reset demo</button>
        )}
      </div>
      {graduatedHere && (
        <div className="mb-5 flex items-start gap-4 border-b pb-5">
          <Seal graduated size={56} className="animate-stamp" />
          <div>
            <h3 className="font-serif text-xl">Your trades graduated {symbol}</h3>
            <p className="mt-1 text-sm text-muted">
              It now trades on Uniswap. The pool opens below the final curve price, because only the USDC people paid in moves across. The curve&apos;s virtual reserve stays behind.
            </p>
          </div>
        </div>
      )}
      <TradeForm symbol={symbol} market={state.market} buyFeeBps={buyFeeBps} usdc={state.usdc} tokens={state.tokens} onTrade={trade} />
      <p role="status" className="text-sm text-sage">{last}</p>
    </div>
  )
}
