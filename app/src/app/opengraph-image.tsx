import { ImageResponse } from 'next/og'
import { engravedPaths } from '@/lib/art/curve'

export const alt = 'GradPad: launch a token with no upfront capital'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
  const [line, ...hairs] = engravedPaths({ virtual: 1500, target: 5000, width: 1200, height: 400, lines: 34 })
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#100f0d', color: '#f9f3e3', position: 'relative' }}>
      <svg width={1200} height={400} viewBox="0 0 1200 400" style={{ position: 'absolute', left: 0, bottom: 0 }} fill="none" stroke="#e3b95b">
        {hairs.map((d, i) => <path key={i} d={d} strokeWidth={1} opacity={0.5 * (1 - i / 45)} />)}
        <path d={line} strokeWidth={4} />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', padding: '64px 72px' }}>
        <div style={{ display: 'flex', fontSize: 38 }}>Grad<span style={{ color: '#e3b95b' }}>Pad</span></div>
        <div style={{ display: 'flex', fontSize: 76, lineHeight: 1.08, marginTop: 36, maxWidth: 780 }}>Launch a token with no upfront capital.</div>
      </div>
    </div>, size)
}
