import { BaseError, erc20Abi, parseAbi, UserRejectedRequestError, type PublicClient, type WalletClient } from 'viem'
import { base } from 'viem/chains'
import { ADDRESSES } from '../addresses'

type Address = `0x${string}`
export interface TradeRequest { token: Address; market: 'curve' | 'pool'; side: 'buy' | 'sell'; amountIn: bigint; minOut: bigint; account: Address }
export type TradePhase = 'approving' | 'signing' | 'confirming'
export type TradeFailure = 'rejected' | 'price-moved' | 'balance' | 'account-changed' | 'network' | 'busy' | 'cancelled' | 'unknown'
export type TradeResult = { ok: true; hash: Address; block: bigint } | { ok: false; reason: TradeFailure }

export const FAILURES: Record<TradeFailure, string> = {
  rejected: 'You declined the request in your wallet. Nothing was traded.',
  'price-moved': 'The price moved past your limit, so the trade was stopped. Check the new quote and try again.',
  balance: 'Your wallet does not hold enough for this trade and its network fee.',
  'account-changed': 'Your wallet switched accounts, so the trade was stopped.',
  network: 'The Base network did not answer. Check your wallet activity before trying again.',
  cancelled: 'You cancelled the transaction in your wallet. Nothing was traded.',
  busy: 'A trade is already in progress.',
  unknown: 'The trade did not go through. Check your wallet activity before trying again.',
}

const curveAbi = parseAbi([
  'function buyGPToken(address token, uint256 assetAmountIn, address to, uint256 minTokensOut) returns (uint256)',
  'function sellGPToken(address token, uint256 tokenAmountIn, address to, uint256 minAssetOut) returns (uint256)',
  'error InsufficientOutput()', 'error NotInBondingPhase()',
])
const routerAbi = parseAbi(['function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline) returns (uint256[])'])

const SLIPPAGE = /InsufficientOutput|INSUFFICIENT_OUTPUT_AMOUNT|NotInBondingPhase|0xbb2875c3/
const BALANCE = /InsufficientBalance|0xe450d38c|insufficient funds|exceeds (the )?balance/i
const NETWORK = /HttpRequestError|TimeoutError|WebSocketRequestError|WaitForTransactionReceiptTimeoutError|fetch failed/i

/** Every name, message and raw revert in an error's chain of causes. */
function describe(e: unknown): string {
  const parts: string[] = []
  for (let x = e as (Error & { cause?: unknown; data?: unknown }) | undefined; x && parts.length < 30; x = x.cause as typeof x) {
    const data = typeof x.data === 'object' ? JSON.stringify(x.data, (_, v) => (typeof v === 'bigint' ? String(v) : v)) : String(x.data ?? '')
    parts.push(x.name ?? '', x.message ?? '', data)
  }
  return parts.join(' ')
}

export function classify(e: unknown): TradeFailure {
  if (e instanceof CancelledError) return 'cancelled'
  const code = (e as { code?: number } | null)?.code
  if (code === 4001 || e instanceof UserRejectedRequestError || (e instanceof BaseError && e.walk(x => x instanceof UserRejectedRequestError))) return 'rejected'
  const text = describe(e)
  if (SLIPPAGE.test(text)) return 'price-moved'
  if (BALANCE.test(text)) return 'balance'
  if (NETWORK.test(text)) return 'network'
  return 'unknown'
}

/** Nodes estimate with no headroom, and buys at the bare estimate ran out of gas on a fork. Unused gas is refunded. */
export const withMargin = (gas: bigint) => (gas * 3n) / 2n

class CancelledError extends Error {}

/** Waits for a transaction, treating one that was cancelled or swapped for another in the wallet as a failure. */
export async function confirm(client: Pick<PublicClient, 'waitForTransactionReceipt'>, hash: Address) {
  let cancelled = false
  const receipt = await client.waitForTransactionReceipt({ hash, onReplaced: r => { cancelled = r.reason !== 'repriced' } })
  if (cancelled) throw new CancelledError()
  return receipt
}

let inFlight = false

/** Approves the exact amount if needed, checks the trade by simulation, then asks for one signature. */
export async function executeTrade(r: TradeRequest, clients: { public: PublicClient; wallet: WalletClient }, onPhase: (p: TradePhase) => void, retryMs = 1500): Promise<TradeResult> {
  if (inFlight) return { ok: false, reason: 'busy' }
  if (r.minOut <= 0n || r.amountIn <= 0n) return { ok: false, reason: 'unknown' }
  inFlight = true
  const { account } = r
  const shared = { account, chain: base } as const
  const sameAccount = async () => (await clients.wallet.getAddresses())[0]?.toLowerCase() === account.toLowerCase()

  try {
    const buying = r.side === 'buy'
    const spends = buying ? ADDRESSES.MockUSDC : r.token
    const spender = r.market === 'curve' ? ADDRESSES.GradPadFactory : ADDRESSES.UniswapV2Router
    if (!(await sameAccount())) return { ok: false, reason: 'account-changed' }

    const allowed = async () => (await clients.public.readContract({ address: spends, abi: erc20Abi, functionName: 'allowance', args: [account, spender] })) >= r.amountIn
    if (!(await allowed())) {
      onPhase('approving')
      const hash = await clients.wallet.writeContract({ ...shared, address: spends, abi: erc20Abi, functionName: 'approve', args: [spender, r.amountIn] })
      if ((await confirm(clients.public, hash)).status !== 'success') return { ok: false, reason: 'unknown' }
      // Public nodes can lag a block or two behind the approval we just waited for.
      for (let i = 0; i < 8 && !(await allowed()); i++) await new Promise(done => setTimeout(done, retryMs))
    }

    onPhase('signing')
    const simulate = async () => {
      if (r.market === 'pool') {
        const path = buying ? [ADDRESSES.MockUSDC, r.token] : [r.token, ADDRESSES.MockUSDC]
        const deadline = BigInt(Math.floor(Date.now() / 1000) + 20 * 60)
        const call = { ...shared, address: spender, abi: routerAbi, functionName: 'swapExactTokensForTokens', args: [r.amountIn, r.minOut, path, account, deadline] } as const
        const { request } = await clients.public.simulateContract(call)
        const gas = withMargin(await clients.public.estimateContractGas(call))
        return () => clients.wallet.writeContract({ ...request, gas })
      }
      const call = { ...shared, address: spender, abi: curveAbi, functionName: buying ? 'buyGPToken' : 'sellGPToken', args: [r.token, r.amountIn, account, r.minOut] } as const
      const { request } = await clients.public.simulateContract(call)
      const gas = withMargin(await clients.public.estimateContractGas(call))
      return () => clients.wallet.writeContract({ ...request, gas })
    }
    const send = await simulate()
    if (!(await sameAccount())) return { ok: false, reason: 'account-changed' }
    const hash = await send()
    onPhase('confirming')
    const receipt = await confirm(clients.public, hash)
    return receipt.status === 'success' ? { ok: true, hash: receipt.transactionHash, block: receipt.blockNumber } : { ok: false, reason: 'unknown' }
  } catch (e) {
    return { ok: false, reason: classify(e) }
  } finally {
    inFlight = false
  }
}
