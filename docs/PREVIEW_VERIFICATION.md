# Premium preview verification

The release branch preserves the public production checkpoint at commit `9c4c7b12a2a761ceb66afd565d10c678bdb2d433`. The redesign rollback point is `2e28bd2b4b8ce5baa74864d8cea5813e217273b5`. The new experience is deployed for authenticated preview review. [Current production](https://wicklatch-rouge.vercel.app/)

## Browser acceptance

Chromium exercised the signed-out local preview at 1920, 1440, 1280, 768 and 390 CSS pixels. The resize instrument moved from a 0.919 position scale to 0.086 across at least three distinct sampled frames at each width. Reduced motion disabled the scale transition and ticker movement. The mobile axe scan returned zero violations. The legacy browser smoke passed recorded cases, Jupiter What-if, position switching, live wallet lookup, invalid inputs, watchlist persistence, stale state on provider error, evidence sharing, Phoenix chart ranges and keyboard candle inspection.

[Desktop preview](screenshots/premium/home-desktop.png) · [Mobile preview](screenshots/premium/home-mobile.png) · [Terminal](screenshots/premium/terminal-desktop.png) · [Mobile replay](screenshots/premium/replay-mobile.png) · [Prior desktop](screenshots/expansion/desktop.png) · [Prior mobile](screenshots/expansion/mobile.png)

Hallmark and Impeccable informed layout and accessibility review. Browser renders were inspected directly in Playwright. Hallmark’s separate Puppeteer render tier was unavailable. The hero keeps the requested second action and the existing Instrument Sans face.

## Mainnet integration

The previous production marker stayed on `9c4c7b1`. A current Jupiter check used Helius at finalized slot **478839204** and matched PublicNode. A Phoenix lookup used Helius at finalized slot **478839206** and returned no currently open positions for that address. The demo’s separate Jupiter live capture used Helius at **478837252** and matched PublicNode at **478837257**. The preview deployment uses the public Solana RPC fallback because the Helius secret is scoped to Production. An authenticated preview read confirmed that fallback and the independent comparison.

A rerun of finalized custody reads returned matching bytes at slot **478834533**. The fresh transaction comparison was intermittent. The existing signed results remain reproducible when both endpoints are available. [Prior finalized transaction comparison](../evidence/helius-mainnet.json)

## Verification commands

```sh
npm test
npm run typecheck
npm run verify:evidence
npm run build
```

All 14 automated checks passed. The recorded evidence replay and production build passed. Use `node scripts/verify-premium.mjs` with installed Chromium and Playwright for the responsive and motion checks. [User testing methodology](USER_TESTING.md) · [Hackathon checklist](checklist.md)
