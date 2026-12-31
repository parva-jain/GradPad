export type DataSource = 'live' | 'cached' | 'snapshot'

export interface DataResult<T> {
  data: T
  source: DataSource
  /** Unix seconds when the data was read. */
  asOf: number
  block: number | null
}

/** Reserves are raw integers as decimal strings: USDC has 6 decimals, tokens 18. */
export interface TokenSummary {
  id: string
  name: string
  symbol: string
  creator: string
  createdAt: number
  bondingPhase: boolean
  graduatedAt: number | null
  bcPair: string
  uniswapPair: string | null
  totalSupply: string
  graduationThreshold: string
  virtualReserve: string
  curveK: string
  tokenReserve: string
  assetReserve: string
  uniTokenReserve: string | null
  uniAssetReserve: string | null
  totalVolume: number
  tradeCount: number
  /** Spot prices, oldest to newest, at most 24. */
  sparkline: number[]
}

export interface Bucket {
  index: number
  name: string
  basisPoints: number
  recipient: string
  cliff: number
  vestingDuration: number
  isLiquidity: boolean
  /** Raw, 18 decimals. */
  totalClaimed: string
}

export interface Trade {
  id: string
  trader: string
  isBuy: boolean
  usdc: number
  tokens: number
  price: number
  spotPriceAfter: number
  timestamp: number
  phase: 'bonding' | 'uniswap'
}

export interface TokenDetail extends TokenSummary {
  buckets: Bucket[]
  /** Newest 500 trades, oldest first. */
  chart: Trade[]
}

export interface ProfileTrade extends Trade {
  token: { id: string; name: string; symbol: string }
}

export interface Profile {
  created: TokenSummary[]
  trades: ProfileTrade[]
}

export interface TokenList { tokens: TokenSummary[]; buyFeeBps: number }
export interface TokenPage { token: TokenDetail; buyFeeBps: number }

export interface Snapshot {
  asOf: number
  block: number
  buyFeeBps: number
  /** `trades` is the full history, oldest first. */
  tokens: (TokenSummary & { buckets: Bucket[]; trades: Trade[] })[]
}
