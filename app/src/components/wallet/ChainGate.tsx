'use client'

import { useAccount, useSwitchChain } from 'wagmi'
import { base } from 'wagmi/chains'
import { Button } from '@/components/ui/controls'

export function ChainGate({ children }: { children: React.ReactNode }) {
  const { chainId } = useAccount()
  const { switchChain, isPending, error } = useSwitchChain()
  if (chainId === base.id) return children
  return (
    <div className="space-y-4">
      <p className="text-muted">Your wallet is on another network. GradPad runs on Base.</p>
      <Button onClick={() => switchChain({ chainId: base.id })} disabled={isPending}>{isPending ? 'Check your wallet…' : 'Switch to Base'}</Button>
      {error && <p role="alert" className="text-sm text-coral">The switch did not go through. Choose Base in your wallet instead.</p>}
    </div>
  )
}
