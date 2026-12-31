import Link from 'next/link'
import { Wordmark } from '@/components/brand/Wordmark'
import { WalletSlot } from '@/components/wallet/WalletSlot'
import { DesktopLinks } from './NavLinks'

export function TopBar() {
  return (
    <header className="border-b">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="GradPad home" className="py-2"><Wordmark /></Link>
        <DesktopLinks />
        <WalletSlot />
      </div>
    </header>
  )
}
