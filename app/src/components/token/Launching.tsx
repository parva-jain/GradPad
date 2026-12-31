'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { basescan } from '@/lib/links'

/** Shown while a new token is on-chain but not indexed yet. */
export function Launching({ address }: { address: string }) {
  const router = useRouter()
  const [tries, setTries] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => { router.refresh(); setTries(n => n + 1) }, 4000)
    return () => clearTimeout(t)
  }, [router, tries])
  return (
    <div className="shell flex flex-col items-start gap-4 py-24" role="status">
      <h1 className="font-serif text-5xl">Your token is live</h1>
      <p className="text-muted">{tries < 20 ? 'Your token is live. Indexing usually takes under a minute.' : 'Our index is running behind. Your token is safe on-chain and will appear here once it catches up.'}</p>
      <a href={basescan(address)} className="underline underline-offset-4 hover:text-gold">View it on Basescan</a>
    </div>
  )
}
