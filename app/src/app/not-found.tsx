import { LinkButton } from '@/components/ui/controls'

export default function NotFound() {
  return (
    <div className="shell flex flex-col items-start gap-5 py-24">
      <h1 className="font-serif text-5xl">Page not found</h1>
      <p className="text-muted">No page or token exists at this address.</p>
      <LinkButton href="/">See all tokens</LinkButton>
    </div>
  )
}
