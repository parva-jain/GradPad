import { getProfile } from '@/lib/data/source'

export async function GET(_: Request, { params }: { params: Promise<{ address: string }> }) {
  return Response.json(await getProfile((await params).address))
}
