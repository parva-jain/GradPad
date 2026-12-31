'use client'

import { useMemo } from 'react'
import { zeroAddress } from 'viem'
import { useReadContract } from 'wagmi'
import { base } from 'wagmi/chains'
import { ADDRESSES } from '@/lib/addresses'
import type { TokenDetail } from '@/lib/data/types'
import type { Market } from '@/lib/market/math'
import { curvePoolAbi, phaseAbi, uniswapFactoryAbi, uniswapPairAbi } from '@/lib/wallet/abis'

/**
 * The market as it stands on-chain, for real quotes. The index can trail by seconds, or by
 * hours after a new deployment, and a minimum worked out from an old price would protect nobody.
 * So the phase and the pool address are read here too, not taken from the index.
 */
export function usePool(token: TokenDetail) {
  const shared = { chainId: base.id, query: { refetchInterval: 10_000 } } as const
  const phase = useReadContract({ ...shared, address: token.id as `0x${string}`, abi: phaseAbi, functionName: 'bondingPhase', query: { ...shared.query, enabled: token.bondingPhase } })
  // Graduation is one-way, so a graduated token needs no check. Otherwise wait for the answer.
  const curve = token.bondingPhase ? phase.data : false
  const lookup = useReadContract({ ...shared, address: ADDRESSES.UniswapV2Factory, abi: uniswapFactoryAbi, functionName: 'getPair', args: [token.id as `0x${string}`, ADDRESSES.MockUSDC], query: { ...shared.query, enabled: curve === false && !token.uniswapPair } })
  const pairAddress = (token.uniswapPair ?? (lookup.data === zeroAddress ? undefined : lookup.data)) as `0x${string}` | undefined
  const pool = useReadContract({ ...shared, address: token.bcPair as `0x${string}`, abi: curvePoolAbi, functionName: 'getPool', query: { ...shared.query, enabled: curve === true } })
  const pair = useReadContract({ ...shared, address: pairAddress, abi: uniswapPairAbi, functionName: 'getReserves', query: { ...shared.query, enabled: curve === false && !!pairAddress } })

  const market = useMemo((): Market | null => {
    if (curve === undefined) return null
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
    failed: phase.isError || lookup.isError || (curve ? pool.isError : pair.isError),
    refetch: async () => { await Promise.all(curve ? [pool.refetch(), phase.refetch()] : pairAddress ? [pair.refetch()] : [lookup.refetch()]) },
  }
}
