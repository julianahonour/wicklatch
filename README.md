# WickLatch

**See how much of your perp position your stops are set to close.**

WickLatch is a read-only perpetual futures stop-coverage intelligence terminal built on Solana and powered by Helius, with Jupiter and Phoenix integrations. It shows configured stop coverage, remaining exposure and verifiable blockchain evidence. The terminal uses React, TypeScript, Vite and Vercel server functions.

Built for the [Solana Perps and Prediction Markets Hackathon](https://hackathons.solana.com/hackathons/perps-and-prediction-markets).

[Live application](https://wicklatch-rouge.vercel.app/) · [Watch demo](https://wicklatch-rouge.vercel.app/#demo) · [Direct MP4](https://wicklatch-rouge.vercel.app/demo/wicklatch.mp4) · [Try the recorded Jupiter case](https://wicklatch-rouge.vercel.app/#case=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ)

[How to use](https://wicklatch-rouge.vercel.app/#how-to-use) · [Evidence gallery](https://wicklatch-rouge.vercel.app/#verification) · [Technical verification](docs/expansion.md) · [Brand assets](public/brand)

![WickLatch production desktop showing genuine recorded Jupiter stop coverage](docs/screenshots/production/home-1440.png)

[Production mobile screenshot](docs/screenshots/production/home-390.png) · [Desktop terminal](docs/screenshots/production/terminal-1440.png) · [Mobile terminal](docs/screenshots/production/terminal-390.png) · [Public demo with active captions](docs/screenshots/production/player-1440.png)

## The problem

A fixed stop can remain unchanged when a position changes size. In a recorded Jupiter SOL long, notional went from **$38.684510** after a reduction to **$318.810810** after an increase. The same **$297.49** fixed stop remained configured. The oversized intermediate position has unknown effective coverage. The later position has **93.31% configured coverage**, leaving **$21.320810**. The record establishes observed configuration. A partial stop may be intentional.

## The solution

WickLatch reconciles public venue state with finalized Solana accounts and computes the share of the position its existing stop orders are configured to close. The coverage ruler, resize timeline and verification links put the result and its source together. Traders can recheck after a resize without connecting a wallet.

## Try WickLatch in 3 minutes

1. [Open the Jupiter case](https://wicklatch-rouge.vercel.app/#case=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ) and read **93.31%** on the ruler.
2. Open **What if?** and choose **$500 position, $250 stop**. The hypothetical result is **50%**, with **$250 remaining**.
3. Open **Evidence** and verify an account or transaction. Then paste a public Solana address for a current read, or [open the recorded Phoenix case](https://wicklatch-rouge.vercel.app/#case=2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot).

## Key features

- Coverage ruler, stop details, recorded resize timeline and checkable finalized sources.
- Wallet inspection across supported SOL, BTC and ETH positions on Jupiter and Phoenix.
- Exact Jupiter what-if calculations and a browser-local watchlist.
- Current market ticker and genuine Phoenix execution candles and fills, labeled separately from historical evidence.

## Real mainnet evidence

| Record | Result | Inspect |
| --- | --- | --- |
| Jupiter SOL long, finalized snapshot **477968685** | $297.49 fixed stop, trigger at or below $52.30, 93.31% configured coverage | [Position](https://explorer.solana.com/address/CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV) · [Stop](https://explorer.solana.com/address/EpdZq3wwadM6h9Z6hNTQkRmREv9m8sjaU5XuhNozNkTo) · [Increase transaction](https://explorer.solana.com/tx/uo5TPVmipn9QgTyyTGcS7XtkZC8YWrEwpcpNUxSUXp9hVL8R1JnvwYmaSLJkP1eaXvFAjSoCPdKMcUz22CCdYyB) |
| Phoenix BTC and SOL longs, finalized snapshot **478190522** | Isolated, unattached entire-position stops reconciled with venue and program state | [SOL placement transaction](https://explorer.solana.com/tx/5SSdqWRKrReVQvWD9UFKpJtC6BtWiwYW1tTNCjpfC3srmjZzgsjKhQmQS8BjhB3HbYepWbPNrEmt7xknv21LxbWn) · [Account evidence](docs/expansion.md#phoenix) |

[Independent verification instructions](docs/phase-0.md#reproduce) · [Helius and PublicNode comparison](evidence/helius-mainnet.json)

## Why Solana and Helius

Solana’s public program state anchors position sizes, triggers and order configuration to accounts and finalized transactions. Helius provides finalized reads for live Jupiter and Phoenix wallet inspections. PublicNode offers keyed account comparison when available. Solana public RPC provides the primary fallback. [Solana RPC](https://solana.com/docs/rpc) · [Helius](https://www.helius.dev/docs/getting-data) · [Jupiter Perps](https://perps-api.jup.ag/v2/docs) · [Phoenix](https://docs.phoenix.trade/)

## Architecture

```mermaid
flowchart LR
  J[Jupiter or Phoenix venue state] --> D[Decode and reconcile]
  H[Helius finalized reads] --> D
  F[Solana public RPC fallback] -.-> D
  P[PublicNode comparison when available] -.-> D
  D --> E[Exact coverage evaluator]
  E --> T[Terminal and evidence]
```

## What's working today

| Capability | Scope and evidence |
| --- | --- |
| Jupiter | Finalized wallet-scoped JLP program scan, fixed and entire-position orders, live venue comparison. [Replay](docs/phase-0.md) |
| Phoenix | Default portfolio, keyed position and order checks, verified unattached 100% stops. [Replay](docs/expansion.md#phoenix) |
| Scenarios | Exact integer USD units, explicit unknown states and reproducible cases. [Tests](test/coverage.test.ts) |
| Watchlist and market context | Browser-local watchlist while visible, venue data with freshness, Phoenix execution candles and fills. [Market sources](docs/expansion.md#market-feeds) |

## Verification

```sh
npm test
npm run typecheck
npm run verify:evidence
npm run build
npm run verify:helius
```

The suite contains 14 automated unit and API checks. The Helius command requires a configured server key. The [production verification report](docs/PRODUCTION_RELEASE.md), [release readiness checklist](docs/checklist.md) and [verification evidence](docs/expansion.md) document the results.

## User testing

The [browser testing guide](docs/tester-guide.md) works without a wallet, deposit or signature. Independent trader feedback is pending. [Testing methodology and findings](docs/USER_TESTING.md) · [Give feedback](https://github.com/julianahonour/wicklatch/issues/new)

## Run locally

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
```

Optional server-only provider configuration is documented in [.env.example](.env.example) and the [Helius setup guide](docs/expansion.md#provision-helius). Recorded cases and the public RPC fallback work without a key.

## Current limitations

WickLatch currently operates as a read-only perpetual futures intelligence platform. Traders can inspect supported real positions and stop configurations, but placing, modifying or executing orders remains the responsibility of the respective trading platforms.

A configured stop can fail to execute. Coverage describes configured notional, and a partial stop may be intentional. Overlapping, oversized, stale and unresolved configurations stay unknown. Jupiter beta markets and unverified Phoenix order variants are outside the supported coverage scope. Independent account comparison can be unavailable. The watchlist is browser-local, and live history can miss events between observations. Historical price paths and liquidation estimates are unavailable.

## Future development

Future development may include direct trading integrations, authenticated position management and more advanced monitoring, subject to funding, security reviews and protocol capabilities.

These are potential future capabilities, not features of the current release. The current product provides genuine Jupiter and Phoenix integrations, live finalized Solana account reads through Helius and independently inspectable mainnet evidence. What-if calculations are hypothetical.

## What was built during the hackathon

The public repository records the Jupiter and Phoenix adapters, integer coverage evaluator, recorded mainnet cases, wallet inspection, scenarios, watchlist, Helius and PublicNode verification, and the redesigned terminal with its evidence gallery. [Production verification](docs/PRODUCTION_RELEASE.md) · [Submission answers](docs/submission-draft.md)
