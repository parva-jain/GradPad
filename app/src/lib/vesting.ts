import type { Bucket } from './data/types'

/** Mirrors GradPadToken.claimBucket, before subtracting what was already claimed. */
export function unlockedAmount(b: Bucket, totalSupply: bigint, graduatedAt: number | null, now: number): bigint {
  if (b.isLiquidity || graduatedAt === null) return 0n
  const elapsed = now - graduatedAt - b.cliff
  if (elapsed < 0) return 0n
  const total = (totalSupply * BigInt(b.basisPoints)) / 10_000n
  return b.vestingDuration === 0 || elapsed >= b.vestingDuration ? total : (total * BigInt(elapsed)) / BigInt(b.vestingDuration)
}
