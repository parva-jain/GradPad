import type { DataSource } from '@/lib/data/types'
import { formatDate } from '@/lib/format'

/** Says so whenever the numbers on screen are not live. */
export function SourceNote({ source, asOf }: { source: DataSource; asOf: number }) {
  if (source === 'live') return null
  const time = new Date(asOf * 1000).toISOString().slice(11, 16)
  return (
    <p className="text-sm text-muted">
      {source === 'snapshot' ? `Snapshot from ${formatDate(asOf)}` : `Last updated ${formatDate(asOf)}, ${time} UTC`}
    </p>
  )
}
