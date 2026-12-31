'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { formatUnits } from 'viem'
import { Button, inputClass, Segmented } from '@/components/ui/controls'
import { formatPercent, formatPrice, formatTokens, formatUsdc } from '@/lib/format'
import { parseAmount } from '@/lib/market/amount'
import { quoteBuy, quoteSell, spotPrice, type Market, type Quote } from '@/lib/market/math'
import { cn } from '@/lib/utils'

const never = () => () => {}

export type Side = 'buy' | 'sell'
export interface TradeInput { side: Side; amount: bigint; quote: Quote }

interface Props {
  symbol: string
  market: Market
  buyFeeBps: number
  usdc: bigint
  tokens: bigint
  busy?: string | null
  minimum?: (out: bigint) => bigint
  onTrade: (t: TradeInput) => void
  children?: React.ReactNode
}

const SIDES = [{ value: 'buy', label: 'Buy' }, { value: 'sell', label: 'Sell' }] as const
const REASONS = { empty: 'Enter an amount.', invalid: 'Enter a plain number, like 250 or 1,000.50.', zero: 'Enter an amount above zero.' }

export function TradeForm({ symbol, market, buyFeeBps, usdc, tokens, busy, minimum, onTrade, children }: Props) {
  const id = useId()
  // Until scripts load, a disabled button stops the browser from submitting the form and reloading the page.
  const ready = useSyncExternalStore(never, () => true, () => false)
  const [side, setSide] = useState<Side>('buy')
  const [text, setText] = useState({ buy: '100', sell: '' })
  const buying = side === 'buy'
  const unit = buying ? 'USDC' : symbol
  const balance = buying ? usdc : tokens
  const decimals = buying ? 6 : 18

  const parsed = parseAmount(text[side], decimals)
  const quote = parsed.ok ? (buying ? quoteBuy(market, parsed.value, buyFeeBps) : quoteSell(market, parsed.value)) : null
  const problem = !buying && tokens === 0n ? `You have no ${symbol} to sell yet. Buy some first.`
    : !parsed.ok ? (parsed.reason === 'decimals' ? `Use at most ${decimals} decimal places.` : REASONS[parsed.reason])
    : parsed.value > balance ? `That is more than your ${buying ? formatUsdc(balance) : formatTokens(balance)} ${unit}.`
    : quote!.out === 0n ? 'That amount is too small to trade.' : null

  const set = (v: string) => setText(t => ({ ...t, [side]: v }))
  const quick = buying
    ? [100, 500, 1000].map(n => ({ label: n.toLocaleString('en-US'), value: String(n) }))
    : [[1n, '25%'], [2n, '50%'], [4n, 'All']].map(([q, label]) => ({ label: label as string, value: formatUnits((tokens * (q as bigint)) / 4n, 18) }))
  const out = (raw: bigint) => (buying ? `${formatTokens(raw)} ${symbol}` : `${formatUsdc(raw)} USDC`)

  return (
    <form onSubmit={e => { e.preventDefault(); if (!problem && !busy && parsed.ok) onTrade({ side, amount: parsed.value, quote: quote! }) }}>
      <Segmented label="Side" options={SIDES} value={side} onChange={setSide} />
      <div className="mt-5 mb-1.5 flex justify-between gap-3 text-sm text-muted">
        <label htmlFor={id}>{buying ? 'You pay' : 'You sell'}</label>
        <span className="tnum truncate">Balance: {buying ? formatUsdc(balance) : formatTokens(balance)} {unit}</span>
      </div>
      <div className="relative">
        <input id={id} value={text[side]} onChange={e => set(e.target.value)} inputMode="decimal" autoComplete="off" spellCheck={false}
          aria-invalid={!!problem && text[side] !== ''} aria-describedby={`${id}-note`}
          className={cn(inputClass, 'tnum min-h-14 pr-24 font-serif text-2xl')} />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex max-w-20 items-center truncate text-sm text-muted">{unit}</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {quick.map(q => (
          <Button key={q.label} variant="secondary" size="sm" className="tnum border-line" disabled={!buying && tokens === 0n} onClick={() => set(q.value)}>{q.label}</Button>
        ))}
      </div>

      <dl className="tnum mt-5 space-y-2 border-t pt-4 text-sm [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&_dd]:text-right [&_dt]:text-muted">
        <div className="text-base"><dt>You receive</dt><dd data-testid="receive" className="min-w-0 break-words">{quote && !problem ? `≈ ${out(quote.out)}` : '0'}</dd></div>
        {minimum && quote && !problem && <div><dt>At least</dt><dd>{out(minimum(quote.out))}</dd></div>}
        {buying && market.kind === 'curve' && <div><dt>Platform fee ({formatPercent(buyFeeBps / 10_000, 0)})</dt><dd>{formatUsdc(quote?.fee ?? 0n)} USDC</dd></div>}
        <div><dt>Price impact</dt><dd>{formatPercent(quote?.priceImpact ?? 0)}</dd></div>
        <div><dt>Price after</dt><dd>{formatPrice(spotPrice(quote?.next ?? market))}</dd></div>
      </dl>
      {children}
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={!ready || !!problem || !!busy}>
        <span className="truncate">{busy ?? `${buying ? 'Buy' : 'Sell'} ${symbol}`}</span>
      </Button>
      <p id={`${id}-note`} aria-live="polite" className="mt-2 min-h-5 text-sm text-muted">
        {busy ? '' : problem ?? (quote?.graduated ? 'This buy reaches the target and graduates the token. Its Uniswap pool opens below the final curve price, because the virtual reserve stays behind.' : '')}
      </p>
    </form>
  )
}
