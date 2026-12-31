import { emblemSpec, polygon, ring } from '@/lib/art/emblem'

/** Decorative: the token's name always appears beside it. */
export function Emblem({ address, size }: { address: string; size: number }) {
  const s = emblemSpec(address)
  const inner = s.inner === 'polygon' ? polygon(3 + (s.petals % 4), 9) : s.inner === 'star' ? polygon(4 + (s.petals % 4), 10, 4) : ring(7, 3, 5, 0)
  const radius = 44 / (1 + s.ratio)
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className="shrink-0 text-gold" aria-hidden="true">
      <circle r={49} className="fill-page" stroke="currentColor" strokeWidth={1.4} />
      <g transform={`rotate(${s.rotation.toFixed(1)})`} fill="none" stroke="currentColor" strokeWidth={size < 48 ? 1.1 : 0.7}>
        {Array.from({ length: s.rings }, (_, n) => (
          <path key={n} d={ring(radius, radius * s.ratio, s.petals, (n / s.rings) * Math.PI * 2)} />
        ))}
        <path d={inner} className="stroke-ink" strokeWidth={1.4} />
      </g>
    </svg>
  )
}
