import { parseAbi } from 'viem'

export const mockUsdcAbi = parseAbi(['function mint(uint256 amount)', 'function mintedToday(address account) view returns (uint256)'])
export const curvePoolAbi = parseAbi(['struct Pool { uint256 reserve0; uint256 reserve1; uint256 k; uint256 lastUpdated; }', 'function getPool() view returns (Pool)'])
export const uniswapPairAbi = parseAbi(['function getReserves() view returns (uint112, uint112, uint32)'])
export const uniswapFactoryAbi = parseAbi(['function getPair(address, address) view returns (address)'])
export const phaseAbi = parseAbi(['function bondingPhase() view returns (bool)'])
export const claimAbi = parseAbi(['function claimBucket(uint256 bucketIndex)'])
export const launchAbi = parseAbi([
  'struct Bucket { string name; uint256 basisPoints; address recipient; uint256 cliff; uint256 vestingDuration; bool isLiquidity; }',
  'function createGPToken(string name, string symbol, uint256 totalSupply, Bucket[] buckets, uint256 graduationThreshold, uint256 virtualAssetReserve, bytes32 salt) returns (address)',
  'event GPTokenCreated(address indexed token, address indexed creator, string name, string symbol, uint256 totalSupply)',
])
