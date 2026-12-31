import Link from 'next/link'
import { useId } from 'react'
import { cn } from '@/lib/utils'

const base = 'inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition-colors disabled:border-line disabled:bg-raised disabled:text-muted'
const variants = {
  primary: 'border-gold bg-gold text-on-gold hover:border-gold-bright hover:bg-gold-bright',
  secondary: 'border-line-strong text-ink hover:border-gold hover:text-gold',
}
const sizes = { sm: 'min-h-9 px-3.5 text-sm', md: 'min-h-11 px-5', lg: 'min-h-12 px-6 text-lg' }

interface Look { variant?: keyof typeof variants; size?: keyof typeof sizes }

export function Button({ variant = 'primary', size = 'md', className, ...props }: Look & React.ComponentProps<'button'>) {
  return <button type="button" className={cn(base, variants[variant], sizes[size], className)} {...props} />
}

export function LinkButton({ variant = 'primary', size = 'md', className, ...props }: Look & React.ComponentProps<typeof Link>) {
  return <Link className={cn(base, variants[variant], sizes[size], className)} {...props} />
}

export const inputClass = 'block min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-page px-3 text-ink placeholder:text-muted aria-invalid:border-coral'

export function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => React.ReactNode
}) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm text-muted">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={cn('mt-1.5 text-sm', error ? 'text-coral' : 'text-muted')}>{note}</p>}
    </div>
  )
}

/** Native radio buttons, so arrow keys and screen readers work without extra code. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: {
  label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void; className?: string
}) {
  const name = useId()
  return (
    <fieldset className={cn('flex rounded-lg border border-line p-1', className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(o => (
        <label key={o.value} className="relative flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-3.5 text-sm text-muted transition-colors hover:text-ink has-checked:bg-raised has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-gold">
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="absolute inset-0 cursor-pointer opacity-0" />
          {o.label}
        </label>
      ))}
    </fieldset>
  )
}
