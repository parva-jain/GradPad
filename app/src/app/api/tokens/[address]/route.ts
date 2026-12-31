import { getToken } from '@/lib/data/source'

export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const snapshot = new URL(req.url).searchParams.get('snapshot') === '1'
  const result = await getToken((await params).address, { snapshot })
  return result ? Response.json(result) : Response.json({ error: 'Token not found' }, { status: 404 })
}
