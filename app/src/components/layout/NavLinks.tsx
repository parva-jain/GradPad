'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useWalletStatus } from '@/lib/wallet/status'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/', label: 'Discover' },
  { href: '/create', label: 'Create' },
  { href: '/how-its-built', label: "How it's built" },
]

function useCurrent() {
  const path = usePathname()
  return (href: string) => (href === '/' ? path === '/' || path.startsWith('/token') : path.startsWith(href))
}

export function DesktopLinks() {
  const current = useCurrent()
  return (
    <nav aria-label="Main" className="flex gap-7 max-md:hidden">
      {LINKS.map(l => (
        <Link key={l.href} href={l.href} aria-current={current(l.href) ? 'page' : undefined}
          className="border-b border-transparent py-1 text-muted transition-colors hover:text-ink aria-[current]:border-gold aria-[current]:text-ink">
          {l.label}
        </Link>
      ))}
    </nav>
  )
}

export function TabBar() {
  const current = useCurrent()
  const connected = useWalletStatus().state === 'connected'
  const links = connected ? [...LINKS, { href: '/profile', label: 'Profile' }] : LINKS
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
      {links.map(l => (
        <Link key={l.href} href={l.href} aria-current={current(l.href) ? 'page' : undefined}
          className={cn('flex min-h-14 flex-1 items-center justify-center border-t-2 border-transparent px-1 text-center text-sm text-muted aria-[current]:border-gold aria-[current]:text-ink')}>
          {l.label}
        </Link>
      ))}
    </nav>
  )
}
