import { expect, test } from 'vitest'
import snapshot from '../data/snapshot.json'
import { curveHeight, curvePoints } from './curve'
import { emblemSpec } from './emblem'

test('the curve gets steeper all the way to the target', () => {
  const y = curvePoints({ virtual: 1500, target: 5000, samples: 50 }).map(p => p.y)
  const steps = y.slice(1).map((v, i) => v - y[i])
  expect(y[0]).toBe(0)
  expect(y.at(-1)).toBeCloseTo(1)
  steps.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(steps[i]))
  expect(curveHeight(0.5, 1500, 5000)).toBeCloseTo((4000 ** 2 - 1500 ** 2) / (6500 ** 2 - 1500 ** 2))
})

test('emblems are stable and every listed token has its own', () => {
  expect(emblemSpec('0x767AeA0baFC61dA25A0F8aC6b29D175857A81c88')).toEqual(emblemSpec('0x767aea0bafc61da25a0f8ac6b29d175857a81c88'))
  expect(new Set(snapshot.tokens.map(t => JSON.stringify(emblemSpec(t.id)))).size).toBe(24)
})
