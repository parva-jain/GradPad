import { useId } from 'react'
import { polygon, ring } from '@/lib/art/emblem'
import { cn } from '@/lib/utils'

/** The artwork alone, centred on the origin with radius 50, for use inside another SVG. */
export function SealArt({ graduated, lettered = false }: { graduated: boolean; lettered?: boolean }) {
  const id = useId()
  return (
    <g className={graduated ? 'text-sage' : 'text-muted'} fill="none" stroke="currentColor" strokeWidth={0.55} opacity={graduated ? 1 : 0.6}>
      <circle r={49} className="fill-panel" strokeWidth={0.9} />
      {[0, 1, 2, 3, 4, 5].map(n => <path key={n} d={ring(43.5, 4, 30, (n * Math.PI) / 3)} strokeWidth={0.4} />)}
      <circle r={37.5} />
      {lettered && graduated ? (
        <>
          <path id={id} d="M-29.5 0A29.5 29.5 0 0 1 29.5 0" stroke="none" />
          <text fill="currentColor" stroke="none" fontSize={9.5} letterSpacing={0.8} textAnchor="middle" className="font-serif">
            <textPath href={`#${id}`} startOffset="50%">Graduated</textPath>
          </text>
          <text fill="currentColor" stroke="none" fontSize={5.6} letterSpacing={0.6} textAnchor="middle" y={31}>Uniswap V2</text>
        </>
      ) : <circle r={34} strokeDasharray="1 2" />}
      {[0, 1, 2].map(n => <path key={n} d={ring(17, 5, 12, (n * Math.PI * 2) / 3)} strokeWidth={0.4} />)}
      <path d={polygon(5, 9, 3.8)} fill={graduated ? 'currentColor' : 'none'} />
    </g>
  )
}

export function Seal({ graduated, size, className }: { graduated: boolean; size: number; className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className={cn('shrink-0', className)} aria-hidden="true">
      <SealArt graduated={graduated} lettered={size >= 96} />
    </svg>
  )
}
