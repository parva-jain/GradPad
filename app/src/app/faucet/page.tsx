import type { Metadata } from 'next'
import { FaucetView } from '@/components/profile/FaucetView'

export const metadata: Metadata = { title: 'Test USDC' }

export default function FaucetPage() {
  return (
    <div className="shell py-10 sm:py-14">
      <h1 className="font-serif text-5xl">Test USDC</h1>
      <p className="mt-3 mb-9 max-w-xl text-lg text-muted">GradPad trades with its own test USDC, which has no value. Each wallet can mint 1,000 a day and pays only the network fee.</p>
      <FaucetView />
    </div>
  )
}
