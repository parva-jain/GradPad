/** Prints the seeding agents' public addresses. Never prints keys. Run: npx tsx scripts/list-agents.ts */
import { readFileSync } from 'node:fs'
import { privateKeyToAccount } from 'viem/accounts'

const NAMES = ['DegenBot', 'AlphaSeeker', 'MomentumTrader', 'WhaleBot', 'FlipperAI', 'BaseNative']
const line = readFileSync('.env.local', 'utf8').split('\n').find(l => l.startsWith('SEED_PRIVATE_KEYS='))
const keys = (line ?? '').slice('SEED_PRIVATE_KEYS='.length).replace(/["']/g, '').split(',').map(k => k.trim()).filter(Boolean)
keys.forEach((k, i) => {
  try {
    console.log(NAMES[i % 6], privateKeyToAccount((k.startsWith('0x') ? k : `0x${k}`) as `0x${string}`).address.toLowerCase())
  } catch { console.log(NAMES[i % 6], 'invalid key') }
})
