import { expect, test } from 'vitest'
import type { Bucket } from './data/types'
import { unlockedAmount } from './vesting'

const b = (cliff: number, vestingDuration: number): Bucket => ({ index: 1, name: 'Team', basisPoints: 2000, recipient: '0x1', cliff, vestingDuration, isLiquidity: false, totalClaimed: '0' })
const at = (bucket: Bucket, now: number, graduated: number | null = 1000) => unlockedAmount(bucket, 10_000n, graduated, now)

test('vesting follows the contract', () => {
  expect(at(b(100, 200), 5000, null)).toBe(0n)
  expect(at(b(100, 200), 1099)).toBe(0n)
  expect(at(b(100, 200), 1200)).toBe(1000n)
  expect(at(b(100, 200), 1300)).toBe(2000n)
  expect(at(b(100, 0), 1099)).toBe(0n)
  expect(at(b(100, 0), 1100)).toBe(2000n)
})
