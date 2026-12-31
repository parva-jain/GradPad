'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import { WagmiContext } from 'wagmi'
import { queryClient, wagmiConfig } from '@/lib/wagmi'

/**
 * For wallet features outside the top bar. It shares the top bar's connection and
 * uses the bare context because a second WagmiProvider would reset it on mount.
 */
export function WalletContext({ children }: { children: React.ReactNode }) {
  return (
    <WagmiContext.Provider value={wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiContext.Provider>
  )
}
