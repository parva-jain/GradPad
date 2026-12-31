export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`

export function displayName(t: { name: string; id: string }): string {
  return t.name.trim() || shortAddress(t.id)
}

export function formatCompact(n: number): string {
  for (const [size, unit] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (Math.abs(n) >= size) return `${Number((n / size).toFixed(1))}${unit}`
  }
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

export const formatUsd = (n: number) =>
  Math.abs(n) >= 1000 ? `$${formatCompact(n)}` : `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Three significant figures for small prices, two decimals from a dollar up. */
export function formatPrice(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '$0.00'
  if (n >= 1) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return `$${n.toFixed(Math.min(2 - Math.floor(Math.log10(n)), 18))}`
}

/** Whole tokens from raw units, keeping decimals only for amounts below 1. */
export function formatTokens(raw: bigint): string {
  const whole = raw / 10n ** 18n
  if (whole > 0n || raw === 0n) return whole.toLocaleString('en-US')
  return (Number(raw) / 1e18).toPrecision(3)
}

/** USDC from raw units, rounded down so it never overstates a balance. */
export function formatUsdc(raw: bigint): string {
  const cents = raw / 10_000n
  const rest = cents % 100n
  return (cents / 100n).toLocaleString('en-US') + (rest === 0n ? '' : `.${String(rest).padStart(2, '0')}`)
}

export const formatPercent = (ratio: number, digits = 1) => `${(ratio * 100).toFixed(digits)}%`

export const formatDate = (unix: number) =>
  new Date(unix * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function timeAgo(unix: number, now: number): string {
  const s = Math.max(now - unix, 0)
  if (s < 60) return 'now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  return `${Math.floor(s / 86400)}d`
}

export function formatDuration(seconds: number): string {
  if (seconds === 0) return 'none'
  const days = Math.round(seconds / 86400)
  if (days === 0) return `${Math.max(Math.round(seconds / 60), 1)} min`
  return `${days} day${days === 1 ? '' : 's'}`
}
