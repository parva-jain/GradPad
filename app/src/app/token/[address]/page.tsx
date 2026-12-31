import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { isAddress } from 'viem'
import { Launching } from '@/components/token/Launching'
import { TokenView } from '@/components/token/TokenView'
import { getToken } from '@/lib/data/source'
import { displayName } from '@/lib/format'

const load = cache(async (address: string, snapshot: boolean) => getToken(address, { snapshot }))

async function read(props: PageProps<'/token/[address]'>) {
  const snapshot = (await props.searchParams).snapshot === '1'
  return { snapshot, page: await load((await props.params).address, snapshot) }
}

export async function generateMetadata(props: PageProps<'/token/[address]'>): Promise<Metadata> {
  const { page } = await read(props)
  if (!page) return { title: 'Token not found' }
  const name = displayName(page.data.token)
  return { title: `${name} (${page.data.token.symbol})`, description: `Trade ${name} on its bonding curve, with or without a wallet.` }
}

export default async function TokenRoute(props: PageProps<'/token/[address]'>) {
  const { page, snapshot } = await read(props)
  if (!page) {
    const address = (await props.params).address
    if ((await props.searchParams).launched && isAddress(address, { strict: false })) return <Launching address={address} />
    notFound()
  }
  return <TokenView initial={page} snapshot={snapshot} />
}
