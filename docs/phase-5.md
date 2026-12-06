# Release acceptance

## Local checks

- Twelve unit and API checks cover exact USD units, near-zero and near-full display, long and short, full and fixed stops, partial and overlapping orders, oversubscription, unrelated and executed requests, closed positions, incomplete snapshots, invalid account and wallet inputs, provider outage and server-side read limiting.
- The evidence replay derives all three recorded outcomes from the captured account bytes. A separate captured test corroborates BTC, ETH and the SOL short. The local API returned matched Jupiter and secondary-source data for those markets at finalized slots 477974244 and 477974241.
- TypeScript, Vite production build and Git diff whitespace checks passed. The repo has no normal lint command. The Hallmark and Impeccable checks are recorded in [DESIGN.md](../DESIGN.md).
- Chromium covered recorded and full stops, evidence links, clipboard/shared recorded view, scenario inputs, watchlist persistence, invalid address, live mainnet lookup, manual refresh and an injected provider outage that makes a retained snapshot stale. Mobile keyboard focus and reduced motion were checked. Axe returned zero violations on the recorded phone viewport. [Desktop](screenshots/desktop.png) [Tablet](screenshots/tablet.png) [Phone](screenshots/mobile.png) [Live](screenshots/live.png) [What-if](screenshots/what-if.png)

## Serverless packaging fix

Vercel's generated JavaScript handler originally imported the transpiled modules with `.ts` suffixes. Importing the baseline packaged handler reproduced `ERR_MODULE_NOT_FOUND`. With TypeScript's relative import rewriting enabled, the rebuilt Vercel handler imports successfully from the deployment output. The app source and native TypeScript tests keep their explicit source extensions.

## Production verification

The production alias is [wicklatch-rouge.vercel.app](https://wicklatch-rouge.vercel.app/) in `julianahonour20-8470s-projects/wicklatch`. Deployment used a clean archive of [7b7539d](https://github.com/julianahonour/wicklatch/commit/7b7539dcb2dadc7b51dfebfadcf003b8712f005a). The signed-out HTML marker and the SSH-read GitHub ref matched that hash at acceptance. Vercel reported the [deployment ready](https://vercel.com/julianahonour20-8470s-projects/wicklatch/AKJyn1m2Ry5X58VfunPkmytzVaQK).

On December 6 at 09:22:54 UTC, `POST /api/inspect` at the production alias returned **HTTP 200** for the public example wallet. The Solana public RPC and PublicNode keyed read shared finalized slot **478129605** and matched. Jupiter v2 also matched. The live wallet had changed since the recording. It showed $683.373179 of SOL long notional, one entire-position stop at or below $57.68, and two take-profits, for 100% configured coverage at that read. A public address without a supported position returned 200 with an empty set. Invalid input returned 400.

A fresh, signed-out Chromium run passed the full control flow and the mobile axe scan. The screenshot links above now show that production capture. The Vercel plan default was used. At this earlier deployment checkpoint neither Helius nor OrbitFlare was configured. [Later Helius verification](expansion.md#helius-verification)
