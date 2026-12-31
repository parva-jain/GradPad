'use client'

import { useMemo } from 'react'
import { useReadContract } from 'wagmi'
import { base } from 'wagmi/chains'
import { ADDRESSES } from '@/lib/addresses'
import type { TokenDetail } from '@/lib/data/types'
import type { Market } from '@/lib/market/math'
import { curvePoolAbi, phaseAbi, uniswapPairAbi } from '@/lib/wallet/abis'

/**
 * The market as it stands on-chain, for real quotes. The index can trail a trade by
 * seconds, and a minimum worked out from an old price would protect nobody.
 */
export function usePool(token: TokenDetail) {
  const curve = token.bondingPhase
  const shared = { chainId: base.id, query: { refetchInterval: 10_000 } } as const
  const phase = useReadContract({ ...shared, address: token.id as `0x${string}`, abi: phaseAbi, functionName: 'bondingPhase', query: { ...shared.query, enabled: curve } })
  const pool = useReadContract({ ...shared, address: token.bcPair as `0x${string}`, abi: curvePoolAbi, functionName: 'getPool', query: { ...shared.query, enabled: curve } })
  const pair = useReadContract({ ...shared, address: (token.uniswapPair ?? undefined) as `0x${string}` | undefined, abi: uniswapPairAbi, functionName: 'getReserves', query: { ...shared.query, enabled: !curve && !!token.uniswapPair } })

  const market = useMemo((): Market | null => {
    if (curve) {
      return pool.data ? {
        kind: 'curve', tokenReserve: pool.data.reserve0, assetReserve: pool.data.reserve1, k: pool.data.k,
        virtualReserve: BigInt(token.virtualReserve), threshold: BigInt(token.graduationThreshold),
      } : null
    }
    if (!pair.data) return null
    const [a, b] = token.id.toLowerCase() < ADDRESSES.MockUSDC.toLowerCase() ? [pair.data[0], pair.data[1]] : [pair.data[1], pair.data[0]]
    return { kind: 'pool', tokenReserve: a, assetReserve: b }
  }, [curve, pool.data, pair.data, token.id, token.virtualReserve, token.graduationThreshold])

  return {
    market,
    failed: curve ? pool.isError : pair.isError,
    /** Graduated on-chain, but the index has not caught up with the new pool. */
    moving: curve && phase.data === false,
    refetch: async () => { await Promise.all(curve ? [pool.refetch(), phase.refetch()] : [pair.refetch()]) },
  }
}
