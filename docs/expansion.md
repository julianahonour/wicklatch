# WickLatch expansion evidence

## Phoenix

WickLatch reads SOL, BTC and ETH positions in default portfolio index 0, including cross margin in subaccount 0 and isolated margin in the venue's nonzero subaccounts. For coverage, it supports an unattached position-scoped 100% conditional, or a reconciled position with no configured stop. Unknown configurations remain visible where decodable. No transaction is constructed, signed or sent.

### Verified capture

The historical capture at **2026-12-06 12:59:49 UTC**, finalized slot **478190522**, matched PublicNode at slot **478190523**. Four account bodies matched byte for byte, and the two legacy stop PDAs were missing on both reads. The venue trader snapshot at slot **478190032** reported the same signed position lots, position sequences, exact triggers, execution limits and unattached 100% order flags. These were separate reads across slots. The matching fields and independent account comparison establish the observed configurations.

| Position | Configured stop | Finalized accounts |
| --- | --- | --- |
| Isolated 1, BTC long, 433 lots (0.0433 BTC), $45,820 entry, $1,984.006 entry notional | 100%, below $46,342, IOC execution limit $41,707, placement slot 478187163 | [Trader](https://explorer.solana.com/address/8VTsGRofe3cNPBEEDEH63Xcy4fYkNHY69QY4J15D7UMM), [Conditionals](https://explorer.solana.com/address/EzhkqSZ5tiMBivFLHmhoWLUrrDy4Ahztai1KoWg1C3kF) |
| Isolated 2, SOL long, 1,260 lots (12.60 SOL), $60.71 entry, $764.946 entry notional | 100%, below $61.17, IOC execution limit $55.05, placement slot 478187663 | [Trader](https://explorer.solana.com/address/EVJ4FmpkKG22itoxJ3p95qkAw9tdyirpmBqvLP6TQLxm), [Conditionals](https://explorer.solana.com/address/77Fryw4vpjrakXktKjA6AxUcmC1MpXRiL7SEWrc4XHuA), [SOL placement transaction](https://explorer.solana.com/tx/5SSdqWRKrReVQvWD9UFKpJtC6BtWiwYW1tTNCjpfC3srmjZzgsjKhQmQS8BjhB3HbYepWbPNrEmt7xknv21LxbWn) |

Public authority: `2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot`. The recorded case is available even when the current positions or orders have changed. [Recorded terminal](https://wicklatch-rouge.vercel.app/#case=2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot) · [Current venue state](https://perp-api.phoenix.trade/v1/trader/state/2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot?traderPdaIndex=0) · [Captured inputs and independent hashes](../evidence/phoenix-mainnet.json)

### Replay and boundaries

1. Run `npm test` to replay the recorded RPC bytes and venue trigger fields. Fetch the same account addresses with finalized `getMultipleAccounts` for current state. Compare the two RPC responses and verify owner, discriminator, allocated size and the trader/conditional PDA links. [Raw evidence](../evidence/phoenix-mainnet.json) · [Adapter](../src/server/phoenix.ts)
2. The deployed program is `EtrnLzgbS7nMMy5fbD42kXiUzGg8XQzJ972Xtk1cjWih`. The official Rust layouts `trader`, `conditional_order` and `stop_losses` were cross-checked at Rise commit `eee611d22791bf56f88d9ec23f83815f387658fe`. The adapter uses the Solana address SDK to derive the trader, conditional collection and per-market legacy PDA. It then checks market ID, side, position sequence, active status, direction, trigger and execution ticks, parent linkage and size fields. Phoenix sizes in base lots. USD is entry notional derived from reported entry price, not equity or collateral. [Rise source](https://github.com/Ellipsis-Labs/rise-public/tree/eee611d22791bf56f88d9ec23f83815f387658fe/rust/accounts/src) · [Official Phoenix API/SDK overview](https://www.phoenix.trade/learn/trade-perps-with-api)
3. Replay the SOL placement signature with finalized `getTransaction`, transaction version 0. The successful program logs identify a position conditional placement. The transaction includes the matching SOL trader and conditional account. [Transaction](https://explorer.solana.com/tx/5SSdqWRKrReVQvWD9UFKpJtC6BtWiwYW1tTNCjpfC3srmjZzgsjKhQmQS8BjhB3HbYepWbPNrEmt7xknv21LxbWn)

`GET /v1/trader/state/{authority}?traderPdaIndex=0` exposed open positions, sequences, status, margin subaccount, conditional size fields and links. The documented `traderState` WebSocket subscription returned a three-subaccount snapshot at slot **478197196**. `GET /v1/view/exchange/markets` exposed deployed market keys, base lot decimals and tick scales. The SDK and TP/SL documentation describe position-scoped orders, mark-triggered orders, reduce-only attachment semantics, parent cancellation and position flip behavior. The observed cross-margin authority `NMnh1gSaTYLhZjadfJ5haaj4wGSVRnTGk1gXjTgMpfe` had a fixed-size row in the program scan, then a 100% conditional in the follow-up venue snapshot at slot **478197185**. Those observations could not reconcile the fixed order contemporaneously. Exact fixed, partial-percent, attached, legacy and overlapping stop coverage stays unknown. Phoenix historical replay currently demonstrates BTC and SOL. ETH market metadata and market feeds are available, while a real ETH stop replay is still missing. [Trader state](https://docs.phoenix.trade/api/trader/get-trader-state) · [Account model](https://docs.phoenix.trade/phoenix/collateral-and-accounts/accounts) · [Trigger semantics](https://docs.phoenix.trade/phoenix/matching-engine/take-profit-stop-loss) · [WebSocket](https://docs.phoenix.trade/api/websocket)

## Market feeds

- Jupiter SOL/BTC/ETH tickers use `GET /v1/market-stats?mint=…`, labeled market price with server observation time and venue 24-hour change. A live wallet's Jupiter mark is a separate v2 position field. The integration has no verified Jupiter candle or funding feed. [Jupiter API](https://perps-api.jup.ag/v2/docs)
- Phoenix SOL/BTC/ETH mark, oracle index, mark change and eight-hour funding use `GET /v1/markets/stats/latest` and venue timestamps. Final execution OHLC comes from `GET /v1/candles_v2/{symbol}`. Charts keep recorded entry and order prices out of live chart overlays. Where a live position and trigger reconcile, the chart identifies the verified level separately from mark, oracle and execution. Levels beyond the visible price scale stay in the legend. There is no liquidation estimate. [Phoenix API](https://docs.phoenix.trade/api)
- The recent fills panel is Phoenix market-wide data on either venue selection. It uses the verified `fills` WebSocket channel and seeds and falls back to `GET /v1/trades/{symbol}/fills?limit=10`. Each fill links to its Solana transaction. The returned feed has no explicit aggressor-side field, so the display omits buy/sell. The application streams only one selected symbol, bounds REST polling to 30-second intervals, hides no source delays, and pauses the market stream while the tab is hidden. [Fill channel](https://docs.phoenix.trade/api/websocket#fills)

## Provision Helius

Create or retrieve a mainnet project key in the [Helius dashboard](https://dashboard.helius.dev/). From the WickLatch repository, restrict access to the ignored file and open it in an editor.

```sh
touch .env.local
chmod 600 .env.local
nano .env.local
```

Add one line named `HELIUS_API_KEY` with the key as its value. Preserve any existing entries. `HELIUS_RPC_URL` is an alternative for an existing private mainnet RPC URL. Keep the credential in the file or a server-side secret store. Vite exposes variables with the `VITE_` prefix to the browser, so leave that prefix off.

In the [WickLatch Vercel project](https://vercel.com/julianahonour20-8470s-projects/wicklatch/settings/environment-variables), choose **Settings → Environment Variables**. Add `HELIUS_API_KEY` as a **Secret** for **Production** only and save it. The variable takes effect on a new production deployment. [Vercel secret variables](https://vercel.com/docs/environment-variables/sensitive-environment-variables)

Run `npm run verify:helius`. The check reads the three Jupiter custodies at finalized commitment through Helius and PublicNode. It compares the owners and recorded layout prefixes and reports full-byte equality separately because mutable account data can change between slots. It also compares both providers' successful Phoenix placement transaction with the recorded slot, signature, block time and program logs. The command prints public addresses, slots and comparison results only. After redeployment, inspect a live wallet and check **Evidence** for the runtime provider and finalized slot. Solana public RPC remains the primary fallback and PublicNode supplies the independent keyed read when OrbitFlare is unset. [Helius data documentation](https://www.helius.dev/docs/getting-data)

## Helius verification

On December 6, 2026 at **21:11:48 UTC**, finalized `getMultipleAccounts` returned the same full account bytes and ownership for all three Jupiter custodies. Helius observed slot **478328719** and PublicNode observed **478328717**. The verification also matched each custody's recorded layout prefix. Finalized `getTransaction` on both providers returned the same successful Phoenix placement at slot **478187663**, including the transaction message, signatures, loaded addresses and expected placement logs. [Sanitized comparison output](../evidence/helius-mainnet.json) · [Phoenix placement transaction](https://explorer.solana.com/tx/5SSdqWRKrReVQvWD9UFKpJtC6BtWiwYW1tTNCjpfC3srmjZzgsjKhQmQS8BjhB3HbYepWbPNrEmt7xknv21LxbWn)

On the [production Helius deployment](https://vercel.com/julianahonour20-8470s-projects/wicklatch/5g8GeB36gVoD9gTZuhuS7YZVLeow), signed-out wallet requests returned **Helius** as primary and **PublicNode matched** for Jupiter at finalized slot **478329803** and Phoenix at **478329807**. Another Phoenix lookup used Helius and correctly reported that its independent comparison was unavailable. The public HTML marker matched deployed commit `9c4c7b12a2a761ceb66afd565d10c678bdb2d433`. The checked HTML, frontend assets and inspection responses contained no credential. [Production capture](../evidence/helius-mainnet.json)

A local outage check pointed the primary provider at an unavailable loopback endpoint. Both venue adapters used **Solana public RPC** and matched **PublicNode**. OrbitFlare remains optional and unverified.

## Event fit and validation

The public site confirms a December 8, 2026 deadline and one submission per team. The main track asks for a real user and problem, end-to-end product, a reason to build on Solana and execution quality. WickLatch has a narrowly defined Solana-native workflow and reproducible account/transaction evidence. Repeat use after resizing is a hypothesis. A usability pass identified confusion between the two scenario inputs, which now have separate labels and presets. Recruited trader feedback remains pending. Phoenix and Jupiter are verified integrations. The PREDICT bounty requires its PM-AMM as a core part of the product, which is outside WickLatch’s workflow. RuleLock has already been submitted. Organizer clarification is needed before any second entry. [Official event and judging](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

## Production acceptance

The public alias runs [application commit 281b290](https://github.com/julianahonour/wicklatch/commit/281b2906eee2e302bbddb89ab2d25020ed11016f), verified from the signed-out HTML source marker and the SSH-published branch. The Vercel CLI deployed a clean archive to the existing owner project. [Public terminal](https://wicklatch-rouge.vercel.app/) · [Scoped deployment](https://vercel.com/julianahonour20-8470s-projects/wicklatch/8RHjwegRV9mGxGknAo5MJSu377HH)

- The production Phoenix lookup matched Solana public RPC and PublicNode at finalized slot **478206813**, observed at **2026-12-06 13:57:57 UTC**. It found a BTC isolated long of **356 lots (0.0356 BTC)** with no configured stop in that snapshot. The historical 100% case is separate. [Public authority](https://explorer.solana.com/address/AwXpeNEGS8rCQdPe5ZY54dL3zjMh1E2tGFxeuPJobWnd) · [BTC trader](https://explorer.solana.com/address/Dohdv2fjknUUG8e96q4EzRRsXYEwVk3PoiBPzm9JZXNx)
- Production market endpoints returned current SOL/BTC/ETH prices and actual candles and fills. One ETH 24-hour lookup returned 47 finalized candles and 10 fill records. A separate browser test intercepted the market feed to verify periodic replacement of quotes and retention with a stale label on outage.
- 14 automated checks, the Jupiter evidence replay, TypeScript, Vite production build and Git whitespace checks passed. Signed-out browser checks passed for both recorded venues, evidence links, live lookup, provider failure, watchlist, the 50% scenario on touch and desktop, chart range and keyboard inspection. axe reported zero automated violations in the recorded mobile view.
- Production visuals were reviewed at desktop 1440, tablet 820 and touch mobile 390. Hallmark found no failures after replacing a missing-price dash with a useful unavailable label. Final phone review corrected a clipped case selector and tightened the space above the coverage ruler. Its warnings concerned the approved ruler's contained accent and a primary-button heuristic. Impeccable flagged the existing Instrument Sans face. The approved typography and single filled lookup action were retained. Reduced motion disables the change highlights and ruler animation.

| View | Before | Production expansion |
| --- | --- | --- |
| Desktop | [Screenshot](screenshots/desktop.png) | [Screenshot](screenshots/expansion/desktop.png) |
| Tablet | [Screenshot](screenshots/tablet.png) | [Screenshot](screenshots/expansion/tablet.png) |
| Mobile | [Screenshot](screenshots/mobile.png) | [Screenshot](screenshots/expansion/mobile.png) |

[Mobile hypothetical scenario](screenshots/expansion/mobile-scenario.png) · [Desktop Phoenix chart and fills](screenshots/expansion/desktop-market.png) · [Mobile Phoenix chart and fills](screenshots/expansion/mobile-market.png) · [Tester guide](tester-guide.md)
