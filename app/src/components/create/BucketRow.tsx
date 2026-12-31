import { Field, inputClass } from '@/components/ui/controls'
import { CLIFFS, VESTS, type LaunchBucket } from '@/lib/create'
import { formatDuration } from '@/lib/format'

interface Props { bucket: LaunchBucket; index: number; errors: Partial<Record<string, string>>; onChange: (next: LaunchBucket) => void; onRemove: () => void }

export function BucketRow({ bucket: b, index, errors, onChange, onRemove }: Props) {
  const share = (
    <Field label="Share, %" error={errors[`bucket.${index}.share`]}>
      {p => <input {...p} type="number" min={0} max={100} step={0.01} value={b.basisPoints / 100} className={`${inputClass} tnum`}
        onChange={e => onChange({ ...b, basisPoints: Math.round((Number(e.target.value) || 0) * 100) })} />}
    </Field>
  )
  if (b.isLiquidity) {
    return (
      <li className="grid gap-4 border-t pt-5 sm:grid-cols-[1fr_8rem]">
        <div><p>Liquidity</p><p className="mt-1 text-sm text-muted">Sold on the bonding curve. What is left moves to Uniswap at graduation.</p></div>
        {share}
      </li>
    )
  }
  const durations = (label: string, options: number[], key: 'cliff' | 'vestingDuration') => (
    <Field label={label}>
      {p => <select {...p} value={b[key]} onChange={e => onChange({ ...b, [key]: Number(e.target.value) })} className={inputClass}>
        {options.map(o => <option key={o} value={o}>{o === 0 ? 'None' : formatDuration(o)}</option>)}
      </select>}
    </Field>
  )
  return (
    <li className="border-t pt-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field label="Name" error={errors[`bucket.${index}.name`]}>
          {p => <input {...p} value={b.name} maxLength={32} onChange={e => onChange({ ...b, name: e.target.value })} className={inputClass} />}
        </Field>
        {share}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">{durations('Locked for', CLIFFS, 'cliff')}{durations('Then unlocks over', VESTS, 'vestingDuration')}</div>
      <div className="mt-4">
        <Field label="Recipient wallet" error={errors[`bucket.${index}.recipient`]}>
          {p => <input {...p} value={b.recipient} placeholder="0x…" autoComplete="off" spellCheck={false} onChange={e => onChange({ ...b, recipient: e.target.value.trim() })} className={inputClass} />}
        </Field>
      </div>
      <button type="button" onClick={onRemove} className="mt-3 min-h-6 text-sm text-muted underline underline-offset-4 hover:text-ink">Remove {b.name || 'share'}</button>
    </li>
  )
}
