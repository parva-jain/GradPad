export type ParsedAmount = { ok: true; value: bigint } | { ok: false; reason: 'empty' | 'invalid' | 'zero' | 'decimals' }

const PLAIN = /^(\d+\.?\d*|\.\d+)$/
const GROUPED = /^\d{1,3}(,\d{3})+(\.\d*)?$/

export function parseAmount(text: string, decimals: number): ParsedAmount {
  const s = text.trim()
  if (s === '') return { ok: false, reason: 'empty' }
  if (!PLAIN.test(s) && !GROUPED.test(s)) return { ok: false, reason: 'invalid' }
  const [whole, fraction = ''] = s.replace(/,/g, '').split('.')
  if (fraction.length > decimals) return { ok: false, reason: 'decimals' }
  const value = BigInt((whole || '0') + fraction.padEnd(decimals, '0'))
  return value === 0n ? { ok: false, reason: 'zero' } : { ok: true, value }
}
