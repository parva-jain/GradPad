'use client'

import '@rainbow-me/rainbowkit/styles.css'
import { darkTheme, RainbowKitProvider, useAccountModal, useConnectModal } from '@rainbow-me/rainbowkit'
import { QueryClientProvider } from '@tanstack/react-query'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { useAccount, WagmiProvider } from 'wagmi'
import { Button } from '@/components/ui/controls'
import { shortAddress } from '@/lib/format'
import { queryClient, wagmiConfig } from '@/lib/wagmi'
import { hasConnectedBefore, registerModal, setWalletStatus } from '@/lib/wallet/status'

const base = darkTheme({ accentColor: '#e3b95b', accentColorForeground: '#100f0d', borderRadius: 'small', overlayBlur: 'none' })
const theme = {
  ...base,
  colors: { ...base.colors, modalBackground: '#070706', modalBorder: 'rgba(244,236,216,0.1)', modalText: '#f9f3e3', modalTextSecondary: '#a8a294' },
  fonts: { body: 'var(--font-hanken), system-ui, sans-serif' },
}

function Inner() {
  const { address, status } = useAccount()
  const { openConnectModal } = useConnectModal()
  const { openAccountModal } = useAccountModal()
  const attempted = useRef(false)

  useEffect(() => {
    if (status === 'connected') { attempted.current = true; setWalletStatus({ state: 'connected', address }); return }
    if (status !== 'disconnected') { attempted.current = true; return }
    // A returning wallet reads as disconnected for a moment before it reconnects.
    if (attempted.current || !hasConnectedBefore()) { setWalletStatus({ state: 'disconnected' }); return }
    const t = setTimeout(() => setWalletStatus({ state: 'disconnected' }), 3000)
    return () => clearTimeout(t)
  }, [status, address])

  useEffect(() => {
    if (openConnectModal) registerModal(openConnectModal)
    return () => registerModal(null)
  }, [openConnectModal])

  if (status === 'connected' && address) {
    return (
      <div className="flex items-center gap-4 text-sm">
        <Link href="/profile" className="py-1 text-muted hover:text-ink max-md:hidden">Profile</Link>
        <Link href="/faucet" className="py-1 text-muted hover:text-ink max-md:hidden">Test USDC</Link>
        <Button size="sm" variant="secondary" onClick={openAccountModal}><span className="sr-only">Wallet </span>{shortAddress(address)}</Button>
      </div>
    )
  }
  return <Button size="sm" onClick={openConnectModal} disabled={!openConnectModal}>Connect wallet</Button>
}

export default function ConnectControl() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={theme}><Inner /></RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
