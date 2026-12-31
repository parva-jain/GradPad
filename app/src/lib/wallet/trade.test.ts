import { encodeErrorResult, parseAbi, RawContractError, UserRejectedRequestError, type PublicClient, type WalletClient } from 'viem'
import { beforeEach, expect, test, vi } from 'vitest'
import { ADDRESSES } from '../addresses'
import { executeTrade, type TradeRequest } from './trade'

const ME = '0x0000000000000000000000000000000000000001' as const
const TOKEN = '0x767aea0bafc61da25a0f8ac6b29d175857a81c88' as const
const req: TradeRequest = { token: TOKEN, market: 'curve', side: 'buy', amountIn: 100n, minOut: 99n, account: ME }

const read = vi.fn(), simulate = vi.fn(), write = vi.fn(), addresses = vi.fn(), receipt = vi.fn(), estimate = vi.fn()
const clients = {
  public: { readContract: read, simulateContract: simulate, estimateContractGas: estimate, waitForTransactionReceipt: receipt } as unknown as PublicClient,
  wallet: { getAddresses: addresses, writeContract: write } as unknown as WalletClient,
}
const run = (r: Partial<TradeRequest> = {}) => executeTrade({ ...req, ...r }, clients, () => {}, 0)

beforeEach(() => {
  vi.resetAllMocks()
  read.mockResolvedValue(0n)
  simulate.mockImplementation(async (a: { args: unknown }) => ({ request: { ...a, simulated: true } }))
  estimate.mockResolvedValue(1000n)
  write.mockResolvedValue('0xhash')
  addresses.mockResolvedValue([ME])
  receipt.mockResolvedValue({ status: 'success', blockNumber: 7n })
})

test('approves exactly the amount, then simulates before signing the trade', async () => {
  expect(await run()).toEqual({ ok: true, hash: '0xhash', block: 7n })
  expect(write.mock.calls[0][0]).toMatchObject({ address: ADDRESSES.MockUSDC, functionName: 'approve', args: [ADDRESSES.GradPadFactory, 100n] })
  expect(write.mock.calls[1][0]).toMatchObject({ functionName: 'buyGPToken', simulated: true })
})

test('asks for 50% more gas than the estimate, which has no headroom', async () => {
  await run()
  expect(write.mock.calls[1][0].gas).toBe(1500n)
})

test('skips approval when the allowance is enough', async () => {
  read.mockResolvedValue(100n)
  await run()
  expect(write).toHaveBeenCalledTimes(1)
})

test.each([
  ['curve', 'buy', 'buyGPToken', 3, ADDRESSES.MockUSDC, ADDRESSES.GradPadFactory],
  ['curve', 'sell', 'sellGPToken', 3, TOKEN, ADDRESSES.GradPadFactory],
  ['pool', 'buy', 'swapExactTokensForTokens', 1, ADDRESSES.MockUSDC, ADDRESSES.UniswapV2Router],
  ['pool', 'sell', 'swapExactTokensForTokens', 1, TOKEN, ADDRESSES.UniswapV2Router],
] as const)('%s %s passes the minimum and spends the right token', async (market, side, fn, at, spends, spender) => {
  await run({ market, side })
  expect(write.mock.calls[0][0]).toMatchObject({ address: spends, args: [spender, 100n] })
  const call = simulate.mock.calls[0][0]
  expect(call).toMatchObject({ address: spender, functionName: fn })
  expect(call.args[at]).toBe(99n)
})

test('refuses to trade without a minimum', async () => {
  expect(await run({ minOut: 0n })).toEqual({ ok: false, reason: 'unknown' })
  expect(write).not.toHaveBeenCalled()
})

test('a slippage failure never asks for a trade signature', async () => {
  read.mockResolvedValue(100n)
  const data = encodeErrorResult({ abi: parseAbi(['error InsufficientOutput()']), errorName: 'InsufficientOutput' })
  simulate.mockRejectedValue(new RawContractError({ data }))
  expect(await run()).toEqual({ ok: false, reason: 'price-moved' })
  simulate.mockRejectedValue(new Error('execution reverted: UniswapV2Router: INSUFFICIENT_OUTPUT_AMOUNT'))
  expect(await run()).toEqual({ ok: false, reason: 'price-moved' })
  expect(write).not.toHaveBeenCalled()
})

test('waits for a lagging node to see the new approval', async () => {
  simulate.mockRejectedValueOnce(new Error('ERC20InsufficientAllowance')).mockResolvedValue({ request: {} })
  expect((await run()).ok).toBe(true)
})

test('rejection and account changes', async () => {
  write.mockRejectedValue(new UserRejectedRequestError(new Error('no')))
  expect(await run()).toEqual({ ok: false, reason: 'rejected' })
  write.mockReset().mockResolvedValue('0xhash')
  read.mockResolvedValue(100n)
  addresses.mockResolvedValue(['0x0000000000000000000000000000000000000002'])
  expect(await run()).toEqual({ ok: false, reason: 'account-changed' })
  expect(write).not.toHaveBeenCalled()
})

test('a reverted transaction is a failure', async () => {
  read.mockResolvedValue(100n)
  receipt.mockResolvedValue({ status: 'reverted', blockNumber: 7n })
  expect((await run()).ok).toBe(false)
})

test('two fast clicks send one trade', async () => {
  read.mockResolvedValue(100n)
  const [a, b] = await Promise.all([run(), run()])
  expect(a.ok).toBe(true)
  expect(b).toEqual({ ok: false, reason: 'busy' })
  expect(write).toHaveBeenCalledTimes(1)
})
