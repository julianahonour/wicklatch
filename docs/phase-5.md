# Release acceptance

## Local checks

- Twelve unit and API checks cover exact USD units, near-zero and near-full display, long and short, full and fixed stops, partial and overlapping orders, oversubscription, unrelated and executed requests, closed positions, incomplete snapshots, invalid account and wallet inputs, provider outage and server-side read limiting.
- The evidence replay derives all three recorded outcomes from the captured account bytes. A separate captured test corroborates BTC, ETH and the SOL short. The local API returned matched Jupiter and secondary-source data for those markets at finalized slots 477974244 and 477974241.
- TypeScript, Vite production build and Git diff whitespace checks passed. The repo has no normal lint command. The Hallmark and Impeccable checks are recorded in [DESIGN.md](../DESIGN.md).
- Chromium covered recorded and full stops, evidence links, clipboard/shared recorded view, scenario inputs, watchlist persistence, invalid address, live mainnet lookup, manual refresh and an injected provider outage that makes a retained snapshot stale. Mobile keyboard focus and reduced motion were checked. Axe returned zero violations on the recorded phone viewport. [Desktop](screenshots/desktop.png) [Tablet](screenshots/tablet.png) [Phone](screenshots/mobile.png) [Live](screenshots/live.png) [What-if](screenshots/what-if.png)

## Serverless packaging fix

Vercel's generated JavaScript handler originally imported the transpiled modules with `.ts` suffixes. Importing the baseline packaged handler reproduced `ERR_MODULE_NOT_FOUND`. With TypeScript's relative import rewriting enabled, the rebuilt Vercel handler imports successfully from the deployment output. The app source and native TypeScript tests keep their explicit source extensions.
