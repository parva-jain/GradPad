/**
 * Writes src/lib/data/snapshot.json from chain state. Run: npm run snapshot
 *
 * Public RPCs refuse wide log queries, so this walks each pool backwards:
 * a pool stores the time of its last trade, which gives the block to read
 * logs from; its state one block earlier gives the trade before that.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createPublicClient, http, parseAbi, type Address, type Log, decodeEventLog } from 'viem'
import { base } from 'viem/chains'
import type { Bucket, Snapshot, Trade } from '../src/lib/data/types'

const FACTORY = '0xc2aae1bdfb4d178b8a0d72750e10ffb98813948a' as Address
const LOG_RPC = process.env.SNAPSHOT_RPC_URL ?? 'https://base.drpc.org'
const STATE_RPC = process.env.SNAPSHOT_RPC_URL ?? 'https://mainnet.base.org'
const WORK = path.join(tmpdir(), 'gradpad-snapshot')
const GENESIS = 1686789347n
const OUT = path.join(__dirname, '../src/lib/data/snapshot.json')

const abi = parseAbi([
  'function allTokensLength() view returns (uint256)',
  'function allTokens(uint256) view returns (address)',
  'function tokenToPair(address) view returns (address)',
  'function graduationThreshold(address) view returns (uint256)',
  'function virtualAssetReserve(address) view returns (uint256)',
  'function platformFeePercent() view returns (uint256)',
  'function claimedPerBucket(uint256) view returns (uint256)',
  'function token0() view returns (address)',
  'function getReserves() view returns (uint112, uint112, uint32)',
  'struct Pool { uint256 reserve0; uint256 reserve1; uint256 k; uint256 lastUpdated; }',
  'function getPool() view returns (Pool)',
  'event GPTokenCreated(address indexed token, address indexed creator, string name, string symbol, uint256 totalSupply)',
  'event BucketAdded(address indexed token, uint256 indexed bucketIndex, string name, uint256 basisPoints, address recipient, uint256 cliff, uint256 vestingDuration, bool isLiquidity)',
  'event GPTokenGraduated(address indexed token, address indexed uniswapPair, uint256 timestamp)',
  'event GPTokenBought(address indexed token, address indexed buyer, uint256 assetIn, uint256 tokensOut)',
  'event GPTokenSold(address indexed token, address indexed seller, uint256 tokensIn, uint256 assetOut)',
  'event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)',
])

const transport = (url: string) => http(url, { retryCount: 2, timeout: 15_000 })
const logClient = createPublicClient({ chain: base, transport: transport(LOG_RPC) })
const stateClient = createPublicClient({ chain: base, transport: transport(STATE_RPC) })
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

/** Free endpoints allow little traffic: space calls out and back off when refused. */
async function gently<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    await sleep(120)
    try { return await call() } catch (e) {
      if (attempt >= 7) throw e
      await sleep(Math.min(1500 * 2 ** attempt, 20_000))
    }
  }
}
const client = {
  getLogs: (a: { address: Address; fromBlock: bigint; toBlock: bigint }) => gently(() => logClient.getLogs(a)),
  getBlockNumber: () => gently(() => stateClient.getBlockNumber()),
  getBlockTime: (blockNumber: bigint) => gently(async () => (await stateClient.getBlock({ blockNumber })).timestamp),
  readContract: ((a: never) => gently(() => stateClient.readContract(a))) as unknown as typeof stateClient.readContract,
}
const usd = (x: bigint) => Number(x) / 1e6
const tok = (x: bigint) => Number(x) / 1e18
const price = (asset: bigint, token: bigint) => usd(asset) / tok(token)

/** Blocks were 2 seconds apart at first and are faster now, so check the guess and search when it is wrong. */
async function blockAt(ts: bigint, head: bigint): Promise<bigint> {
  const guess = (ts - GENESIS) / 2n
  if (guess <= head && (await client.getBlockTime(guess)) === ts) return guess
  let [lo, hi] = [0n, head]
  while (lo < hi) {
    const mid = (lo + hi) / 2n
    if ((await client.getBlockTime(mid)) < ts) lo = mid + 1n
    else hi = mid
  }
  return lo
}

type Decoded = { name: string; args: Record<string, unknown>; log: Log; time: number }
async function logsAt(address: Address, block: bigint, ts: bigint): Promise<Decoded[]> {
  const logs = await client.getLogs({ address, fromBlock: block, toBlock: block })
  return logs.flatMap(log => {
    try {
      const d = decodeEventLog({ abi, data: log.data, topics: log.topics })
      return [{ name: d.eventName as string, args: d.args as unknown as Record<string, unknown>, log, time: Number(ts) }]
    } catch { return [] }
  })
}

async function buildToken(id: Address, head: bigint): Promise<Snapshot['tokens'][number]> {
  const f = { address: FACTORY, abi, blockNumber: head } as const
  const bcPair = await client.readContract({ ...f, functionName: 'tokenToPair', args: [id] })
  const threshold = await client.readContract({ ...f, functionName: 'graduationThreshold', args: [id] })
  const virtual = await client.readContract({ ...f, functionName: 'virtualAssetReserve', args: [id] })
  const poolAt = (blockNumber: bigint) => client.readContract({ address: bcPair, abi, functionName: 'getPool', blockNumber })
  const final = await poolAt(head)

  // Walk the curve from its last trade back to creation.
  const events: Decoded[] = []
  let ts = final.lastUpdated
  for (;;) {
    const at = await blockAt(ts, head)
    const mine = (await logsAt(FACTORY, at, ts)).filter(e => String(e.args.token).toLowerCase() === id.toLowerCase())
    if (mine.length === 0) throw new Error(`${id}: no events in block ${at}`)
    events.unshift(...mine)
    if (mine.some(e => e.name === 'GPTokenCreated')) break
    ts = (await poolAt(at - 1n)).lastUpdated
  }

  const created = events.find(e => e.name === 'GPTokenCreated')!
  const createdAt = created.time
  const buckets: Bucket[] = []
  const trades: Trade[] = []
  const liquidityBps = events.filter(e => e.name === 'BucketAdded' && e.args.isLiquidity)
    .reduce((s, e) => s + (e.args.basisPoints as bigint), 0n)
  let token = ((created.args.totalSupply as bigint) * liquidityBps) / 10_000n
  let asset = virtual
  let volume = 0
  let graduated: { at: number; pair: Address } | null = null

  const push = (e: Decoded, isBuy: boolean, trader: string, u: bigint, t: bigint, spot: number, phase: Trade['phase']) => {
    volume += usd(u)
    trades.push({
      id: `${e.log.transactionHash}-${e.log.logIndex}`, trader: trader.toLowerCase(), isBuy, usdc: usd(u), tokens: tok(t),
      price: price(u, t), spotPriceAfter: spot, timestamp: e.time, phase,
    })
  }

  for (const e of events) {
    const a = e.args
    if (e.name === 'BucketAdded') {
      const index = Number(a.bucketIndex)
      buckets.push({
        index, name: a.name as string, basisPoints: Number(a.basisPoints), recipient: (a.recipient as string).toLowerCase(),
        cliff: Number(a.cliff), vestingDuration: Number(a.vestingDuration), isLiquidity: a.isLiquidity as boolean, totalClaimed: '0',
      })
    } else if (e.name === 'GPTokenBought') {
      token -= a.tokensOut as bigint; asset += a.assetIn as bigint
      push(e, true, a.buyer as string, a.assetIn as bigint, a.tokensOut as bigint, price(asset, token), 'bonding')
    } else if (e.name === 'GPTokenSold') {
      token += a.tokensIn as bigint; asset -= a.assetOut as bigint
      push(e, false, a.seller as string, a.assetOut as bigint, a.tokensIn as bigint, price(asset, token), 'bonding')
    } else if (e.name === 'GPTokenGraduated') {
      graduated = { at: Number(a.timestamp), pair: a.uniswapPair as Address }
    }
  }
  if (token !== final.reserve0 || asset !== final.reserve1) throw new Error(`${id}: replay does not match the pool`)

  let uni: { token: bigint; asset: bigint } | null = null
  if (graduated) {
    for (const b of buckets.filter(b => !b.isLiquidity)) {
      b.totalClaimed = String(await client.readContract({ address: id, abi, functionName: 'claimedPerBucket', args: [BigInt(b.index)], blockNumber: head }))
    }
    const pair = graduated.pair
    const first = (await client.readContract({ address: pair, abi, functionName: 'token0' })).toLowerCase() === id.toLowerCase()
    const reservesAt = async (blockNumber: bigint) => {
      const [r0, r1, ts] = await client.readContract({ address: pair, abi, functionName: 'getReserves', blockNumber })
      return { token: first ? r0 : r1, asset: first ? r1 : r0, ts: BigInt(ts) }
    }
    let r = await reservesAt(head)
    uni = r
    const swaps: { e: Decoded; spot: number }[] = []
    while (r.ts > BigInt(graduated.at)) {
      const block = await blockAt(r.ts, head)
      const found = (await logsAt(pair, block, r.ts)).filter(e => e.name === 'Swap')
      swaps.unshift(...found.map(e => ({ e, spot: price(r.asset, r.token) })))
      r = await reservesAt(block - 1n)
    }
    for (const { e, spot } of swaps) {
      const a = e.args as Record<string, bigint> & { to: string }
      const [tIn, tOut, uIn, uOut] = first
        ? [a.amount0In, a.amount0Out, a.amount1In, a.amount1Out]
        : [a.amount1In, a.amount1Out, a.amount0In, a.amount0Out]
      const isBuy = uIn > 0n
      push(e, isBuy, a.to, isBuy ? uIn : uOut, isBuy ? tOut : tIn, spot, 'uniswap')
    }
  }

  console.log(`${created.args.symbol}: ${trades.length} trades`)
  return {
    id: id.toLowerCase(), name: created.args.name as string, symbol: created.args.symbol as string,
    creator: (created.args.creator as string).toLowerCase(), createdAt, bondingPhase: !graduated, graduatedAt: graduated?.at ?? null,
    bcPair: bcPair.toLowerCase(), uniswapPair: graduated?.pair.toLowerCase() ?? null,
    totalSupply: String(created.args.totalSupply), graduationThreshold: String(threshold), virtualReserve: String(virtual),
    curveK: String(final.k), tokenReserve: String(final.reserve0), assetReserve: String(final.reserve1),
    uniTokenReserve: uni ? String(uni.token) : null, uniAssetReserve: uni ? String(uni.asset) : null,
    totalVolume: volume, tradeCount: trades.length, sparkline: trades.slice(-24).map(t => t.spotPriceAfter), buckets, trades,
  }
}

async function main() {
  // A stopped run resumes at the same block, so tokens stay consistent with each other.
  mkdirSync(WORK, { recursive: true })
  const headFile = path.join(WORK, 'head')
  if (!existsSync(headFile)) writeFileSync(headFile, String((await client.getBlockNumber()) - 20n))
  const head = BigInt(readFileSync(headFile, 'utf8'))
  const n = Number(await client.readContract({ address: FACTORY, abi, functionName: 'allTokensLength', blockNumber: head }))
  const fee = await client.readContract({ address: FACTORY, abi, functionName: 'platformFeePercent', blockNumber: head })
  const tokens: Snapshot['tokens'] = new Array(n)
  for (let i = 0; i < n; i++) {
    const file = path.join(WORK, `${i}.json`)
    if (!existsSync(file)) {
      const id = await client.readContract({ address: FACTORY, abi, functionName: 'allTokens', args: [BigInt(i)], blockNumber: head })
      writeFileSync(file, JSON.stringify(await buildToken(id, head)))
    }
    tokens[i] = JSON.parse(readFileSync(file, 'utf8'))
  }
  const snapshot: Snapshot = { asOf: Number(await client.getBlockTime(head)), block: Number(head), buyFeeBps: Number(fee), tokens }
  writeFileSync(OUT, JSON.stringify(snapshot))
  rmSync(WORK, { recursive: true })
  console.log(`${n} tokens, reserves verified at block ${head}`)
}
main().catch(e => { console.error(e instanceof Error ? e.message.slice(0, 600) : e); process.exit(1) })
