import type { Metadata } from 'next'
import { CreateForm } from '@/components/create/CreateForm'

export const metadata: Metadata = { title: 'Create a token', description: 'Set the supply split and vesting for a new token, and see its curve before you launch.' }

export default function CreatePage() {
  return (
    <div className="shell py-10 sm:py-14">
      <h1 className="font-serif text-5xl">Create a token</h1>
      <p className="mt-3 mb-9 max-w-xl text-lg text-muted">Choose who gets what, and when. You can try everything here without a wallet.</p>
      <CreateForm />
    </div>
  )
}
