'use client'

import { useReadContract } from 'wagmi'
import { base } from 'wagmi/chains'
import { Button } from '@/components/ui/controls'
import { ADDRESSES } from '@/lib/addresses'
import { formatUsdc } from '@/lib/format'
import { mockUsdcAbi } from '@/lib/wallet/abis'
import { useSend } from './useSend'

const DAILY = 1_000_000_000n

export function MintUsdc({ account, onMinted, size = 'md' }: { account: `0x${string}`; onMinted?: () => void; size?: 'sm' | 'md' }) {
  const minted = useReadContract({ address: ADDRESSES.MockUSDC, abi: mockUsdcAbi, functionName: 'mintedToday', args: [account], chainId: base.id })
  const { send, busy, error } = useSend()
  const left = minted.data === undefined ? null : minted.data >= DAILY ? 0n : DAILY - minted.data

  async function mint() {
    if (!left) return
    const receipt = await send(c => c.wallet.writeContract({ address: ADDRESSES.MockUSDC, abi: mockUsdcAbi, functionName: 'mint', args: [left], account, chain: base }))
    if (receipt) { void minted.refetch(); onMinted?.() }
  }

  if (minted.isError) return <p className="text-sm text-muted">Your daily allowance could not be read. <button type="button" className="underline" onClick={() => void minted.refetch()}>Try again</button></p>
  return (
    <div>
      <Button variant="secondary" size={size} onClick={mint} disabled={!left || busy}>
        {busy ? 'Minting…' : left === null ? 'Checking allowance…' : left === 0n ? 'Daily limit reached' : `Get ${formatUsdc(left)} test USDC`}
      </Button>
      {left === 0n && <p className="mt-2 text-sm text-muted">You can mint 1,000 a day. The limit resets at midnight UTC.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-coral">{error}</p>}
    </div>
  )
}
