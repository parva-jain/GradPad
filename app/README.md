# GradPad frontend

Next.js app for the GradPad token launchpad on Base. Every page works without a wallet, and any token can be traded in a demo that uses the contracts' own maths.

## Pages

| Route | What it does |
|---|---|
| `/` | Introduction, featured token and all tokens |
| `/token/[address]` | Price, graduation progress, trades, allocation, and demo or wallet trading |
| `/create` | Set up a token and preview its curve; launching needs a wallet |
| `/how-its-built` | Architecture, curve explorer, AI traders and design decisions |
| `/profile` | A connected wallet's trades and tokens |
| `/faucet` | Mint up to 1,000 test USDC a day |

## Where data comes from

`src/lib/data/source.ts` runs on the server. It reads the subgraph with a 15 second cache, then falls back to the last good response, then to the committed `snapshot.json`. The page says so whenever data is not live, and wallet trading keeps working, because it reads the current price and phase from the contracts.

RPC is used only once a wallet is connected: prices for real trades, balances, allowances, simulation and transactions.

## Environment variables

Set these in `.env.local`. The app runs with none of them, using the snapshot.

| Name | Purpose |
|---|---|
| `SUBGRAPH_URL` | Subgraph query URL, server only |
| `SUBGRAPH_API_KEY` | Sent as a bearer token if set, server only |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Needed for mobile wallets |
| `NEXT_PUBLIC_SITE_URL` | Optional custom domain for social images |
| `GROQ_API_KEY`, `MAIN_PRIVATE_KEY`, `SEED_PRIVATE_KEYS` | Seed scripts only |

## Commands

```bash
npm install
npm run dev
npm test           # unit tests
npm run e2e        # browser tests on port 3100, using the snapshot
npm run snapshot   # rebuild snapshot.json from chain state, about 3 minutes
npm run fund       # fund the AI agent wallets
npm run seed       # launch tokens and run the AI agents
```
