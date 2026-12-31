'use client'

import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/controls'
import { Panel, Skeleton } from '@/components/ui/Panel'
import { requestConnect, useWalletStatus } from '@/lib/wallet/status'

const Mint = dynamic(async () => {
  const [{ MintUsdc }, { WalletContext }, { ChainGate }] = await Promise.all([import('@/components/wallet/MintUsdc'), import('@/components/wallet/WalletContext'), import('@/components/wallet/ChainGate')])
  return function Mint({ account }: { account: `0x${string}` }) { return <WalletContext><ChainGate><MintUsdc account={account} /></ChainGate></WalletContext> }
}, { ssr: false, loading: () => <Skeleton className="h-11 w-52" /> })

export function FaucetView() {
  const { state, address } = useWalletStatus()
  return (
    <Panel title="Your daily allowance" className="max-w-xl">
      {state === 'connected' && address ? <Mint account={address} />
        : state === 'unknown' ? <Skeleton className="h-11 w-52" /> : <Button onClick={requestConnect}>Connect wallet</Button>}
    </Panel>
  )
}
