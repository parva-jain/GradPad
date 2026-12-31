import { beforeEach, expect, test, vi } from 'vitest'
import snapshot from './snapshot.json'
import { clearLastGood, getToken, getTokens } from './source'

const ABNI = '0x767aea0bafc61da25a0f8ac6b29d175857a81c88'
const NOW = Math.floor(Date.now() / 1000)
const HEAD = snapshot.block + 1
const live = {
  _meta: { block: { number: HEAD, timestamp: NOW } }, protocol: { buyFeeBps: 100 },
  gradPadTokens: [{
    id: '0x1', name: 'A', symbol: 'A', creator: '0x2', createdAt: '10', bondingPhase: true, graduatedAt: null, bcPair: '0x3', uniswapPair: null,
    totalSupply: '1', graduationThreshold: '2', virtualReserve: '3', curveK: '4', tokenReserve: '5', assetReserve: '6',
    uniTokenReserve: null, uniAssetReserve: null, totalVolume: '12.5', tradeCount: '2', sparkline: [{ spotPriceAfter: '2' }, { spotPriceAfter: '1' }],
  }],
}
const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }))

beforeEach(() => { clearLastGood(); vi.unstubAllGlobals(); vi.stubEnv('SUBGRAPH_URL', 'https://example.test') })

test('maps a live response', async () => {
  vi.stubGlobal('fetch', reply({ data: live }))
  const r = await getTokens()
  expect(r).toMatchObject({ source: 'live', block: HEAD, asOf: NOW, data: { buyFeeBps: 100 } })
  expect(r.data.tokens[0]).toMatchObject({ createdAt: 10, totalVolume: 12.5, tradeCount: 2, tokenReserve: '5', sparkline: [1, 2] })
})

test.each([
  ['200 with a message', reply({ message: 'Not found' })],
  ['GraphQL errors', reply({ errors: [{ message: 'x' }] })],
  ['a server error', reply({}, 500)],
  ['a network failure or timeout', vi.fn(async () => { throw new Error('down') })],
])('%s falls back to the snapshot', async (_, f) => {
  vi.stubGlobal('fetch', f)
  const r = await getTokens()
  expect(r.source).toBe('snapshot')
  expect(r.data.tokens).toHaveLength(24)
})

test('prefers the last good response to the snapshot', async () => {
  vi.stubGlobal('fetch', reply({ data: live }))
  const first = await getTokens()
  vi.stubGlobal('fetch', reply({ message: 'Not found' }))
  expect(await getTokens()).toMatchObject({ source: 'cached', asOf: first.asOf, block: HEAD })
})

test('addresses: mixed case works, malformed and unknown are null', async () => {
  const f = reply({ message: 'Not found' })
  vi.stubGlobal('fetch', f)
  expect((await getToken('0x767AeA0baFC61dA25A0F8aC6b29D175857A81c88'))?.data.token.symbol).toBe('ABNI')
  f.mockClear()
  expect(await getToken('0x123')).toBeNull()
  expect(await getToken('"} evil')).toBeNull()
  expect(f).not.toHaveBeenCalled()
  expect(await getToken('0x' + '9'.repeat(40))).toBeNull()
})

test('snapshot option makes no request', async () => {
  const f = reply({})
  vi.stubGlobal('fetch', f)
  expect((await getToken(ABNI, { snapshot: true }))?.source).toBe('snapshot')
  expect(f).not.toHaveBeenCalled()
})

test('old data is never labelled live, even when the request succeeds', async () => {
  vi.stubGlobal('fetch', reply({ data: { ...live, _meta: { block: { number: HEAD, timestamp: NOW - 3600 } } } }))
  expect(await getTokens()).toMatchObject({ source: 'cached', asOf: NOW - 3600 })
})

test.each([
  ['an index still catching up to the snapshot', { number: snapshot.block - 1, timestamp: NOW }],
  ['an index that cannot say how old its data is', { number: HEAD, timestamp: null }],
])('%s is not used', async (_, block) => {
  vi.stubGlobal('fetch', reply({ data: { ...live, _meta: { block } } }))
  const r = await getTokens()
  expect(r.source).toBe('snapshot')
  expect(r.data.tokens).toHaveLength(24)
})
