/** Kept apart from the ABIs so pages can link to contracts without loading them. */
export const ADDRESSES = {
  GradPadFactory: '0xc2aae1bdfb4d178b8a0d72750e10ffb98813948a',
  MockUSDC: '0x7b851635eea924e8501e733909fcf91ab1b98348',
  UniswapV2Router: '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24',
} as const satisfies Record<string, `0x${string}`>
