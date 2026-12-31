'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { TokenCard } from '@/components/discover/TokenCard'
import { SourceNote } from '@/components/layout/SourceNote'
import { Button, LinkButton } from '@/components/ui/controls'
import { EmptyState, Panel, Skeleton } from '@/components/ui/Panel'
import type { DataResult, Profile, ProfileTrade } from '@/lib/data/types'
import { displayName, formatCompact, formatDate, formatUsd } from '@/lib/format'
import { requestConnect, useWalletStatus } from '@/lib/wallet/status'

function netBought(trades: ProfileTrade[]) {
  const by = new Map<string, { token: ProfileTrade['token']; tokens: number; spent: number }>()
  for (const t of trades) {
    const row = by.get(t.token.id) ?? { token: t.token, tokens: 0, spent: 0 }
    row.tokens += t.isBuy ? t.tokens : -t.tokens
    row.spent += t.isBuy ? t.usdc : -t.usdc
    by.set(t.token.id, row)
  }
  return [...by.values()]
}

const cells = '[&_td]:border-t [&_td]:py-2.5 [&_th]:pb-3 [&_th]:text-sm [&_th]:font-normal [&_th]:text-muted'
const TokenLink = ({ token }: { token: ProfileTrade['token'] }) => <Link href={`/token/${token.id}`} className="underline decoration-line-strong underline-offset-4 hover:text-gold">{displayName(token)}</Link>

function Loaded({ profile }: { profile: DataResult<Profile> }) {
  const { created, trades } = profile.data
  return (
    <div className="space-y-5">
      <SourceNote source={profile.source} asOf={profile.asOf} />
      <Panel title="Net bought on GradPad">
        <p className="-mt-3 mb-5 text-sm text-muted">Buys minus sells. Transfers and claims are not counted, so this can differ from your wallet balance.</p>
        {trades.length === 0 ? <p className="text-muted">No trades from this wallet yet.</p> : (
          <table className={`tnum w-full text-left ${cells}`}>
            <thead><tr><th>Token</th><th className="text-right">Tokens</th><th className="text-right">USDC spent</th></tr></thead>
            <tbody>{netBought(trades).map(r => <tr key={r.token.id}><td><TokenLink token={r.token} /></td><td className="text-right">{formatCompact(r.tokens)}</td><td className="text-right">{r.spent < 0 ? `-${formatUsd(-r.spent)}` : formatUsd(r.spent)}</td></tr>)}</tbody>
          </table>
        )}
      </Panel>
      {trades.length > 0 && (
        <Panel title="Trade history">
          <table className={`tnum w-full text-left ${cells}`}>
            <thead><tr><th>Token</th><th>Side</th><th className="text-right">USDC</th><th className="text-right max-sm:hidden">Date</th></tr></thead>
            <tbody>{trades.map(t => <tr key={t.id}><td><TokenLink token={t.token} /></td><td className={t.isBuy ? 'text-sage' : 'text-coral'}>{t.isBuy ? 'Buy' : 'Sell'}</td><td className="text-right">{formatUsd(t.usdc)}</td><td className="text-right text-muted max-sm:hidden">{formatDate(t.timestamp)}</td></tr>)}</tbody>
          </table>
        </Panel>
      )}
      <section>
        <h2 className="mt-10 mb-5 font-serif text-3xl">Tokens you created</h2>
        {created.length === 0 ? <EmptyState title="None yet" body="Tokens you launch from this wallet appear here." action={<LinkButton href="/create" variant="secondary">Create a token</LinkButton>} />
          : <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-5">{created.map(t => <TokenCard key={t.id} token={t} />)}</div>}
      </section>
    </div>
  )
}

function Fetch({ address }: { address: string }) {
  const [profile, setProfile] = useState<DataResult<Profile> | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const stop = new AbortController()
    fetch(`/api/profile/${address}`, { signal: stop.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setProfile).catch(() => { if (!stop.signal.aborted) setProfile('error') })
    return () => stop.abort()
  }, [address, attempt])
  if (profile === null) return <Skeleton className="h-72" />
  if (profile === 'error') return <EmptyState title="Your profile did not load" body="Something failed on our side." action={<Button onClick={() => { setProfile(null); setAttempt(a => a + 1) }}>Try again</Button>} />
  return <Loaded profile={profile} />
}

export function ProfileView() {
  const { state, address } = useWalletStatus()
  if (state === 'unknown') return <Skeleton className="h-72" />
  if (state === 'connected' && address) return <Fetch key={address} address={address} />
  return (
    <EmptyState title="Connect a wallet to see its history" body="Your profile lists the tokens you traded and created. Without a wallet, you can still try the trading demo on any token."
      action={<div className="flex flex-wrap gap-3"><Button onClick={requestConnect}>Connect wallet</Button><LinkButton href="/" variant="secondary">See tokens</LinkButton></div>} />
  )
}
