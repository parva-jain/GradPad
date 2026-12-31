/**
 * Runs the app's trade code against the real contracts on a local fork, so nothing real is spent.
 *   anvil --fork-url https://mainnet.base.org --port 8599
 *   npx tsx scripts/check-fork.ts
 */
import assert from 'node:assert/strict'
import { createPublicClient, createWalletClient, erc20Abi, http, parseAbi, parseEventLogs } from 'viem'
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts'
import { base } from 'viem/chains'
import { ADDRESSES } from '../src/lib/addresses'
import { launchArgs, PRESETS } from '../src/lib/create'
import { minOut, quoteBuy, quoteSell, type Market } from '../src/lib/market/math'
import { launchAbi, mockUsdcAbi } from '../src/lib/wallet/abis'
import { executeTrade } from '../src/lib/wallet/trade'

const transport = http('http://127.0.0.1:8599', { timeout: 60_000 })
// A throwaway address the fork signs for, as a browser wallet would.
const address = privateKeyToAccount(generatePrivateKey()).address
const account = { address, type: 'json-rpc' } as const
const pub = createPublicClient({ chain: base, transport, pollingInterval: 200 })
const wallet = createWalletClient({ chain: base, transport, account })
const clients = { public: pub, wallet: { ...wallet, getAddresses: async () => [address] } } as never
const views = parseAbi(['function tokenToPair(address) view returns (address)', 'struct P { uint256 a; uint256 b; uint256 k; uint256 t; }', 'function getPool() view returns (P)', 'function uniswapV2Factory() view returns (address)', 'function getPair(address,address) view returns (address)', 'function getReserves() view returns (uint112,uint112,uint32)', 'function token0() view returns (address)'])
const balance = (address: `0x${string}`) => pub.readContract({ address, abi: erc20Abi, functionName: 'balanceOf', args: [account.address] })

async function main() {
  await pub.request({ method: 'anvil_setBalance' as never, params: [account.address, '0xde0b6b3a7640000'] as never })
  await pub.request({ method: 'anvil_impersonateAccount' as never, params: [account.address] as never })
  // Eight daily mints, moving the local clock a day each time.
  for (let i = 0; i < 8; i++) {
    const hash = await wallet.writeContract({ address: ADDRESSES.MockUSDC, abi: mockUsdcAbi, functionName: 'mint', args: [1_000_000_000n] })
    await pub.waitForTransactionReceipt({ hash })
    await pub.request({ method: 'evm_increaseTime' as never, params: [86_400] as never })
    await pub.request({ method: 'evm_mine' as never, params: [] as never })
  }
  // The local clock is now ahead of this machine's, and swap deadlines must be ahead of it.
  const chainNow = Number((await pub.getBlock()).timestamp) * 1000
  Date.now = () => chainNow

  const form = { name: 'Fork Check', symbol: 'fork', buckets: [...PRESETS[0].buckets] }
  const receipt = await pub.waitForTransactionReceipt({ hash: await wallet.writeContract({ address: ADDRESSES.GradPadFactory, abi: launchAbi, functionName: 'createGPToken', args: launchArgs(form, generatePrivateKey()) }) })
  const token = parseEventLogs({ abi: launchAbi, logs: receipt.logs, eventName: 'GPTokenCreated' })[0].args.token
  const pair = await pub.readContract({ address: ADDRESSES.GradPadFactory, abi: views, functionName: 'tokenToPair', args: [token] })
  const curve = async (): Promise<Market> => {
    const p = await pub.readContract({ address: pair, abi: views, functionName: 'getPool' })
    return { kind: 'curve', tokenReserve: p.a, assetReserve: p.b, k: p.k, virtualReserve: 1_500_000_000n, threshold: 5_000_000_000n }
  }
  const pool = async (): Promise<Market> => {
    const factory = await pub.readContract({ address: ADDRESSES.GradPadFactory, abi: views, functionName: 'uniswapV2Factory' })
    const address = await pub.readContract({ address: factory, abi: views, functionName: 'getPair', args: [token, ADDRESSES.MockUSDC] })
    const [r0, r1] = await pub.readContract({ address, abi: views, functionName: 'getReserves' })
    const first = (await pub.readContract({ address, abi: views, functionName: 'token0' })).toLowerCase() === token.toLowerCase()
    return { kind: 'pool', tokenReserve: first ? r0 : r1, assetReserve: first ? r1 : r0 }
  }
  async function trade(m: Market, side: 'buy' | 'sell', amountIn: bigint, label: string) {
    const quote = side === 'buy' ? quoteBuy(m, amountIn, 100) : quoteSell(m, amountIn)
    const gets = side === 'buy' ? token : ADDRESSES.MockUSDC
    const before = await balance(gets)
    const r = await executeTrade({ token, market: m.kind, side, amountIn, minOut: minOut(quote.out, 100), account: account.address }, clients, () => {}, 200)
    assert.ok(r.ok, `${label}: ${r.ok || r.reason}`)
    assert.equal((await balance(gets)) - before, quote.out, label)
    console.log(`ok  ${label}: received exactly the quoted amount`)
    return quote
  }

  await trade(await curve(), 'buy', 500_000_000n, 'curve buy')
  await trade(await curve(), 'sell', (await balance(token)) / 2n, 'curve sell')
  const m = await curve()
  const stale = await executeTrade({ token, market: 'curve', side: 'buy', amountIn: 100_000_000n, minOut: quoteBuy(m, 100_000_000n, 100).out * 2n, account: account.address }, clients, () => {}, 200)
  assert.deepEqual(stale, { ok: false, reason: 'price-moved' })
  console.log('ok  a trade past its limit is stopped before signing')
  const q = await trade(m, 'buy', 6_000_000_000n, 'graduating buy')
  assert.ok(q.graduated)
  assert.deepEqual(await pool(), q.next)
  console.log('ok  the Uniswap pool opened with exactly the predicted reserves')
  await trade(await pool(), 'buy', 100_000_000n, 'pool buy')
  await trade(await pool(), 'sell', (await balance(token)) / 10n, 'pool sell')
}
main().catch(e => { console.error(String(e?.message ?? e).slice(0, 900)); process.exit(1) })
