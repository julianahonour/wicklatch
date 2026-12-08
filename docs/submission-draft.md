# WickLatch submission answers

Submission is on hold pending organizer confirmation that a second entry is permitted. The published rules specify one submission per team; RuleLock has already been entered. The official deadline is December 8, 2026, 4 p.m. ET (21:00 UTC / 10 p.m. Nigeria). [Official rules and timeline](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

The following answers are ready to copy into the submission form.

## Project name

WickLatch

## Short tagline

See how much of your perp position your stops are set to close.

## Project description

WickLatch is a working, read-only perpetual futures intelligence platform on Solana, powered by Helius with genuine Jupiter and Phoenix integrations. Traders inspect supported real positions and stop configurations using a public wallet address, without connecting a wallet or signing a transaction. WickLatch reconciles venue data with finalized Solana accounts and shows configured stop coverage, remaining notional and inspectable evidence. A resize timeline, clearly hypothetical What-if tool, browser-local watchlist and market context help traders repeat the check after changing a position. Recorded mainnet cases make the workflow immediately usable even without an open position.

## Problem

A fixed-size stop can remain unchanged when a trader adds to or reduces a perpetual position. Its configured exit amount may then cover only part of the new position or exceed it. Traders need a clear way to compare position size with existing exit configuration and inspect the underlying evidence. A partial exit may be intentional; the product does not infer trader intent.

## Solution

WickLatch puts position notional, configured stop amount, coverage percentage and remaining notional together in one coverage ruler. Public wallet inspection checks current supported positions, while recorded resize evidence explains how the relationship changes over time. Account and transaction links make the calculation independently inspectable. Ambiguous or unresolved configurations remain unknown. Order placement, modification and execution stay with the respective trading platforms.

## Target users

Solana perpetual traders using Jupiter or Phoenix who want to inspect configured exits, especially after resizing a position. Researchers and reviewers can inspect public evidence without a wallet. Independent trader feedback remains pending; no adoption figures are claimed.

## Distinctive technical mechanism

WickLatch decodes finalized program accounts, validates ownership and layouts, associates stops with positions, and reconciles them with venue state. An exact integer evaluator calculates configured and remaining notional without floating-point money arithmetic. Fixed-size and entire-position stops retain their different semantics; overlapping, oversized, stale or unresolved configurations do not receive a misleading coverage percentage. PublicNode comparisons, when available, provide an independent account check. Recorded snapshots and resize transactions preserve an auditable historical case separately from live reads and hypothetical scenarios.

## Solana integration

Finalized Solana mainnet accounts and transactions anchor position sizes, order configuration and the recorded resize timeline. Public account and transaction links, stored evidence and reproducible decoding let reviewers inspect the inputs. Solana public RPC is the primary fallback if Helius is unavailable. WickLatch does not deploy an order-execution program or sign trading transactions.

## Helius integration

Server-side Helius RPC supplies finalized Solana reads for live Jupiter and Phoenix inspections. The interface exposes the provider, finalized slot, freshness and independent comparison status. Production verification observed Helius on both venues and PublicNode matches on both. Earlier provider verification also matched full bytes for three Jupiter custody accounts and finalized data for a Phoenix conditional-stop placement. Keys remain server-side. [Provider evidence](../evidence/helius-mainnet.json) · [Release evidence](PRODUCTION_RELEASE.md)

## Jupiter integration

The Jupiter adapter scans wallet-scoped JLP program state and reconciles supported SOL, BTC and ETH position and order data with the venue. It handles verified fixed-size and entire-position stops and provides exact hypothetical coverage calculations. A genuine recorded SOL long increased from $38.684510 to $318.810810 while its fixed stop remained $297.49. The later finalized snapshot shows 93.31% configured coverage and $21.320810 remaining. This establishes configuration, not an execution outcome or trader intent. [Jupiter evidence](phase-0.md)

## Phoenix integration

The Phoenix adapter reconciles the default portfolio and keyed position and order state with finalized Solana accounts. Recorded BTC and SOL longs demonstrate verified isolated, unattached entire-position stops. Live lookup, execution candles and fills provide current venue context separately from historical evidence. Unresolved fixed, linked, legacy and overlapping configurations remain unknown. [Phoenix evidence](expansion.md#phoenix)

## Verified technical achievements

- Genuine mainnet Jupiter resize evidence with exact 93.31% configured coverage and $21.320810 remaining at finalized snapshot 477968685.
- Recorded Phoenix BTC and SOL entire-position stops reconciled at finalized snapshot 478190522.
- Signed-out production Helius reads on both venues, with independent PublicNode matches: Jupiter slot 478878144 and Phoenix slot 478878484.
- Verified Solana public RPC fallback, 14 passing automated checks, TypeScript checking, evidence replay and production build.
- Public desktop and phone demo playback, seeking to 1:16 and active captions; the approved 104-second MP4 matches the published file byte for byte.

[Final technical verification](PRODUCTION_RELEASE.md)

## Current limitations

WickLatch currently operates as a read-only perpetual futures intelligence platform. Traders can inspect supported real positions and stop configurations, but placing, modifying or executing orders remains the responsibility of the respective trading platforms.

A configured stop can fail to execute. Coverage describes configured notional, and partial exits may be intentional. Overlapping, oversized, stale and unresolved configurations remain unknown. Jupiter beta markets and unverified Phoenix variants are outside supported coverage. Independent comparison can be unavailable. The watchlist is browser-local, and live history can miss events between observations. Historical price paths and liquidation estimates are unavailable. What-if calculations are hypothetical. Independent trader feedback and second-entry eligibility remain pending. No PREDICT pm-AMM bounty qualification is claimed.

## Future development

Future development may include direct trading integrations, authenticated position management and more advanced monitoring, subject to funding, security reviews and protocol capabilities.

These are potential future capabilities, not features of the current release.

## Live website

https://wicklatch-rouge.vercel.app/

## GitHub repository

https://github.com/julianahonour/wicklatch

## Demo video

Public demo page: https://wicklatch-rouge.vercel.app/#demo

Direct MP4: https://wicklatch-rouge.vercel.app/demo/wicklatch.mp4

## Three-minute reviewer walkthrough

1. Open the [recorded Jupiter case](https://wicklatch-rouge.vercel.app/#case=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ). Compare position size, fixed stop and remaining notional; open the increase transaction from the timeline.
2. Open **What if?** and choose **$500 position, $250 stop** for hypothetical 50% coverage. No wallet or funds are required.
3. Inspect a public wallet and open **Evidence** for the finalized slot and runtime sources. Switch to Phoenix for the recorded BTC and SOL cases.

## Work completed during the hackathon

Jupiter and Phoenix adapters; exact integer coverage evaluation; recorded mainnet cases and resize replay; public wallet inspection; hypothetical scenarios; browser-local watchlist; market context; Helius reads, PublicNode comparison and RPC fallback; responsive terminal, evidence gallery and public narrated walkthrough. Public Git history records these contributions. React, TypeScript, Vite, Vercel and the attributed production tools support the implementation. [License](../LICENSE) · [Video production and attribution](../video/README.md)
