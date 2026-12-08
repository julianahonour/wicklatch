# WickLatch submission answers

Eligibility for a second entry remains unresolved under the one-submission-per-team rule. RuleLock has already been entered. [Official rules](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

## Short description

WickLatch shows perpetual traders how much of a Solana position their stop-loss orders are set to close, with position and order evidence they can replay after resizing. A public wallet address is enough.

## Problem

Perpetual traders who reduce or add to a position need to recheck existing exits. A fixed stop can remain at the same size even as the position changes.

## Solution and project description

When a trader changes position size, a fixed-size stop can stay the same. WickLatch puts the configured stop amount, percentage and remaining notional in one ruler. The live inspection is read-only. It supports Jupiter JLP and a verified subset of Phoenix position-scoped stops for SOL, BTC and ETH. Ambiguous configurations are marked unknown. A configured stop can fail to execute, and a partial exit may be intentional.

## Verified achievements

The recorded Jupiter SOL long grew from $38.684510 to $318.810810 while its fixed stop stayed at $297.49. The later finalized snapshot shows 93.31% configured coverage and $21.320810 remaining. The resize evidence describes the observed configuration and makes no claim about the trader’s intent. [Jupiter replay](phase-0.md)

## Solana and infrastructure

The wallet lookup reads finalized Solana accounts, checks ownership and layout, links each stop to its position, and reconciles the result with venue data. Signed-out production lookups on both venues used Helius for finalized reads and matched PublicNode. Solana public RPC remains the automatic fallback. In a repeatable check, Helius and PublicNode returned identical full bytes for three Jupiter custody accounts and matching finalized data for a real Phoenix conditional-stop placement. [Technical verification](expansion.md#helius-verification)

WickLatch uses Jupiter and Phoenix market and position data. Phoenix coverage stays unknown for unresolved fixed, linked, legacy or overlapping stops. No recruited trader feedback or bounty qualification is claimed.

Recorded Phoenix BTC and SOL entire-position stops reconciled with venue state and finalized account bytes. The read-only terminal supports public address lookup, recorded replay, hypothetical scenarios, evidence links, and a browser-local watchlist. [Phoenix evidence](expansion.md#phoenix)

## Judge walkthrough

1. Open the recorded Jupiter case and compare position size, fixed stop and remaining notional. Open the resize transaction from **Coverage timeline**.
2. Click **What if?** and choose **$500 position, $250 stop** for clearly hypothetical 50% coverage. No wallet or funds are required.
3. Inspect a public wallet and open **Evidence** to see the finalized slot and runtime data sources. Switch to Phoenix to view the separate recorded BTC and SOL cases.

[Production](https://wicklatch-rouge.vercel.app/) · [Verified Jupiter case](https://wicklatch-rouge.vercel.app/#case=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ) · [Repository](https://github.com/julianahonour/wicklatch) · [Browser testing guide](tester-guide.md)

[Public demo](https://wicklatch-rouge.vercel.app/#demo) · [Direct MP4](https://wicklatch-rouge.vercel.app/demo/wicklatch.mp4) · [Evidence gallery](https://wicklatch-rouge.vercel.app/#verification) · [Project logo](https://wicklatch-rouge.vercel.app/brand/icon.svg) · [Release verification](PRODUCTION_RELEASE.md)
