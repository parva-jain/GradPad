'use client'

import { Button } from '@/components/ui/controls'

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="shell flex flex-col items-start gap-5 py-24">
      <h1 className="font-serif text-5xl">This page did not load</h1>
      <p className="text-muted">Something failed on our side. Trying again usually works.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  )
}
