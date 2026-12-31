'use client'

import { useState } from 'react'
import { erc20Abi } from 'viem'
import { useConfig, useReadContracts } from 'wagmi'
import { getPublicClient, getWalletClient } from 'wagmi/actions'
import { base } from 'wagmi/chains'
import { inputClass, Segmented } from '@/components/ui/controls'
import { Skeleton } from '@/components/ui/Panel'
import { ChainGate } from '@/components/wallet/ChainGate'
import { MintUsdc } from '@/components/wallet/MintUsdc'
import { WalletContext } from '@/components/wallet/WalletContext'
import { ADDRESSES } from '@/lib/addresses'
import type { TokenDetail } from '@/lib/data/types'
import { formatTokens, formatUsdc } from '@/lib/format'
import { basescanTx } from '@/lib/links'
import { minOut } from '@/lib/market/math'
import { classify, executeTrade, FAILURES, type TradePhase } from '@/lib/wallet/trade'
import { TradeForm, type TradeInput } from './TradeForm'
import { usePool } from './usePool'

interface Props {
  account: `0x${string}`
  token: TokenDetail
  buyFeeBps: number
  /** The page is showing a saved snapshot, so it will not pick up this trade soon. */
  behind: boolean
  /** Re-reads the page's data and returns the block it reflects. */
  refresh: () => Promise<number | null>
}

const PHASES: Record<TradePhase | 'updating', string> = { updating: 'Updating the price…', approving: 'Approve in your wallet…', signing: 'Confirm in your wallet…', confirming: 'Confirming on Base…' }
const LIMITS = [{ value: '50', label: '0.5%' }, { value: '100', label: '1%' }, { value: '200', label: '2%' }, { value: 'custom', label: 'Custom' }] as const

function Inner({ account, token: detail, buyFeeBps, behind, refresh }: Props) {
  const { symbol } = detail
  const token = detail.id as `0x${string}`
  const { market, failed, refetch } = usePool(detail)
  const config = useConfig()
  const [phase, setPhase] = useState<TradePhase | 'updating' | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState<{ text: string; hash: string; late: boolean } | null>(null)
  const [limit, setLimit] = useState<(typeof LIMITS)[number]['value']>('100')
  const [custom, setCustom] = useState('3')

  const balances = useReadContracts({
    allowFailure: false,
    contracts: [ADDRESSES.MockUSDC, token].map(address => ({ address, abi: erc20Abi, functionName: 'balanceOf', args: [account], chainId: base.id } as const)),
    query: { refetchInterval: 20_000 },
  })
  const [usdc, tokens] = (balances.data as readonly bigint[] | undefined) ?? [0n, 0n]

  const customBps = Math.round(Number(custom) * 100)
  const customOk = Number.isFinite(customBps) && customBps >= 1 && customBps <= 1000
  const bps = limit === 'custom' ? customBps : Number(limit)
  const limitOk = limit !== 'custom' || customOk

  async function trade({ side, amount, quote }: TradeInput) {
    if (phase || !limitOk || !market) return
    setError(''); setDone(null); setPhase('signing')
    try {
      const wallet = await getWalletClient(config, { chainId: base.id })
      const r = await executeTrade({ token, market: market.kind, side, amountIn: amount, minOut: minOut(quote.out, bps), account }, { public: getPublicClient(config, { chainId: base.id })!, wallet }, setPhase)
      if (!r.ok) { setError(FAILURES[r.reason]); return }
      const text = side === 'buy' ? `Bought ${symbol} with ${formatUsdc(amount)} USDC.` : `Sold ${formatTokens(amount)} ${symbol}.`
      setDone({ text, hash: r.hash, late: behind })
      setPhase('updating')
      // Quote again only from a node that has this trade.
      const client = getPublicClient(config, { chainId: base.id })!
      for (let i = 0; i < 10 && (await client.getBlockNumber({ cacheTime: 0 }).catch(() => 0n)) <= r.block; i++) await new Promise(done => setTimeout(done, 1000))
      await Promise.all([refetch(), balances.refetch()])
      if (!behind) void follow(Number(r.block), r.hash)
    } catch (e) { setError(FAILURES[classify(e)]) } finally { setPhase(null) }
  }

  async function follow(block: number, hash: string) {
    for (let i = 0; i < 20; i++) {
      const at = await refresh()
      if (at !== null && at >= block) return
      await new Promise(r => setTimeout(r, 3000))
    }
    setDone(d => (d?.hash === hash ? { ...d, late: true } : d))
  }

  const busy = phase ? PHASES[phase] : balances.isLoading ? 'Reading balances…' : !limitOk ? 'Set a limit from 0.01% to 10%' : null
  if (!market) return failed ? <p role="alert" className="text-sm text-coral">The current price could not be read from Base. Retrying shortly.</p> : <Skeleton className="h-96" />
  return (
    <div>
      {balances.isError && <p role="alert" className="mb-4 text-sm text-coral">Your balances could not be read. Retrying shortly.</p>}
      {balances.data && usdc < 100_000_000n && <div className="mb-5"><MintUsdc account={account} size="sm" onMinted={() => void balances.refetch()} /></div>}
      <TradeForm symbol={symbol} market={market} buyFeeBps={buyFeeBps} usdc={usdc} tokens={tokens} busy={busy} minimum={limitOk ? out => minOut(out, bps) : undefined} onTrade={trade}>
        <div className="mt-4 border-t pt-4">
          <p className="mb-2 text-sm text-muted">Cancel if the price moves by more than</p>
          <Segmented label="Price movement limit" options={LIMITS} value={limit} onChange={setLimit} className="[&_label]:px-1" />
          {limit === 'custom' && <input aria-label="Custom limit, percent" inputMode="decimal" value={custom} onChange={e => setCustom(e.target.value)} aria-invalid={!customOk} className={`${inputClass} mt-2`} />}
        </div>
      </TradeForm>
      {error && <p role="alert" className="text-sm text-coral">{error}</p>}
      {done && (
        <p role="status" className="text-sm text-sage">
          {done.text} <a href={basescanTx(done.hash)} className="underline underline-offset-4">View transaction</a>
          {done.late && <span className="mt-1 block text-muted">Your trade is confirmed. The rest of this page will update once our index catches up.</span>}
        </p>
      )}
    </div>
  )
}

export default function WalletTrade(props: Props) {
  return <WalletContext><ChainGate><Inner key={props.account} {...props} /></ChainGate></WalletContext>
}
