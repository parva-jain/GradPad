/** Share of the price rise reached at `x` (0 to 1) of the way to the target. Price goes with reserves squared. */
export function curveHeight(x: number, virtual: number, target: number): number {
  const rise = (r: number) => (virtual + r) ** 2 - virtual ** 2
  return rise(x * target) / rise(target)
}

export function curvePoints(i: { virtual: number; target: number; samples: number }): { x: number; y: number }[] {
  return Array.from({ length: i.samples + 1 }, (_, n) => {
    const x = n / i.samples
    return { x, y: curveHeight(x, i.virtual, i.target) }
  })
}

/**
 * Line 0 is the true curve. The rest are hairlines that fan out beneath it, each
 * with a slight wave whose phase shifts line to line, so neighbours weave like
 * banknote engraving. They are decoration and carry no data.
 */
export function engravedPaths(i: { virtual: number; target: number; width: number; height: number; lines: number }): string[] {
  const points = curvePoints({ ...i, samples: 72 })
  return Array.from({ length: i.lines + 1 }, (_, line) => {
    const depth = line / (i.lines + 1)
    return points.map(({ x, y }, n) => {
      const wave = line === 0 ? 0 : Math.sin(x * 15 + line * 0.62) * 0.05 * y
      const h = Math.max(y * (1 - depth) + wave * (1 - depth), 0)
      return `${n === 0 ? 'M' : 'L'}${(x * i.width).toFixed(1)} ${(i.height - h * i.height).toFixed(1)}`
    }).join('')
  })
}
