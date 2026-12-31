import type { Metadata } from 'next'
import { CurveExplorer } from '@/components/built/CurveExplorer'
import { ADDRESSES } from '@/lib/addresses'
import { AGENTS } from '@/lib/agents'
import { shortAddress } from '@/lib/format'
import { basescan, REPO, source } from '@/lib/links'

export const metadata: Metadata = { title: "How it's built", description: 'The contracts, data pipeline and design decisions behind GradPad.' }

const PARTS = [
  { title: 'Contracts', body: 'An upgradeable Solidity factory creates tokens and their curves, takes trades and runs graduation.', file: 'contracts/src/GradPadFactoryV2.sol' },
  { title: 'Subgraph', body: 'Every launch, trade and pool update becomes indexed data: reserves, prices and history.', file: 'subgraph/src/factory.ts' },
  { title: 'Server routes', body: 'The app reads the index on the server and caches it for 15 seconds. If the index is down, it serves a saved snapshot and says so.', file: 'app/src/lib/data/source.ts' },
  { title: 'App', body: 'Quotes are calculated in the browser with the same integer rounding as the contracts, so the demo behaves like the real thing.', file: 'app/src/lib/market/math.ts' },
]

const DECISIONS = [
  { title: 'A virtual reserve instead of seed money', body: 'A new curve starts as if it already held 1,500 USDC. That gives a token a price from its first second without anyone paying for liquidity. The cost shows up at graduation: only real USDC moves to Uniswap, so the pool opens about 23% below the final curve price. The trade panel warns people before a buy that would graduate a token.', file: 'contracts/src/bonding/BCPair.sol' },
  { title: 'Progress counts USDC held, not volume', body: 'Buying and selling back and forth cannot push a token to graduation. Only USDC that stays in the curve counts towards the target.', file: 'contracts/src/GradPadFactoryV2.sol' },
  { title: 'Liquidity nobody can withdraw', body: 'At graduation the Uniswap LP tokens are sent to an address no one controls. Neither the creator nor GradPad can pull the pool.', file: 'contracts/src/GradPadFactoryV1.sol' },
  { title: 'One upgradeable factory, cheap token clones', body: 'The factory sits behind a UUPS proxy. Version 2 added the 1% buy fee without moving any tokens. Each token is a small clone of one implementation, which keeps launches cheap.', file: 'contracts/src/GradPadFactoryV2.sol' },
  { title: 'Reading from an index, not the chain', body: 'Browsing makes no blockchain calls, so pages do not wait on a node. Trades still check the live price: quotes for a connected wallet come from the pool itself, and each trade carries a minimum amount and is simulated before it is signed.', file: 'app/src/lib/wallet/trade.ts' },
]

const Code = ({ file }: { file: string }) => <a href={source(file)} className="text-sm underline decoration-line-strong underline-offset-4 hover:text-gold">{file.split('/').at(-1)}</a>

export default function BuiltPage() {
  return (
    <div className="shell py-10 sm:py-14">
      <h1 className="font-serif text-5xl sm:text-6xl">How it&apos;s built</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        GradPad runs on Base mainnet with test USDC. The <a className="text-ink underline underline-offset-4 hover:text-gold" href={basescan(ADDRESSES.GradPadFactory)}>factory contract (V2)</a> and
        all the <a className="text-ink underline underline-offset-4 hover:text-gold" href={REPO}>source code</a> are public.
      </p>

      <section className="pt-14" aria-labelledby="parts">
        <h2 id="parts" className="font-serif text-4xl">From trade to screen</h2>
        <ol className="mt-6 grid border-t sm:grid-cols-2 lg:grid-cols-4">
          {PARTS.map((p, i) => (
            <li key={p.title} className="border-b py-6 sm:pr-8 lg:border-b-0">
              <h3 className="font-serif text-2xl"><span aria-hidden="true" className="mr-2 text-gold italic">{i + 1}</span>{p.title}</h3>
              <p className="mt-2 mb-3 text-muted">{p.body}</p>
              <Code file={p.file} />
            </li>
          ))}
        </ol>
      </section>

      <section className="grid items-start gap-10 pt-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" aria-labelledby="curve">
        <div>
          <h2 id="curve" className="font-serif text-4xl">The curve</h2>
          <p className="mt-4 text-muted">The pool keeps tokens × USDC constant. Each buy takes tokens out and puts USDC in, so the next token costs a little more.</p>
          <p className="mt-4 text-muted">Drag the slider to the end to graduate a token. The price drops there, as the first decision below explains.</p>
        </div>
        <CurveExplorer />
      </section>

      <section className="pt-16" aria-labelledby="agents">
        <h2 id="agents" className="font-serif text-4xl">The AI traders</h2>
        <p className="mt-4 max-w-2xl text-muted">
          Six agent wallets launched and traded many of the tokens here. A language model with a strategy for each wallet chose many of the trades, and a script made the rest, including the buys that graduated a token. All are real Base transactions, made with test USDC. <Code file="app/scripts/seed.ts" />
        </p>
        <ul className="mt-6 grid gap-x-10 border-t sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map(a => (
            <li key={a.address} className="border-b py-5">
              <h3 className="font-serif text-xl">{a.name}</h3>
              <p className="mt-1 mb-2 text-muted">{a.style}</p>
              <a href={basescan(a.address)} className="tnum text-sm underline decoration-line-strong underline-offset-4 hover:text-gold">{shortAddress(a.address)}</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="pt-16" aria-labelledby="decisions">
        <h2 id="decisions" className="font-serif text-4xl">Decisions</h2>
        <div className="mt-6 border-t">
          {DECISIONS.map(d => (
            <article key={d.title} className="grid gap-x-10 gap-y-2 border-b py-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <h3 className="font-serif text-2xl leading-snug">{d.title}</h3>
              <div><p className="mb-3 max-w-prose text-muted">{d.body}</p><Code file={d.file} /></div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
