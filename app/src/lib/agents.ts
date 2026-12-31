/** Wallets run by app/scripts/seed.ts. Public addresses only; order matches AGENT_DEFS. */
export const AGENTS = [
  { name: 'DegenBot', address: '0xde4d1b2d2bf53830f8a4ef4b7d69a1aaf4e22f5b', style: 'Chases meme tokens, buys large and never sells.' },
  { name: 'AlphaSeeker', address: '0xcc6d939b12a549c554505afb70e13dae0c5089e0', style: 'Looks for early protocol tokens with a clear use case.' },
  { name: 'MomentumTrader', address: '0x4c8f839b1290e8b8659880dac43f48a9e4a92320', style: 'Enters once volume appears and takes partial profits.' },
  { name: 'WhaleBot', address: '0x880f24e23ae0fcb840c6fe5eb512aa8d9a9514c6', style: 'Backs two or three tokens and sizes up aggressively.' },
  { name: 'FlipperAI', address: '0xdf890b1ba5b09f2fa1bf2779cf6f36b5cb38e6a6', style: 'Buys small, waits for a rise, then sells.' },
  { name: 'BaseNative', address: '0x2913d07f0b9a54c9dc978ad3bdac9732fe43db0c', style: 'Supports DeFi and AI projects native to Base.' },
] as const

export function agentFor(address: string): string | null {
  return AGENTS.find(a => a.address === address.toLowerCase())?.name ?? null
}
