import { isAddress, zeroAddress } from 'viem'

export interface LaunchBucket {
  name: string; basisPoints: number; recipient: string
  cliff: number; vestingDuration: number; isLiquidity: boolean
}
export interface LaunchForm { name: string; symbol: string; buckets: LaunchBucket[] }

export const SUPPLY = 10n ** 27n
export const TARGET = 5_000_000_000n
export const VIRTUAL = 1_500_000_000n
export const MAX_BUCKETS = 10

const DAY = 86_400
export const CLIFFS = [0, 30, 90, 180, 365].map(d => d * DAY)
export const VESTS = [0, 180, 365, 730, 1460].map(d => d * DAY)

const liquidity = (percent: number): LaunchBucket =>
  ({ name: 'Liquidity', basisPoints: percent * 100, recipient: '', cliff: 0, vestingDuration: 0, isLiquidity: true })
export const bucket = (name: string, percent: number, cliffDays = 0, vestDays = 0): LaunchBucket =>
  ({ name, basisPoints: percent * 100, recipient: '', cliff: cliffDays * DAY, vestingDuration: vestDays * DAY, isLiquidity: false })

export const PRESETS = [
  { id: 'meme', label: 'All on the curve', buckets: [liquidity(100)] },
  { id: 'fair', label: 'Community share', buckets: [liquidity(80), bucket('Community', 20)] },
  { id: 'backed', label: 'Team and investors', buckets: [liquidity(50), bucket('Team', 20, 365, 730), bucket('Investors', 20, 180, 365), bucket('Treasury', 10)] },
] as const satisfies readonly { id: string; label: string; buckets: LaunchBucket[] }[]

/** Errors keyed by field: name, symbol, total, bucket.<n>.name, bucket.<n>.share, bucket.<n>.recipient. */
export function validateLaunch(f: LaunchForm): Partial<Record<string, string>> {
  const e: Partial<Record<string, string>> = {}
  const name = f.name.trim()
  if (name.length < 1 || name.length > 32) e.name = 'Use 1 to 32 characters.'
  if (!/^[A-Za-z0-9]{2,8}$/.test(f.symbol)) e.symbol = 'Use 2 to 8 letters or numbers.'
  const total = f.buckets.reduce((s, b) => s + b.basisPoints, 0)
  if (total !== 10_000) e.total = `Shares add up to ${total / 100}%. They must total 100%.`
  else if (f.buckets.filter(b => b.isLiquidity).length !== 1) e.total = 'Exactly one share must be liquidity.'
  f.buckets.forEach((b, i) => {
    if (!Number.isInteger(b.basisPoints) || b.basisPoints <= 0) e[`bucket.${i}.share`] = 'Enter a share above 0%.'
    if (b.isLiquidity) return
    if (!b.name.trim()) e[`bucket.${i}.name`] = 'Enter a name.'
    const field = `bucket.${i}.recipient`
    if (!isAddress(b.recipient, { strict: false }) || b.recipient === zeroAddress) e[field] = 'Enter a wallet address starting with 0x.'
    // Mixed case carries a checksum. Addresses all in one case do not.
    else if (/[a-f]/.test(b.recipient.slice(2)) && !isAddress(b.recipient)) e[field] = 'Check this address. It may contain a typo.'
  })
  return e
}

/** Arguments for GradPadFactory.createGPToken. */
export function launchArgs(f: LaunchForm, salt: `0x${string}`) {
  return [
    f.name.trim(), f.symbol.toUpperCase(), SUPPLY,
    f.buckets.map(b => ({
      name: b.name.trim(), basisPoints: BigInt(b.basisPoints), recipient: (b.isLiquidity ? zeroAddress : b.recipient.toLowerCase()) as `0x${string}`,
      cliff: BigInt(b.cliff), vestingDuration: BigInt(b.vestingDuration), isLiquidity: b.isLiquidity,
    })),
    TARGET, VIRTUAL, salt,
  ] as const
}
