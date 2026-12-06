# WickLatch owner acceptance report

This record describes the original acceptance checkpoint. [Current tester guide](tester-guide.md) · [Expansion and production verification](expansion.md#production-acceptance)

**Production** [wicklatch-rouge.vercel.app](https://wicklatch-rouge.vercel.app/) · **Public repository** [julianahonour/wicklatch](https://github.com/julianahonour/wicklatch) · **Latest published work** [main commit history](https://github.com/julianahonour/wicklatch/commits/main/) · **Deployed implementation** [7b7539dcb2dadc7b51dfebfadcf003b8712f005a](https://github.com/julianahonour/wicklatch/commit/7b7539dcb2dadc7b51dfebfadcf003b8712f005a) · **Owner walkthrough** [Manual acceptance checklist](owner-test.md)

Demo production is paused pending owner approval. Early capture work and a local speech-engine check preceded the pause. Complete narration and the video render are pending. Official submission is also on hold for the owner's decision and the organizer's clarification about RuleLock and one submission per team.

## 1. Product delivery

WickLatch compares an open Jupiter perp position with its pending stop-loss orders. Paste a public Solana address and it shows the portion of position notional the configured stops are set to close, the portion that would remain, and the on-chain inputs used. A fixed stop can stay the same while a trader adds or removes notional. A trader who expects a certain portion to close can check what is actually configured after changing size. Partial exits may be deliberate.

| Working today | What the release does |
| --- | --- |
| Recorded cases | Instantly opens three captured Solana examples covering a resize, a separate fixed partial, and an entire-position stop. |
| Public-wallet inspection | Reads live Jupiter JLP SOL, BTC and ETH positions, both long and short. Allows selection when a wallet has more than one supported position. |
| Coverage and exit details | Displays USD position notional, configured scope and remaining amount, exact percentages, order direction, trigger, mode, lifecycle and account linkage. Take-profits are visible and excluded. |
| Evidence and history | Shows source status, finalized slot, account links, exact decoded values and formula. Recorded events link to their transactions. Live history covers distinct reads during the browser session. |
| What-if | Recalculates hypothetical position size and fixed reductions with the same integer evaluator. Entire-position stops follow the hypothetical size. |
| Watchlist and Jupiter handoff | Saves public addresses in local browser storage, checks while the tab is visible, shows changes or unavailable reads, and opens Jupiter for manual position selection. |
| Live market context | Shows the mark from Jupiter v2 at lookup alongside pending on-chain trigger levels when both are available on a matched live read. |
| Freshness and failure states | Distinguishes live, recorded, stale, empty and unavailable responses. Unsupported or unreconciled coverage is unknown. |

**Boundaries.** The release covers Jupiter JLP Perps only. Phoenix public reads worked, but the sampled accounts supplied no genuine active trigger case to validate against chain data. Jupiter beta markets are out of scope. No wallet connection, execution, background notifications, continuous market feed, persistent live history, estimated PnL or guarantee of execution is offered. Aggregate coverage remains unknown for overlapping stops or oversized fixed orders. Helius and OrbitFlare are configurable and were unprovisioned. Production used Solana public RPC, Jupiter v2 and PublicNode where corroboration was available. There is no verified tester or repeat-usage data. [Integration scope](phase-3.md) · [Release evidence](phase-5.md)

The recurring task is checking exit size after adding or reducing position notional, or before deliberately staging a partial exit. The resize case establishes a reason to make that check. Whether traders adopt it repeatedly still needs owner-recruited feedback. [Three-minute tester guide](tester-guide.md)

## 2. Real Solana case

**Recorded observation** December 5, 2026 at **23:50:59 UTC**, finalized slot **477968685**. All amounts below are exact stored USD notional or fixed reduction, with six decimal places of precision in the underlying account fields.

- Wallet `3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ`. [Wallet](https://explorer.solana.com/address/3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ)
- SOL long position `CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV`. [Position account](https://explorer.solana.com/address/CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV)
- Fixed stop `EpdZq3wwadM6h9Z6hNTQkRmREv9m8sjaU5XuhNozNkTo` for **$297.490000**, trigger **at or below $52.30**, `entirePosition=false`, `executed=false`. [Stop account](https://explorer.solana.com/address/EpdZq3wwadM6h9Z6hNTQkRmREv9m8sjaU5XuhNozNkTo)
- Separate $312.47 take-profit `7y1EPpsfVNwdyqbAG2pMFgsAZ49QcgB33xb4zgYAz9Cg`, trigger **at or above $65**. [Take-profit account](https://explorer.solana.com/address/7y1EPpsfVNwdyqbAG2pMFgsAZ49QcgB33xb4zgYAz9Cg)

| Finalized event | Position notional | Fixed stop | What follows from the record |
| --- | ---: | ---: | --- |
| Original position opened, 477597309 | $413.734510 | Created at next observed event | The separate stop creation records $297.49, equivalent to about 71.90% once configured at this size. |
| Position reduced, 477964413 | $38.684510 | $297.490000 | The fixed amount exceeded notional by $258.805490. Effective coverage for this oversized state is unknown. |
| Position increased, 477966385 | $318.810810 | $297.490000 | A $280.126300 increase left **$21.320810** outside the fixed stop's configured scope. |
| Paired account read, 477968685 | $318.810810 | $297.490000 | **93.31%** from `297490000 ÷ 318810810`; $21.320810 remains if that stop executes for its configured amount. |

| Transaction | Signature |
| --- | --- |
| Original increase | [`3CEd1FMGKiebdWjUD1m96ZdCreVytopvPCs4mHtznu3VB5W1yQd4homrQom4hjgFFNZAzFwcHrRLVKVn7qXxPn1F`](https://explorer.solana.com/tx/3CEd1FMGKiebdWjUD1m96ZdCreVytopvPCs4mHtznu3VB5W1yQd4homrQom4hjgFFNZAzFwcHrRLVKVn7qXxPn1F) |
| Stop and take-profit creation | [`3mFHDr9zbYmDJrh1ZVyWJKw4vqfSXyQfR3jE6nPVk7trqXAJz5LbBR4rFNztitarnacc9BhE8Y9QnCsCpZGjVzAL`](https://explorer.solana.com/tx/3mFHDr9zbYmDJrh1ZVyWJKw4vqfSXyQfR3jE6nPVk7trqXAJz5LbBR4rFNztitarnacc9BhE8Y9QnCsCpZGjVzAL) |
| Position reduction | [`FprtdJssXj4uQALDSsWcgngrzA25LkjcDLB1L5XwbNRY7T7X8cvFF7yaotfZVyd7bhC7WsSiZubDzY4zpuo1gNf`](https://explorer.solana.com/tx/FprtdJssXj4uQALDSsWcgngrzA25LkjcDLB1L5XwbNRY7T7X8cvFF7yaotfZVyd7bhC7WsSiZubDzY4zpuo1gNf) |
| Position increase | [`uo5TPVmipn9QgTyyTGcS7XtkZC8YWrEwpcpNUxSUXp9hVL8R1JnvwYmaSLJkP1eaXvFAjSoCPdKMcUz22CCdYyB`](https://explorer.solana.com/tx/uo5TPVmipn9QgTyyTGcS7XtkZC8YWrEwpcpNUxSUXp9hVL8R1JnvwYmaSLJkP1eaXvFAjSoCPdKMcUz22CCdYyB) |

The finalized on-chain events give the observed position sizes. Neither resize transaction included the stop request account among its static or loaded keys. The request's finalized history from creation to capture showed only creation, and the captured bytes retain the same fixed delta. PublicNode's separate keyed RPC at **477968684** returned byte-identical account data to the Solana public RPC read at **477968685**. Jupiter v2 independently returned the matching position key, notional, stop key, fixed designation and raw size. Its per-order percentage was reported as 94.00 for that observation. WickLatch calculates 93.31% from the exact integer ratio. [Raw account and venue capture](../evidence/jupiter-mainnet.json) · [Replay steps](phase-0.md#reproduce)

**Separate live observation.** The same address was checked on December 6 at **09:22:54 UTC**, finalized slot **478129605**. It then held **$683.373179** of SOL long notional and an **entire-position stop** at or below **$57.68**, plus two take-profits. Solana RPC, Jupiter v2 and PublicNode matched. The configured coverage at that read was **100%**. An address entered now fetches fresh state and can differ again. A configured exit remains conditional and may fail to execute. [Production verification](phase-5.md)

**Jupiter comparison.** Jupiter's signed-out trading terminal showed Positions, Open Orders and History tabs with a prompt to connect for trades. We could verify that Jupiter's public v2 API exposes individual TP/SL sizes and percentages, and the official CLI displays the type, trigger and account. We could not inspect the current connected position view. The proven distinction is WickLatch's address-only assembly of configured and remaining notional, the linked before/after timeline, and a what-if on the same page. A claim that Jupiter hides individual stop sizing is unsupported. [Jupiter terminal](https://jup.ag/perps/long/SOL-SOL) · [Jupiter v2 API](https://perps-api.jup.ag/v2/docs) · [CLI source](https://github.com/jup-ag/cli/blob/main/src/commands/PerpsCommand.ts)

## 3. Owner manual testing

The [owner checklist](owner-test.md) covers each core control with the expected result, including fixed and entire-position variants, position switching, both scenario inputs, source links and sharing, live lookup, watchlist, freshness, invalid and empty states, Jupiter handoff, and phone or tablet use. The stable entry point is [Open verified case](https://wicklatch-rouge.vercel.app/#case=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ). The multi-position live check was verified on production at **478132471**. It is a public address whose positions can change.

## 4. Design and product quality

**Assessment.** WickLatch reads as a focused perpetuals inspection tool. The position ruler answers the main question before users need to decode order rows. The limited scope and one source of visual emphasis help the working terminal feel coherent. The evidence disclosure and time labels do more to establish trust than a dense set of trading metrics would.

| Area | Production finding |
| --- | --- |
| Hierarchy and onboarding | The first viewport offers a public-wallet field and verified case. Notional, configured scope and remaining notional come before the history. The term “notional” may need a short explanation for new traders. |
| Typography and brand | Self-hosted Instrument Sans and tabular Plex Mono support fast scan and stable digits. The original split-ruler lockup, matching visual meter, and SVG/PNG and favicon assets are present. |
| Motion and visualization | Changes animate the bounded coverage fill and keep the chart's layout steady. The scale, labelled amounts and plain-text values carry the meaning. Reduced-motion behavior was verified. The market plot shows a lookup-time mark and evidenced trigger levels only on eligible live reads. |
| Freshness and comparison | Recorded and live states are labelled prominently. The current slot and checked time are shown, with source detail in evidence. Unknown coverage stays explicit, and the comparative timeline separates the intermediate oversized state from the final recorded ratio. |
| Evidence and errors | Compact disclosure gives links and decoded values. Keyboard focus moves into the scenario and evidence panels. The app shows checking, invalid, empty, stale and unavailable states. It does not infer loss or intent from partial coverage. |
| Phone and tablet | The measured split fits narrow screens, the order panel stacks, and transaction rows remain aligned. Chromium checked desktop, tablet and emulated phone viewports, keyboard and reduced motion, with zero axe violations in the recorded mobile view. A separate touch-emulation check verified position switching, saved-wallet refresh and both what-if inputs. A phone still requires scrolling to compare the full timeline and detailed evidence. |

All observed trading quantities come from recorded or live provider data. The scenario panel labels its inputs and results hypothetical. Actual production captures are available at [desktop 1440 × 960](screenshots/desktop.png), [tablet 820 × 1024](screenshots/tablet.png), [phone 390 × 844](screenshots/mobile.png), [live price context](screenshots/live.png) and [hypothetical scenario](screenshots/what-if.png).

The build applied the shared creative direction and the Premium UI Design, Hallmark, Impeccable, UI UX Pro Max, Brand Identity Studio, Design System, Frontend Motion Design and Frontend Visual QA guidance. Hallmark's static pass had zero failures. Its separate render tool lacked Puppeteer, so real visual inspection used Chromium through Playwright. The Impeccable pass combined the detector with an in-thread visual review. [Design decisions and findings](../DESIGN.md) · [Production QA](phase-5.md)

## 5. Hackathon competitiveness

| Official main-track consideration | Assessment |
| --- | --- |
| Real user and problem | The audience is a Jupiter trader managing fixed exits around a resize. The program evidence proves that the position changes while the fixed request can persist. User demand beyond that observation has not been validated. |
| Working end-to-end demo | A judge can use the production product, including a deterministic recorded case and real live lookup, without funding an account. Video production awaits owner approval. |
| Why Solana | Position and request accounts, program IDL, finalized slots and actual transactions supply state and provenance. Solana records make the position-to-stop linkage and independent reproduction possible. |
| Quality and technical depth | Exact micro-USD math, owner and schema verification, wallet-scoped finalized reads, venue reconciliation, independent byte checks where available, and conservative ambiguity handling make the proof replayable. |
| Standalone and repeat use | Resizing and staged exits provide recurring inspection moments. The browser-local watchlist supports that loop. No repeat usage or traction has been measured. |
| Competitive gaps | Jupiter already exposes per-order figures. Differentiation depends on the joined evidence, total configured scope and remaining notional, and what-if tool. No current connected Jupiter UI comparison, independent tester feedback, continuous history or verified cross-venue adapter is available. |

**Sponsor eligibility.** The published PREDICT Spark bounty requires the pm-AMM as a core integration. WickLatch does not use it. The Helius and OrbitFlare offers are infrastructure access; neither service was provisioned for this release. Documented Phoenix investigation and the direct Jupiter handoff do not establish sponsor usage. The demonstrated fit is the Solana main track. [Official judging, sponsors and submission rules](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

Submissions close **Tuesday, December 8 at 4 p.m. ET**. The event allows one submission per team. With RuleLock already submitted, a WickLatch entry needs organizer clarification. The owner retains submission control. [Official event](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

## 6. Demo approval gate

The product is ready for owner testing. After explicit product approval, provide an audition of a single natural, confident male voice for separate approval before producing full narration. The first five seconds of the eventual video must show the trader problem and the product's answer. Use verified production interactions and transaction evidence, then distinguish the historical case, current lookup and hypothetical example on screen. Demo production and official submission remain paused.
