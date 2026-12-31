import { parseAbi } from 'viem'

export const mockUsdcAbi = parseAbi(['function mint(uint256 amount)', 'function mintedToday(address account) view returns (uint256)'])
export const claimAbi = parseAbi(['function claimBucket(uint256 bucketIndex)'])
export const launchAbi = parseAbi([
  'struct Bucket { string name; uint256 basisPoints; address recipient; uint256 cliff; uint256 vestingDuration; bool isLiquidity; }',
  'function createGPToken(string name, string symbol, uint256 totalSupply, Bucket[] buckets, uint256 graduationThreshold, uint256 virtualAssetReserve, bytes32 salt) returns (address)',
  'event GPTokenCreated(address indexed token, address indexed creator, string name, string symbol, uint256 totalSupply)',
])
