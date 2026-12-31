import { expect, test } from 'vitest'
import { displayName, formatPrice, formatTokens, formatUsd, formatUsdc } from './format'

test('formats money and tokens', () => {
  expect(formatPrice(0.0000312026)).toBe('$0.0000312')
  expect(formatPrice(1.5)).toBe('$1.50')
  expect(formatPrice(0)).toBe('$0.00')
  expect(formatUsd(53200)).toBe('$53.2K')
  expect(formatTokens(3114629557399712808648994n)).toBe('3,114,629')
  expect(formatTokens(5n * 10n ** 17n)).toBe('0.500')
  expect(formatUsdc(1999999999n)).toBe('1,999.99')
})
test('an empty name falls back to the address', () => {
  expect(displayName({ name: '  ', id: '0x767aea0bafc61da25a0f8ac6b29d175857a81c88' })).toBe('0x767a…1c88')
})
