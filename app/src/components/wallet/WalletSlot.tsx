'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { Button } from '@/components/ui/controls'
import { requestConnect, useConnectRequested, useWalletStatus } from '@/lib/wallet/status'

const load = () => import('./ConnectControl')
const ConnectControl = dynamic(load, { ssr: false, loading: () => <Button size="sm" disabled>Loading wallet…</Button> })

/** Wallet code is large and most visitors never need it, so it loads on request or for returning wallets. */
export function WalletSlot() {
  const requested = useConnectRequested()
  const { state } = useWalletStatus()
  const [mounted, setMounted] = useState(false)
  if (!mounted && (requested || state !== 'disconnected')) setMounted(true)
  if (mounted) return <ConnectControl />
  return <Button size="sm" onClick={requestConnect} onPointerEnter={() => void load()} onFocus={() => void load()}>Connect wallet</Button>
}
