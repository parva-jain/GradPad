import { expect, test } from 'vitest'
import { launchArgs, PRESETS, validateLaunch, type LaunchForm } from './create'

const A = '0x0000000000000000000000000000000000000001'
const ok = (): LaunchForm => ({
  name: 'Test', symbol: 'tst',
  buckets: [
    { name: 'Liquidity', basisPoints: 8000, recipient: '', cliff: 0, vestingDuration: 0, isLiquidity: true },
    { name: 'Team', basisPoints: 2000, recipient: A, cliff: 5, vestingDuration: 6, isLiquidity: false },
  ],
})

test('a valid form has no errors', () => expect(validateLaunch(ok())).toEqual({}))
test.each([
  ['name', (f: LaunchForm) => { f.name = '  ' }],
  ['name', (f: LaunchForm) => { f.name = 'x'.repeat(33) }],
  ['symbol', (f: LaunchForm) => { f.symbol = 'A' }],
  ['symbol', (f: LaunchForm) => { f.symbol = 'A B' }],
  ['total', (f: LaunchForm) => { f.buckets[1].basisPoints = 1999 }],
  ['total', (f: LaunchForm) => { f.buckets[1].isLiquidity = true }],
  ['bucket.1.recipient', (f: LaunchForm) => { f.buckets[1].recipient = '0x12' }],
  ['bucket.1.recipient', (f: LaunchForm) => { f.buckets[1].recipient = '0x' + '0'.repeat(40) }],
  ['bucket.1.share', (f: LaunchForm) => { f.buckets[1].basisPoints = 0; f.buckets[0].basisPoints = 10000 }],
])('reports %s', (field, change) => {
  const f = ok(); change(f)
  expect(validateLaunch(f)).toHaveProperty([field])
})
test('launch arguments', () => {
  const [name, symbol, supply, buckets, target, virtual, salt] = launchArgs(ok(), '0xabc')
  expect([name, symbol, supply, target, virtual, salt]).toEqual(['Test', 'TST', 10n ** 27n, 5000000000n, 1500000000n, '0xabc'])
  expect(buckets[0]).toMatchObject({ basisPoints: 8000n, recipient: '0x0000000000000000000000000000000000000000', isLiquidity: true })
  expect(buckets[1]).toMatchObject({ basisPoints: 2000n, recipient: A, cliff: 5n, vestingDuration: 6n })
})
test('presets always total 100%', () => {
  for (const p of PRESETS) expect(p.buckets.reduce((s, b) => s + b.basisPoints, 0)).toBe(10000)
})

test('recipient checksums are checked, and accepted addresses can always be sent', () => {
  const f = ok()
  const good = '0x767AeA0baFC61dA25A0F8aC6b29D175857A81c88'
  f.buckets[1].recipient = good.replace('AeA', 'aeA')
  expect(validateLaunch(f)['bucket.1.recipient']).toContain('typo')
  for (const a of [good, good.toLowerCase(), '0x' + good.slice(2).toUpperCase()]) {
    f.buckets[1].recipient = a
    expect(validateLaunch(f)).toEqual({})
    expect(launchArgs(f, '0xabc')[3][1].recipient).toBe(good.toLowerCase())
  }
})
