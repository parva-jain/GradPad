'use client'

import dynamic from 'next/dynamic'
import { Panel, Skeleton } from '@/components/ui/Panel'
import type { DataSource, TokenDetail } from '@/lib/data/types'
import type { useDemo } from '@/lib/market/demo'
import type { Market } from '@/lib/market/math'
import { requestConnect, useWalletStatus } from '@/lib/wallet/status'
import { DemoTrade } from './DemoTrade'

const Loading = () => <Skeleton className="h-96" />
const WalletTrade = dynamic(() => import('./WalletTrade'), { ssr: false, loading: Loading })

interface Props {
  token: TokenDetail
  live: Market
  buyFeeBps: number
  source: DataSource
  demo: ReturnType<typeof useDemo>
  refresh: () => Promise<number | null>
}

export function TradePanel({ token, live, buyFeeBps, source, demo, refresh }: Props) {
  const { state, address } = useWalletStatus()
  const paused = source === 'snapshot'
  const demoTrade = <DemoTrade symbol={token.symbol} buyFeeBps={buyFeeBps} demo={demo} />

  if (state === 'unknown') return <Panel title="Trade"><Loading /></Panel>
  if (state === 'connected' && address) {
    return (
      <Panel title="Trade">
        {paused ? <><p className="mb-5 border-b pb-5 text-sm text-muted">Live data is unavailable, so real trading is paused. The demo still works.</p>{demoTrade}</>
          : <WalletTrade account={address} token={token.id as `0x${string}`} symbol={token.symbol} market={live} buyFeeBps={buyFeeBps} refresh={refresh} />}
      </Panel>
    )
  }
  return (
    <Panel title="Trade">
      {demoTrade}
      {!paused && (
        <p className="mt-4 border-t pt-4 text-sm text-muted">
          Have a wallet on Base? <button type="button" onClick={requestConnect} className="min-h-6 text-ink underline underline-offset-4 hover:text-gold">Connect it</button> to trade on-chain with free test USDC.
        </p>
      )}
    </Panel>
  )
}
