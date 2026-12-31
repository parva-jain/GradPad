import 'server-only'
import { isAddress, parseUnits } from 'viem'
import raw from './snapshot.json'
import { PROFILE, TOKEN, TOKENS } from './queries'
import type { Bucket, DataResult, Profile, ProfileTrade, Snapshot, TokenDetail, TokenList, TokenPage, TokenSummary, Trade } from './types'

const snapshot = raw as unknown as Snapshot

type Row = Record<string, unknown>
interface Meta { _meta: { block: { number: number; timestamp: number | null } }; protocol: { buyFeeBps: number } | null }

/** Next serves an old response while it refreshes, and an index can stall, so judge by the data's own time. */
const LIVE_FOR = 90

const lastGood = new Map<string, { json: unknown; asOf: number }>()
export function clearLastGood() { lastGood.clear() }

async function ask<T extends Meta>(query: string, variables: Row = {}): Promise<{ json: T; source: 'live' | 'cached'; asOf: number } | null> {
  const url = process.env.SUBGRAPH_URL
  if (!url) return null
  const key = JSON.stringify([query, variables])
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(process.env.SUBGRAPH_API_KEY ? { authorization: `Bearer ${process.env.SUBGRAPH_API_KEY}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 15 },
    })
    const body = await res.json()
    // A dead endpoint can answer 200 with {"message":"Not found"}, so check for data itself.
    if (!res.ok || body.errors || !body.data?._meta) throw new Error('no usable data')
    const { number, timestamp } = (body.data as T)._meta.block
    // A new deployment indexes for hours, and until it passes the snapshot it knows less than we do.
    if (number < snapshot.block) throw new Error('index is behind the snapshot')
    // Without a time we cannot tell fresh data from stalled data.
    if (timestamp == null) throw new Error('index gave no block time')
    const good = { json: body.data as T, asOf: timestamp }
    lastGood.set(key, good)
    if (lastGood.size > 200) lastGood.delete(lastGood.keys().next().value!)
    return { ...good, source: Date.now() / 1000 - good.asOf > LIVE_FOR ? 'cached' : 'live' }
  } catch {
    const old = lastGood.get(key)
    return old ? { json: old.json as T, asOf: old.asOf, source: 'cached' } : null
  }
}

const str = (v: unknown) => String(v)
const num = (v: unknown) => Number(v)

function toSummary(r: Row): TokenSummary {
  return {
    id: str(r.id), name: str(r.name), symbol: str(r.symbol), creator: str(r.creator), createdAt: num(r.createdAt),
    bondingPhase: Boolean(r.bondingPhase), graduatedAt: r.graduatedAt == null ? null : num(r.graduatedAt),
    bcPair: str(r.bcPair), uniswapPair: r.uniswapPair == null ? null : str(r.uniswapPair), totalSupply: str(r.totalSupply),
    graduationThreshold: str(r.graduationThreshold), virtualReserve: str(r.virtualReserve), curveK: str(r.curveK),
    tokenReserve: str(r.tokenReserve), assetReserve: str(r.assetReserve),
    uniTokenReserve: r.uniTokenReserve == null ? null : str(r.uniTokenReserve),
    uniAssetReserve: r.uniAssetReserve == null ? null : str(r.uniAssetReserve),
    totalVolume: num(r.totalVolume), tradeCount: num(r.tradeCount),
    sparkline: (r.sparkline as Row[]).map(t => num(t.spotPriceAfter)).reverse(),
  }
}

function toTrade(r: Row): Trade {
  const isBuy = Boolean(r.isBuy)
  return {
    id: str(r.id), trader: str(r.trader), isBuy, usdc: num(isBuy ? r.amountIn : r.amountOut), tokens: num(isBuy ? r.amountOut : r.amountIn),
    price: num(r.price), spotPriceAfter: num(r.spotPriceAfter), timestamp: num(r.timestamp), phase: r.phase === 'uniswap' ? 'uniswap' : 'bonding',
  }
}

function toBucket(r: Row): Bucket {
  return {
    index: num(r.index), name: str(r.name), basisPoints: num(r.basisPoints), recipient: str(r.recipient), cliff: num(r.cliff),
    vestingDuration: num(r.vestingDuration), isLiquidity: Boolean(r.isLiquidity), totalClaimed: String(parseUnits(str(r.totalClaimed), 18)),
  }
}

function fromLive<J extends Meta, T>(r: { json: J; source: 'live' | 'cached'; asOf: number }, data: T): DataResult<T> {
  return { data, source: r.source, asOf: r.asOf, block: r.json._meta.block.number }
}
function fromSnapshot<T>(data: T): DataResult<T> {
  return { data, source: 'snapshot', asOf: snapshot.asOf, block: snapshot.block }
}
const fee = (m: Meta) => m.protocol?.buyFeeBps ?? snapshot.buyFeeBps

function snapSummary(t: Snapshot['tokens'][number]): TokenSummary {
  const { buckets, trades, ...summary } = t
  void buckets; void trades
  return summary
}

function normalise(address: string): string | null {
  return isAddress(address, { strict: false }) ? address.toLowerCase() : null
}

export async function getTokens(): Promise<DataResult<TokenList>> {
  const r = await ask<Meta & { gradPadTokens: Row[] }>(TOKENS)
  if (r) return fromLive(r, { tokens: r.json.gradPadTokens.map(toSummary), buyFeeBps: fee(r.json) })
  return fromSnapshot({ tokens: snapshot.tokens.map(snapSummary).sort((a, b) => b.createdAt - a.createdAt), buyFeeBps: snapshot.buyFeeBps })
}

export async function getToken(address: string, opts: { snapshot?: boolean } = {}): Promise<DataResult<TokenPage> | null> {
  const id = normalise(address)
  if (!id) return null
  const r = opts.snapshot ? null : await ask<Meta & { gradPadToken: Row | null }>(TOKEN, { id })
  if (r) {
    const t = r.json.gradPadToken
    if (!t) return null
    const token: TokenDetail = { ...toSummary(t), buckets: (t.buckets as Row[]).map(toBucket), chart: (t.chart as Row[]).map(toTrade).reverse() }
    return fromLive(r, { token, buyFeeBps: fee(r.json) })
  }
  const s = snapshot.tokens.find(t => t.id === id)
  if (!s) return null
  return fromSnapshot({ token: { ...snapSummary(s), buckets: s.buckets, chart: s.trades.slice(-500) }, buyFeeBps: snapshot.buyFeeBps })
}

export async function getProfile(address: string): Promise<DataResult<Profile>> {
  const id = normalise(address)
  if (!id) return fromSnapshot({ created: [], trades: [] })
  const r = await ask<Meta & { gradPadTokens: Row[]; trades: Row[] }>(PROFILE, { id })
  if (r) {
    return fromLive(r, {
      created: r.json.gradPadTokens.map(toSummary),
      trades: r.json.trades.map(t => ({ ...toTrade(t), token: t.token as ProfileTrade['token'] })),
    })
  }
  return fromSnapshot({
    created: snapshot.tokens.filter(t => t.creator === id).map(snapSummary),
    trades: snapshot.tokens
      .flatMap(t => t.trades.filter(x => x.trader === id).map(x => ({ ...x, token: { id: t.id, name: t.name, symbol: t.symbol } })))
      .sort((a, b) => b.timestamp - a.timestamp),
  })
}
