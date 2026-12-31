import { useId } from 'react'
import { curveHeight, engravedPaths } from '@/lib/art/curve'
import { cn } from '@/lib/utils'
import { SealArt } from './Seal'

const W = 640
const H = 250
const LINES = 34

interface Props {
  /** All in USDC. */
  virtual: number
  target: number
  raised: number
  graduated?: boolean
  animate?: boolean
  label: string
  className?: string
}

export function EngravedCurve({ virtual, target, raised, graduated = false, animate = false, label, className }: Props) {
  const id = useId()
  const x = graduated ? 1 : Math.min(Math.max(raised / target, 0), 1)
  const [cx, cy] = [x * W, H - curveHeight(x, virtual, target) * H]
  const [line, ...hairs] = engravedPaths({ virtual, target, width: W, height: H, lines: LINES })
  const slide = { transition: 'transform 700ms cubic-bezier(0.3,0,0.2,1)' }

  const strokes = (faint: boolean) => (
    <g fill="none" stroke="currentColor">
      {hairs.map((d, n) => (
        <path key={n} d={d} strokeWidth={0.7} vectorEffect="non-scaling-stroke"
          opacity={(faint ? 0.13 : 0.62) * (1 - (n / LINES) * 0.55)} className={n % 2 ? 'max-sm:hidden' : undefined} />
      ))}
      <path d={line} strokeWidth={faint ? 1.2 : 2.4} vectorEffect={animate && !faint ? undefined : 'non-scaling-stroke'} opacity={faint ? 0.4 : 1}
        pathLength={animate && !faint ? 1 : undefined} strokeDasharray={animate && !faint ? 1 : undefined}
        className={animate && !faint ? 'animate-draw' : undefined} />
    </g>
  )

  return (
    <svg viewBox={`-6 -52 ${W + 62} ${H + 60}`} role="img" aria-label={label} className={cn('block h-auto w-full text-gold', className)}>
      <defs>
        <clipPath id={id}>
          <rect x={0} y={-10} width={W} height={H + 20} style={{ ...slide, transform: `scaleX(${x})`, transformOrigin: '0 0' }} />
        </clipPath>
      </defs>
      {[0.25, 0.5, 0.75, 1].map(n => (
        <line key={n} x1={0} x2={W} y1={H - n * H} y2={H - n * H} className="stroke-ink" strokeOpacity={0.1} strokeDasharray="3 5" />
      ))}
      <line x1={0} x2={W} y1={H} y2={H} className="stroke-ink" strokeOpacity={0.3} />
      {strokes(true)}
      <g clipPath={`url(#${id})`}>{strokes(false)}</g>
      {!graduated && raised > 0 && (
        <g style={{ ...slide, transform: `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)` }}>
          <circle r={11} className="fill-page" stroke="currentColor" strokeWidth={1} />
          <circle r={5} fill="currentColor" />
        </g>
      )}
      <g transform={`translate(${W} 0)`}>
        <g key={String(graduated)} className={graduated ? 'animate-stamp' : undefined}><g transform="scale(0.98)"><SealArt graduated={graduated} lettered /></g></g>
      </g>
    </svg>
  )
}
