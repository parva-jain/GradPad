'use client'

import dynamic from 'next/dynamic'
import { useCallback, useMemo } from 'react'
import { Emblem } from '@/components/brand/Emblem'
import { EngravedCurve } from '@/components/brand/EngravedCurve'
import { SourceNote } from '@/components/layout/SourceNote'
import { Panel, Stat } from '@/components/ui/Panel'
import { ADDRESSES } from '@/lib/addresses'
import type { DataResult, TokenPage } from '@/lib/data/types'
import { useLive } from '@/lib/data/useLive'
import { displayName, formatDate, formatPercent, formatPrice, formatUsd, formatUsdc, shortAddress } from '@/lib/format'
import { basescan } from '@/lib/links'
import { useDemo } from '@/lib/market/demo'
import { marketOf, progress, raised, spotPrice, usdcToGraduate } from '@/lib/market/math'
import { useWalletStatus } from '@/lib/wallet/status'
import { AllocationBars } from './AllocationBars'
import { PriceChart } from './PriceChart'
import { TradePanel } from './TradePanel'
import { Trader, TradesPanel } from './TradesPanel'

const ClaimPanel = dynamic(() => import('./ClaimPanel'), { ssr: false })

export function TokenView({ initial, snapshot }: { initial: DataResult<TokenPage>; snapshot: boolean }) {
  const { result, refresh } = useLive(`/api/tokens/${initial.data.token.id}${snapshot ? '?snapshot=1' : ''}`, initial, snapshot)
  const { token, buyFeeBps } = result.data
  const live = useMemo(() => marketOf(token), [token])
  const demo = useDemo(token.id, live, buyFeeBps)

  const wallet = useWalletStatus()
  const refreshBlock = useCallback(async () => (await refresh())?.block ?? null, [refresh])

  // Demo trades stay out of the numbers while someone is trading for real.
  const real = wallet.state === 'connected' && result.source !== 'snapshot'
  const demoTrades = real ? [] : demo.state.trades
  const owns = real && token.buckets.some(b => !b.isLiquidity && b.recipient === wallet.address?.toLowerCase())
  const market = demoTrades.length > 0 ? demo.state.market : live
  const trades = [...token.chart, ...demoTrades]
  const price = spotPrice(market)
  const virtual = Number(token.virtualReserve) / 1e6
  const target = Number(token.graduationThreshold) / 1e6
  const openPrice = (Number(token.virtualReserve) ** 2 / Number(token.curveK)) * 1e12
  const graduated = market.kind === 'pool'
  const name = displayName(token)
  const share = progress(market)
  const volume = token.totalVolume + demoTrades.reduce((s, t) => s + t.usdc, 0)

  const contracts = [
    ['Token', token.id], ['Bonding curve pair', token.bcPair], ...(token.uniswapPair ? [['Uniswap V2 pair', token.uniswapPair]] : []), ['Factory', ADDRESSES.GradPadFactory],
  ]

  return (
    <div className="shell py-8 sm:py-12">
      <header className="mb-8 flex items-center gap-4 sm:gap-6">
        <Emblem address={token.id} size={76} />
        <div className="min-w-0">
          <h1 title={name} className="line-clamp-2 font-serif text-4xl leading-tight break-words sm:text-5xl"><bdi>{name}</bdi></h1>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-muted">
            <bdi className="max-w-40 truncate text-ink">{token.symbol}</bdi>
            <span>Launched {formatDate(token.createdAt)}</span>
            <span>Creator: <Trader address={token.creator} /></span>
          </p>
          <SourceNote source={result.source} asOf={result.asOf} />
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_23.5rem]">
        <Panel title="Price">
          <p data-testid="price" className="tnum -mt-2 mb-3 font-serif text-5xl">{formatPrice(price)}</p>
          <PriceChart openPrice={openPrice} trades={trades} demoCount={demoTrades.length} />
        </Panel>

        <div className="min-w-0 lg:col-start-2 lg:row-span-7 lg:row-start-1">
          <div className="lg:sticky lg:top-5"><TradePanel token={token} live={live} buyFeeBps={buyFeeBps} source={result.source} demo={demo} refresh={refreshBlock} /></div>
        </div>

        <Panel title={graduated ? 'Graduated' : 'Path to graduation'}
          action={<span data-testid="progress" className="tnum font-serif text-2xl text-gold">{formatPercent(share)}</span>}>
          <EngravedCurve virtual={virtual} target={target} raised={Number(raised(market)) / 1e6} graduated={graduated}
            label={graduated ? 'This token has graduated to Uniswap V2' : `${formatPercent(share, 0)} of the way to graduation`} />
          <p className="mt-4 text-muted">
            {!graduated ? `${formatUsdc(raised(market))} of ${formatUsdc(BigInt(token.graduationThreshold))} USDC raised. A buy of ${formatUsdc(usdcToGraduate(market, buyFeeBps) + 9999n)} USDC would graduate it now.`
              : live.kind === 'pool' ? `Graduated${token.graduatedAt ? ` on ${formatDate(token.graduatedAt)}` : ''}. It trades on Uniswap V2, and its launch liquidity is locked for good.`
              : 'Your demo trades reached the target. On-chain, this would open a Uniswap V2 pool and burn the LP tokens.'}
          </p>
        </Panel>

        <Panel>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
            <Stat label="Value of supply" value={formatUsd(price * (Number(token.totalSupply) / 1e18))} />
            <Stat label="Volume" value={formatUsd(volume)} />
            <Stat label="Trades" value={(token.tradeCount + demoTrades.length).toLocaleString('en-US')} />
            <Stat label="Target" value={formatUsd(target)} />
          </dl>
        </Panel>

        <TradesPanel trades={trades} total={token.tradeCount + demoTrades.length} />

        {owns && <ClaimPanel token={token} account={wallet.address!} refresh={() => void refresh()} />}

        <Panel title="Allocation"><AllocationBars buckets={token.buckets} /></Panel>

        <Panel title="Contracts">
          <dl className="space-y-3">
            {contracts.map(([label, address]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted">{label}</dt>
                <dd><a href={basescan(address)} className="tnum underline decoration-line-strong underline-offset-4 hover:text-gold">{shortAddress(address)}</a></dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  )
}
