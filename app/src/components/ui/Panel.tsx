import { cn } from '@/lib/utils'

export function Panel({ title, action, className, children }: { title?: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn('min-w-0 rounded-lg border bg-panel p-5 sm:p-6', className)}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {title && <h2 className="font-serif text-2xl italic leading-tight">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-serif italic text-muted">{label}</dt>
      <dd className="tnum mt-1 truncate font-serif text-2xl">{value}</dd>
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 py-4">
      <h3 className="font-serif text-xl">{title}</h3>
      <p className="max-w-prose text-muted">{body}</p>
      {action}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-raised', className)} aria-hidden="true" />
}
