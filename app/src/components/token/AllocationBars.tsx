import type { Bucket } from '@/lib/data/types'
import { formatDuration, formatPercent } from '@/lib/format'

type Item = Pick<Bucket, 'name' | 'basisPoints' | 'cliff' | 'vestingDuration' | 'isLiquidity'>

export function describeUnlock(b: Item): string {
  if (b.isLiquidity) return 'Sold on the curve, then moved to Uniswap'
  if (b.cliff === 0 && b.vestingDuration === 0) return 'Unlocks at graduation'
  const vest = b.vestingDuration === 0 ? 'then unlocks at once' : `then unlocks over ${formatDuration(b.vestingDuration)}`
  return b.cliff === 0 ? `Unlocks over ${formatDuration(b.vestingDuration)} from graduation` : `Locked ${formatDuration(b.cliff)} after graduation, ${vest}`
}

export function AllocationBars({ buckets }: { buckets: Item[] }) {
  return (
    <ul className="space-y-5">
      {buckets.map((b, i) => (
        <li key={i}>
          <div className="flex justify-between gap-4">
            <span className="min-w-0 truncate">{b.name || 'Unnamed'}</span>
            <span className="tnum">{formatPercent(b.basisPoints / 10_000, b.basisPoints % 100 ? 2 : 0)}</span>
          </div>
          <div className="mt-2 h-1.5 bg-raised"><div className="h-full rounded-r-sm bg-gold transition-[width] duration-300" style={{ width: `${Math.min(b.basisPoints / 100, 100)}%` }} /></div>
          <p className="mt-2 text-sm text-muted">{describeUnlock(b)}</p>
        </li>
      ))}
    </ul>
  )
}
