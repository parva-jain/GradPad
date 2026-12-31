'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/controls'
import { Panel } from '@/components/ui/Panel'
import { agentFor } from '@/lib/agents'
import type { Trade } from '@/lib/data/types'
import { formatCompact, formatDate, formatPrice, formatUsd, shortAddress } from '@/lib/format'
import { basescan } from '@/lib/links'
import { cn } from '@/lib/utils'

const PER_PAGE = 25

export function Trader({ address }: { address: string }) {
  if (address === 'demo') return <>You, demo</>
  const agent = agentFor(address)
  return (
    <>
      <a href={basescan(address)} className="underline decoration-line-strong underline-offset-4 hover:text-gold">{agent ?? shortAddress(address)}</a>
      {agent && <span className="ml-2 rounded-md border px-1.5 py-0.5 text-xs text-muted">AI</span>}
    </>
  )
}

/** `trades` runs oldest to newest. */
export function TradesPanel({ trades, total }: { trades: Trade[]; total: number }) {
  const [page, setPage] = useState(0)
  const pages = Math.max(Math.ceil(trades.length / PER_PAGE), 1)
  const at = Math.min(page, pages - 1)
  const rows = [...trades].reverse().slice(at * PER_PAGE, (at + 1) * PER_PAGE)

  return (
    <Panel title="Trades">
      {rows.length === 0 ? <p className="text-muted">No trades yet.</p> : (
        <table className="tnum w-full text-left text-sm sm:text-base">
          <thead className="text-sm text-muted">
            <tr className="[&>th]:pb-3 [&>th]:font-normal">
              <th>Trader</th><th>Side</th><th className="text-right">USDC</th>
              <th className="text-right max-sm:hidden">Tokens</th><th className="text-right max-sm:hidden">Price</th><th className="text-right max-md:hidden">Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(t => (
              <tr key={t.id} className={cn('border-t [&>td]:py-2.5', t.trader === 'demo' && 'bg-raised')}>
                <td><Trader address={t.trader} /></td>
                <td className={t.isBuy ? 'text-sage' : 'text-coral'}>{t.isBuy ? 'Buy' : 'Sell'}</td>
                <td className="text-right">{formatUsd(t.usdc)}</td>
                <td className="text-right max-sm:hidden">{formatCompact(t.tokens)}</td>
                <td className="text-right max-sm:hidden">{formatPrice(t.price)}</td>
                <td className="text-right text-muted max-md:hidden">{formatDate(t.timestamp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pages > 1 && (
        <div className="mt-5 flex items-center justify-between gap-4 text-sm text-muted">
          <span>Page {at + 1} of {pages}{total > trades.length ? `, newest ${trades.length} of ${total}` : ''}</span>
          <span className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={at === 0} onClick={() => setPage(at - 1)}>Newer</Button>
            <Button size="sm" variant="secondary" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Older</Button>
          </span>
        </div>
      )}
    </Panel>
  )
}
