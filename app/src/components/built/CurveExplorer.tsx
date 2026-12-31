'use client'

import { useId, useState } from 'react'
import { EngravedCurve } from '@/components/brand/EngravedCurve'
import { Panel } from '@/components/ui/Panel'
import { formatPercent, formatPrice, formatTokens, formatUsdc } from '@/lib/format'
import { progress, quoteBuy, raised, spotPrice, usdcToGraduate, type Market } from '@/lib/market/math'

const FEE = 100
const FRESH: Market = { kind: 'curve', tokenReserve: 10n ** 27n, assetReserve: 1_500_000_000n, k: 15n * 10n ** 35n, virtualReserve: 1_500_000_000n, threshold: 5_000_000_000n }
const MAX = Number(usdcToGraduate(FRESH, FEE) / 1_000_000n) + 1

export function CurveExplorer() {
  const id = useId()
  const [usdc, setUsdc] = useState(1500)
  const q = quoteBuy(FRESH, BigInt(usdc) * 1_000_000n, FEE)
  const graduated = q.graduated
  return (
    <Panel title="Try the curve" action={<span className="tnum font-serif text-2xl text-gold">{formatPercent(progress(q.next))}</span>}>
      <EngravedCurve virtual={1500} target={5000} raised={Number(raised(q.next)) / 1e6} graduated={graduated} label={graduated ? 'Graduated' : `${formatPercent(progress(q.next), 0)} of the way to graduation`} />
      <label htmlFor={id} className="mt-6 flex justify-between gap-4"><span className="text-muted">First buy on a new token</span><span className="tnum">{usdc.toLocaleString('en-US')} USDC</span></label>
      <input id={id} type="range" min={1} max={MAX} value={usdc} onChange={e => setUsdc(Number(e.target.value))} className="mt-3 h-6 w-full accent-gold" />
      <dl data-testid="explorer" className="tnum mt-5 grid gap-x-8 gap-y-3 border-t pt-5 sm:grid-cols-2 [&>div]:flex [&>div]:justify-between [&_dt]:text-muted">
        <div><dt>Tokens received</dt><dd>{formatTokens(q.out)}</dd></div>
        <div><dt>Fee (1%)</dt><dd>{formatUsdc(q.fee)} USDC</dd></div>
        <div><dt>Price before</dt><dd>{formatPrice(spotPrice(FRESH))}</dd></div>
        <div><dt>{graduated ? 'Uniswap opening price' : 'Price after'}</dt><dd>{formatPrice(spotPrice(q.next))}</dd></div>
      </dl>
    </Panel>
  )
}
