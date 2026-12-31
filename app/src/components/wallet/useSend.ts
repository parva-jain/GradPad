'use client'

import { useState } from 'react'
import type { TransactionReceipt } from 'viem'
import { useConfig } from 'wagmi'
import { getPublicClient, getWalletClient } from 'wagmi/actions'
import { base } from 'wagmi/chains'
import { classify, confirm, FAILURES } from '@/lib/wallet/trade'

type Send = (c: { public: NonNullable<ReturnType<typeof getPublicClient>>; wallet: Awaited<ReturnType<typeof getWalletClient>> }) => Promise<`0x${string}`>

/** For simple one-signature actions: mint, claim and launch. */
export function useSend() {
  const config = useConfig()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send(action: Send): Promise<TransactionReceipt | null> {
    if (busy) return null
    setBusy(true)
    setError('')
    try {
      const wallet = await getWalletClient(config, { chainId: base.id })
      const client = getPublicClient(config, { chainId: base.id })!
      const receipt = await confirm(client, await action({ public: client, wallet }))
      if (receipt.status !== 'success') throw new Error('reverted')
      return receipt
    } catch (e) {
      const reason = classify(e)
      setError(reason === 'rejected' ? 'You declined the request in your wallet.'
        : reason === 'cancelled' ? 'You cancelled the transaction in your wallet.'
        : reason === 'balance' || reason === 'network' ? FAILURES[reason].replace('trade', 'action') : 'That did not go through. Please try again.')
      return null
    } finally { setBusy(false) }
  }
  return { send, busy, error }
}
