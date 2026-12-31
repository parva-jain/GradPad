'use client'

import { useRouter } from 'next/navigation'
import { encodePacked, keccak256, parseEventLogs } from 'viem'
import { base } from 'wagmi/chains'
import { Button } from '@/components/ui/controls'
import { ChainGate } from '@/components/wallet/ChainGate'
import { useSend } from '@/components/wallet/useSend'
import { WalletContext } from '@/components/wallet/WalletContext'
import { ADDRESSES } from '@/lib/addresses'
import { launchArgs, type LaunchForm } from '@/lib/create'
import { launchAbi } from '@/lib/wallet/abis'
import { withMargin } from '@/lib/wallet/trade'

function Inner({ form, account, check }: { form: LaunchForm; account: `0x${string}`; check: () => boolean }) {
  const router = useRouter()
  const { send, busy, error } = useSend()
  async function launch() {
    if (!check()) return
    const salt = keccak256(encodePacked(['address', 'string', 'uint256'], [account, form.name, BigInt(Date.now())]))
    const receipt = await send(async c => {
      const call = { address: ADDRESSES.GradPadFactory, abi: launchAbi, functionName: 'createGPToken', args: launchArgs(form, salt), account, chain: base } as const
      const { request } = await c.public.simulateContract(call)
      return c.wallet.writeContract({ ...request, gas: withMargin(await c.public.estimateContractGas(call)) })
    })
    const event = receipt && parseEventLogs({ abi: launchAbi, logs: receipt.logs, eventName: 'GPTokenCreated' })[0]
    if (event) router.push(`/token/${event.args.token.toLowerCase()}?launched=${receipt.blockNumber}`)
  }
  return (
    <div>
      <Button size="lg" onClick={launch} disabled={busy}>{busy ? 'Launching, check your wallet…' : 'Launch token'}</Button>
      {error && <p role="alert" className="mt-2 text-sm text-coral">{error}</p>}
    </div>
  )
}

export default function LaunchButton(props: React.ComponentProps<typeof Inner>) {
  return <WalletContext><ChainGate><Inner {...props} /></ChainGate></WalletContext>
}
