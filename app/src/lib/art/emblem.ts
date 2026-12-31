export interface EmblemSpec { petals: number; rings: number; ratio: number; rotation: number; inner: 'polygon' | 'rosette' | 'star' }

export function emblemSpec(address: string): EmblemSpec {
  const hex = address.toLowerCase().replace(/^0x/, '').padEnd(40, '0')
  const byte = (i: number) => parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0
  return {
    petals: 3 + (byte(0) % 10), rings: 4 + (byte(3) % 4), ratio: 0.14 + (byte(6) / 255) * 0.3,
    rotation: (byte(9) / 255) * 360, inner: (['polygon', 'rosette', 'star'] as const)[byte(12) % 3],
  }
}

/** Closed wavy ring around the origin. */
export function ring(radius: number, amplitude: number, waves: number, phase: number, steps = 180): string {
  let d = ''
  for (let n = 0; n <= steps; n++) {
    const a = (n / steps) * Math.PI * 2
    const r = radius + amplitude * Math.sin(a * waves + phase)
    d += `${n === 0 ? 'M' : 'L'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
  }
  return `${d}Z`
}

export function polygon(points: number, outer: number, inner = outer): string {
  const total = inner === outer ? points : points * 2
  return Array.from({ length: total }, (_, n) => {
    const a = (n / total) * Math.PI * 2 - Math.PI / 2
    const r = n % 2 === 1 && inner !== outer ? inner : outer
    return `${n === 0 ? 'M' : 'L'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
  }).join('') + 'Z'
}
