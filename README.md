# WickLatch

**See how much of your perp position your stop-loss orders are configured to close.**

[Open WickLatch](https://wicklatch-rouge.vercel.app/) · [Open the verified case and evidence](https://wicklatch-rouge.vercel.app/#case=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ) · [Owner acceptance report](docs/owner-acceptance.md) · [Manual test checklist](docs/owner-test.md) · [Three-minute tester guide](docs/tester-guide.md)

![WickLatch production terminal showing the recorded SOL long and 93.31% configured coverage](docs/screenshots/expansion/desktop.png)

## A real position change

At finalized slot **477968685**, a Jupiter SOL long held **$318.810810** of notional. Its **$297.49** fixed stop at or below **$52.30** was configured to close **93.31%**, leaving **$21.320810**. Jupiter's separate $312.47 take-profit is excluded.

Earlier, a reduction left **$38.684510** of position notional with the same fixed stop outstanding. The next transaction increased notional to **$318.810810** without including the stop account. The stop's finalized history and the recorded request bytes corroborate the unchanged amount. The oversized intermediate state has unknown effective coverage. The evidence establishes the configuration, not trader intent or a fill outcome.

[Position](https://explorer.solana.com/address/CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV) · [Stop](https://explorer.solana.com/address/EpdZq3wwadM6h9Z6hNTQkRmREv9m8sjaU5XuhNozNkTo) · [Stop creation](https://explorer.solana.com/tx/3mFHDr9zbYmDJrh1ZVyWJKw4vqfSXyQfR3jE6nPVk7trqXAJz5LbBR4rFNztitarnacc9BhE8Y9QnCsCpZGjVzAL) · [Position reduction](https://explorer.solana.com/tx/FprtdJssXj4uQALDSsWcgngrzA25LkjcDLB1L5XwbNRY7T7X8cvFF7yaotfZVyd7bhC7WsSiZubDzY4zpuo1gNf) · [Position increase](https://explorer.solana.com/tx/uo5TPVmipn9QgTyyTGcS7XtkZC8YWrEwpcpNUxSUXp9hVL8R1JnvwYmaSLJkP1eaXvFAjSoCPdKMcUz22CCdYyB)

## Try it

- Open the recording to see the position, exit orders, resize timeline and evidence. The selector has a second partial example and an entire-position stop.
- Open **What if?** and choose **$500 position, $250 stop** for **50%** coverage and **$250** remaining. The $500 example with its original $297.49 stop shows **59.5%**.
- Inspect a public Solana address for supported SOL, BTC and ETH positions, long or short. Save addresses locally, refresh, inspect evidence, or open Jupiter to manage the position. Lookup needs no wallet connection.
- Switch to Phoenix for the recorded BTC and SOL case, public wallet inspection, Phoenix execution candles, mark and funding data, and recent Solana-linked fills. [Phoenix evidence and capability limits](docs/expansion.md#phoenix)
- Live lookups show the checked time, slot and source status. The recorded case remains available even if providers are unavailable.

[Phone](docs/screenshots/expansion/mobile.png) · [Tablet](docs/screenshots/expansion/tablet.png) · [What-if](docs/screenshots/expansion/mobile-scenario.png) · [Phoenix chart and fills](docs/screenshots/expansion/desktop-market.png) · [Before and after](docs/expansion.md#production-acceptance)

## How it works

The React and TypeScript terminal sends the public address to a Vercel read function. The function uses a one-slot finalized Jupiter JLP program scan scoped to the wallet, checks the program owner, discriminator and account layout, reconciles the positions and orders with Jupiter's v2 API, and compares keyed account bytes with PublicNode when available. Production live inspection uses Helius as the primary finalized RPC for Jupiter and Phoenix. Solana public RPC remains the automatic fallback, and PublicNode remains the independent keyed-read provider when OrbitFlare is unset. Helius and PublicNode returned byte-identical BTC, ETH and SOL custody accounts and matching finalized data for a recorded Phoenix stop-placement transaction. [RPC evidence and replay](docs/expansion.md#helius-verification)

The evaluator uses exact integer millionths of USD on the program's position notional basis. A long stop triggers at or below its configured level and a short stop at or above. An entire-position stop uses remaining position size at execution. A fixed stop uses the decoded `sizeUsdDelta`. For one reconciled eligible stop that fits, configured scope divided by current notional is the coverage percentage. The remaining notional is the difference. With unresolved orders, missing reconciliation, or an oversized fixed stop, coverage is unknown. Several stops can interact. Their individual amounts remain visible and the engine leaves combined coverage unknown.

Order execution is conditional. Partial exits can be intentional. The checked Jupiter mark provides price context, separate from the request trigger and its execution. A live timeline only captures observations in the browser session, and an evidence link for a live wallet runs a new read. The watchlist is browser-local and refreshes only while the tab is visible. Jupiter beta markets are outside the JLP adapter. The separate Phoenix adapter derives position and order PDAs, verifies the live venue state against finalized accounts, and evaluates unattached 100% position-scoped stops. Linked, fixed and unresolved Phoenix requests leave coverage unknown.

[Replay and protocol evidence](docs/phase-0.md#reproduce) · [Raw accounts and events](evidence/jupiter-mainnet.json) · [BTC, ETH and SOL-short fixtures](evidence/jupiter-markets.json) · [Integration limits](docs/phase-3.md) · [Release verification](docs/phase-5.md)

## Run and verify

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
npm test
npm run typecheck
npm run verify:evidence
npm run build
```

Optional server secrets are listed in [.env.example](.env.example). Use `.env.local` for local development and Vercel project environment variables for production. The public RPC fallback requires no credentials. [Helius setup and verification](docs/expansion.md#provision-helius) For Chromium checks, run `node scripts/capture-qa.mjs http://127.0.0.1:5173` with Playwright and Chromium installed. The script also accepts `WICKLATCH_PLAYWRIGHT_MODULE`, `WICKLATCH_CHROME_PATH` and `WICKLATCH_AXE_PATH` for existing local tools.

## Built during the hackathon

The team built the Jupiter account adapter, exact coverage engine, public resize evidence, read-only terminal, scenario tool, watchlist, evidence sharing, original brand and deployment during the event. The expanded release passed 14 unit and API checks, TypeScript and production build, an evidence replay, and signed-out Chromium checks on desktop, tablet and mobile. No recruited participant feedback has been recorded.
