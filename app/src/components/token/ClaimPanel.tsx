'use client'

import { useEffect, useState } from 'react'
import { base } from 'wagmi/chains'
import { Button } from '@/components/ui/controls'
import { Panel } from '@/components/ui/Panel'
import { ChainGate } from '@/components/wallet/ChainGate'
import { useSend } from '@/components/wallet/useSend'
import { WalletContext } from '@/components/wallet/WalletContext'
import type { Bucket, TokenDetail } from '@/lib/data/types'
import { formatTokens } from '@/lib/format'
import { unlockedAmount } from '@/lib/vesting'
import { claimAbi } from '@/lib/wallet/abis'
import { withMargin } from '@/lib/wallet/trade'

function Row({ bucket, token, account, refresh }: { bucket: Bucket; token: TokenDetail; account: `0x${string}`; refresh: () => void }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const [claimed, setClaimed] = useState(0n)
  const { send, busy, error } = useSend()
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 15_000)
    return () => clearInterval(t)
  }, [])
  const indexed = BigInt(bucket.totalClaimed)
  // Claims made here count at once, even before the index has them.
  const taken = claimed > indexed ? claimed : indexed
  const unlocked = unlockedAmount(bucket, BigInt(token.totalSupply), token.graduatedAt, now)
  const ready = unlocked > taken ? unlocked - taken : 0n

  async function claim() {
    const receipt = await send(async c => {
      const call = { address: token.id as `0x${string}`, abi: claimAbi, functionName: 'claimBucket', args: [BigInt(bucket.index)], account, chain: base } as const
      const { request } = await c.public.simulateContract(call)
      return c.wallet.writeContract({ ...request, gas: withMargin(await c.public.estimateContractGas(call)) })
    })
    if (receipt) { setClaimed(unlocked); refresh() }
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
      <div>
        <p>{bucket.name}</p>
        <p className="tnum text-sm text-muted">{token.graduatedAt === null ? 'Starts unlocking when the token graduates' : `${formatTokens(ready)} ready, ${formatTokens(taken)} claimed`}</p>
        {error && <p role="alert" className="text-sm text-coral">{error}</p>}
      </div>
      <Button size="sm" onClick={claim} disabled={busy || ready === 0n}>{busy ? 'Claiming…' : 'Claim'}</Button>
    </li>
  )
}

export default function ClaimPanel({ token, account, refresh }: { token: TokenDetail; account: `0x${string}`; refresh: () => void }) {
  const mine = token.buckets.filter(b => !b.isLiquidity && b.recipient === account.toLowerCase())
  return (
    <Panel title="Your allocation">
      <WalletContext><ChainGate><ul className="space-y-4">{mine.map(b => <Row key={b.index} bucket={b} token={token} account={account} refresh={refresh} />)}</ul></ChainGate></WalletContext>
    </Panel>
  )
}
