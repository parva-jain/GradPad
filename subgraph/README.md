# GradPad subgraph

Indexes the factory and each graduated token's Uniswap V2 pair on Base.

It stores everything the app needs to show and quote a token: curve reserves, the constant product, target, virtual reserve, spot price, pool reserves after graduation, allocations, claims, trades, and the current buy fee. Reserves are raw integers (USDC has 6 decimals, tokens 18).

```bash
npm install
npm run codegen
npm run build
npm run deploy     # needs a Graph Studio deploy key
```

After deploying, set the query URL as `SUBGRAPH_URL` for the app.
