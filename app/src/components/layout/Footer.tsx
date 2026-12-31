import { ADDRESSES } from '@/lib/addresses'
import { basescan, REPO } from '@/lib/links'

export function Footer() {
  return (
    <footer className="mt-24 border-t max-md:mb-14">
      <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-8 text-sm text-muted">
        <p>A portfolio project. Test USDC has no value.</p>
        <nav aria-label="Project links" className="flex gap-6">
          <a href={REPO} className="py-1 hover:text-ink">GitHub</a>
          <a href={basescan(ADDRESSES.GradPadFactory)} className="py-1 hover:text-ink">Contracts on Basescan</a>
        </nav>
      </div>
    </footer>
  )
}
