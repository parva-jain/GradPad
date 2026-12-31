import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { QueryClient } from '@tanstack/react-query'
import { base } from 'wagmi/chains'

// Shared by every wallet component on the page, so they all see one connection.
export const wagmiConfig = getDefaultConfig({
  appName: 'GradPad',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'gradpad',
  chains: [base],
  ssr: true,
})
export const queryClient = new QueryClient()
