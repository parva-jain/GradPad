const SUMMARY = `
  id name symbol creator createdAt bondingPhase graduatedAt bcPair uniswapPair totalSupply
  graduationThreshold virtualReserve curveK tokenReserve assetReserve uniTokenReserve uniAssetReserve
  totalVolume tradeCount
  sparkline: trades(first: 24, orderBy: timestamp, orderDirection: desc) { spotPriceAfter }
`
const TRADE = `id trader isBuy amountIn amountOut price spotPriceAfter timestamp phase`
const META = `_meta { block { number timestamp } } protocol(id: "gradpad") { buyFeeBps }`

export const TOKENS = `{ ${META} gradPadTokens(first: 200, orderBy: createdAt, orderDirection: desc) { ${SUMMARY} } }`

export const TOKEN = `query ($id: ID!) { ${META} gradPadToken(id: $id) { ${SUMMARY}
  buckets(orderBy: index) { index name basisPoints recipient cliff vestingDuration isLiquidity totalClaimed }
  chart: trades(first: 500, orderBy: timestamp, orderDirection: desc) { ${TRADE} }
} }`

export const PROFILE = `query ($id: Bytes!) { ${META}
  gradPadTokens(where: { creator: $id }, first: 100, orderBy: createdAt, orderDirection: desc) { ${SUMMARY} }
  trades(where: { trader: $id }, first: 1000, orderBy: timestamp, orderDirection: desc) { ${TRADE} token { id name symbol } } }`
