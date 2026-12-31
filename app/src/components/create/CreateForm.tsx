'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { EngravedCurve } from '@/components/brand/EngravedCurve'
import { AllocationBars } from '@/components/token/AllocationBars'
import { Button, Field, inputClass } from '@/components/ui/controls'
import { Panel, Skeleton } from '@/components/ui/Panel'
import { bucket, MAX_BUCKETS, PRESETS, SUPPLY, TARGET, validateLaunch, VIRTUAL, type LaunchBucket, type LaunchForm } from '@/lib/create'
import { formatPrice } from '@/lib/format'
import { requestConnect, useWalletStatus } from '@/lib/wallet/status'
import { BucketRow } from './BucketRow'

const LaunchButton = dynamic(() => import('./LaunchButton'), { ssr: false, loading: () => <Skeleton className="h-12 w-40" /> })

export function CreateForm() {
  const wallet = useWalletStatus()
  const [form, setForm] = useState<LaunchForm>({ name: '', symbol: '', buckets: [...PRESETS[0].buckets] })
  const [checked, setChecked] = useState(false)
  const all = validateLaunch(form)
  const errors = checked ? all : { total: all.total }
  const setBuckets = (f: (b: LaunchBucket[]) => LaunchBucket[]) => setForm(x => ({ ...x, buckets: f(x.buckets) }))

  function check() {
    setChecked(true)
    if (Object.keys(all).length === 0) return true
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return false
  }

  const onCurve = form.buckets.find(b => b.isLiquidity)?.basisPoints ?? 0
  const supply = (Number(SUPPLY) / 1e18) * (onCurve / 10_000)
  const [virtual, target] = [Number(VIRTUAL) / 1e6, Number(TARGET) / 1e6]
  const opening = supply > 0 ? virtual / supply : 0
  const final = opening * ((virtual + target) / virtual) ** 2

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="space-y-5">
        <Panel title="Token">
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <Field label="Name" error={errors.name}>
              {p => <input {...p} value={form.name} maxLength={32} autoComplete="off" onChange={e => setForm({ ...form, name: e.target.value })} className={inputClass} />}
            </Field>
            <Field label="Symbol" error={errors.symbol}>
              {p => <input {...p} value={form.symbol} maxLength={8} autoComplete="off" spellCheck={false} onChange={e => setForm({ ...form, symbol: e.target.value.toUpperCase() })} className={inputClass} />}
            </Field>
          </div>
          <p className="mt-4 text-sm text-muted">Supply is fixed at 1 billion. The token graduates when 5,000 USDC has been raised.</p>
        </Panel>

        <Panel title="Allocation">
          <div className="mb-5">
            <p className="mb-2 text-sm text-muted">Start from</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map(p => <Button key={p.id} size="sm" variant="secondary" onClick={() => setBuckets(() => [...p.buckets])}>{p.label}</Button>)}
            </div>
          </div>
          <ul className="space-y-5">
            {form.buckets.map((b, i) => (
              <BucketRow key={i} bucket={b} index={i} errors={errors} onChange={next => setBuckets(x => x.map((y, n) => (n === i ? next : y)))} onRemove={() => setBuckets(x => x.filter((_, n) => n !== i))} />
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t pt-5">
            <Button size="sm" variant="secondary" disabled={form.buckets.length >= MAX_BUCKETS} onClick={() => setBuckets(b => [...b, bucket('Community', 0)])}>Add a share</Button>
            <p role="status" className="text-sm text-coral">{errors.total}</p>
          </div>
        </Panel>
      </div>

      <div className="min-w-0">
        <div className="lg:sticky lg:top-5">
          <Panel title="Preview">
            <h3 className="truncate font-serif text-3xl"><bdi>{form.name.trim() || 'Your token'}</bdi></h3>
            <p className="text-muted">{form.symbol || 'SYMBOL'}. Your emblem is created at launch.</p>
            <EngravedCurve className="my-5" virtual={virtual} target={target} raised={0} label="The bonding curve your token will follow" />
            <dl data-testid="prices" className="tnum mb-6 space-y-2 text-sm [&>div]:flex [&>div]:justify-between [&_dt]:text-muted">
              <div><dt>Opening price</dt><dd>{formatPrice(opening)}</dd></div>
              <div><dt>Price at graduation</dt><dd>{formatPrice(final)}</dd></div>
            </dl>
            <AllocationBars buckets={form.buckets} />
            <div className="mt-6 border-t pt-6">
              {wallet.state === 'connected' && wallet.address ? <LaunchButton form={form} account={wallet.address} check={check} />
                : <Button size="lg" onClick={requestConnect} disabled={wallet.state === 'unknown'}>Connect a wallet to launch</Button>}
              <p className="mt-3 text-sm text-muted">Launching is a real transaction on Base and costs a small network fee.</p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
