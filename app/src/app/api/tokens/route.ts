import { getTokens } from '@/lib/data/source'

export async function GET() {
  return Response.json(await getTokens())
}
