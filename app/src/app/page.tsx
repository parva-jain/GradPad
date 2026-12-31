import Link from 'next/link'
import { Emblem } from '@/components/brand/Emblem'
import { EngravedCurve } from '@/components/brand/EngravedCurve'
import { TokenGrid } from '@/components/discover/TokenGrid'
import { SourceNote } from '@/components/layout/SourceNote'
import { LinkButton } from '@/components/ui/controls'
import { getToken, getTokens } from '@/lib/data/source'
import type { DataResult, TokenSummary } from '@/lib/data/types'
import { displayName, formatPercent, formatUsdc } from '@/lib/format'
import { pickFeatured } from '@/lib/market/featured'
import { marketOf, progress, raised } from '@/lib/market/math'

export const revalidate = 15

const ABNI = '0x767aea0bafc61da25a0f8ac6b29d175857a81c88'
const STEPS = [
  { title: 'Launch', body: 'The creator sets supply, allocations and vesting. No liquidity needed.' },
  { title: 'Trade', body: 'Each buy moves the price up the curve. Each sell moves it down.' },
  { title: 'Graduate', body: 'At its USDC target, the token moves to a Uniswap V2 pool and the LP tokens are burned.' },
]

function Featured({ token, href, result, example }: { token: TokenSummary; href: string; result: DataResult<unknown>; example: boolean }) {
  const market = marketOf(token)
  const share = progress(market)
  return (
    <Link href={href} className="block min-w-0 rounded-lg border bg-panel p-5 transition-colors hover:border-gold sm:p-7">
      <div className="mb-4 flex items-center gap-4">
        <Emblem address={token.id} size={56} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-serif text-2xl"><bdi>{displayName(token)}</bdi></h2>
          <p className="text-muted">{token.symbol}, {example ? 'a saved example' : 'closest to graduating'}</p>
        </div>
        <span className="tnum font-serif text-4xl text-gold">{formatPercent(share, 0)}</span>
      </div>
      <EngravedCurve animate virtual={Number(token.virtualReserve) / 1e6} target={Number(token.graduationThreshold) / 1e6} raised={Number(raised(market)) / 1e6}
        label={`${formatPercent(share, 0)} of the way to graduation`} />
      <p className="tnum mt-4 text-muted">{formatUsdc(raised(market))} of {formatUsdc(BigInt(token.graduationThreshold))} USDC raised</p>
      <SourceNote source={result.source} asOf={result.asOf} />
    </Link>
  )
}

export default async function Home() {
  const list = await getTokens()
  const picked = pickFeatured(list.data.tokens)
  // With nothing near graduation, use the saved ABNI example so the demo still has a finish to reach.
  const saved = picked ? null : (await getToken(ABNI, { snapshot: true }))!
  const token = saved ? saved.data.token : list.data.tokens.find(t => t.id === picked)!
  const href = picked ? `/token/${picked}` : `/token/${ABNI}?snapshot=1`

  return (
    <>
      <section className="shell grid items-center gap-12 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div>
          <h1 className="font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl">Launch a token with no upfront capital.</h1>
          <p className="mt-6 max-w-lg text-lg text-muted">
            Every token starts on a bonding curve. When enough USDC comes in, it graduates to Uniswap and its liquidity is locked for good.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href={href} size="lg">Try a trade</LinkButton>
            <LinkButton href="/how-its-built" size="lg" variant="secondary">See how it&apos;s built</LinkButton>
          </div>
          <p className="mt-4 text-sm text-muted">No wallet needed. The demo uses pretend USDC.</p>
        </div>
        <Featured token={token} href={href} result={saved ?? list} example={!!saved} />
      </section>

      <section aria-label="How it works" className="shell pt-20">
        <ol className="grid gap-x-10 gap-y-8 border-t pt-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span aria-hidden="true" className="font-serif text-4xl leading-none text-gold italic">{i + 1}</span>
              <div><h2 className="font-serif text-2xl leading-tight">{s.title}</h2><p className="mt-2 text-muted">{s.body}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <TokenGrid initial={list} />

      <section className="shell pt-20">
        <div className="flex flex-wrap items-center justify-between gap-6 border-y py-10">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl">Built from the contracts up</h2>
            <p className="mt-2 text-muted">Upgradeable Solidity contracts, a subgraph, and AI agents that traded these tokens on Base mainnet.</p>
          </div>
          <LinkButton href="/how-its-built" variant="secondary">See how it&apos;s built</LinkButton>
        </div>
      </section>
    </>
  )
}
