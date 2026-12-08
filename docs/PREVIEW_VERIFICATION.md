# Premium preview verification

The release branch preserves the public production checkpoint at commit `9c4c7b12a2a761ceb66afd565d10c678bdb2d433`. The redesign rollback point is `2e28bd2b4b8ce5baa74864d8cea5813e217273b5`. The private review build ran at application commit `a9f5d878a310a002a9c8fd2f903f4d558c9e9155`. [Protected preview](https://wicklatch-ekjej2dba-julianahonour20-8470s-projects.vercel.app/) · [Current production](https://wicklatch-rouge.vercel.app/)

The production release supersedes this preview. [Production verification](PRODUCTION_RELEASE.md)

## Browser acceptance

Chromium exercised the signed-out local preview at 1920, 1440, 1280, 768 and 390 CSS pixels. The resize instrument moved from a 0.919 position scale to 0.086 across at least three distinct sampled frames at each width. Reduced motion disabled the scale transition and ticker movement. The mobile axe scan returned zero violations. The legacy browser smoke passed recorded cases, Jupiter What-if, position switching, live wallet lookup, invalid inputs, watchlist persistence, stale state on provider error, evidence sharing, Phoenix chart ranges and keyboard candle inspection.

[Desktop preview](screenshots/premium/home-desktop.png) · [Mobile preview](screenshots/premium/home-mobile.png) · [Terminal](screenshots/premium/terminal-desktop.png) · [Mobile replay](screenshots/premium/replay-mobile.png) · [Prior desktop](screenshots/expansion/desktop.png) · [Prior mobile](screenshots/expansion/mobile.png)

Hallmark and Impeccable informed layout and accessibility review. Browser renders were inspected directly in Playwright. Hallmark’s final static check had zero failures. Its separate Puppeteer render tier was unavailable. The hero keeps the requested second action and the existing Instrument Sans face.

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

## Video review

The review cut uses genuine Chromium footage and the approved single neural male voice. The first five seconds show the genuine Jupiter SOL position, $297.49 configured stop, 93.31% coverage and $21.32 remaining. The edit includes the resize, hypothetical inputs, account and transaction references, a live Helius-backed observation, and the Phoenix and watchlist flows. The MP4 has 1920 × 1080 H.264 video at 30 fps, AAC narration and a 104-second duration. WebVTT captions and a real screenshot poster are served alongside it. The editable Remotion project and the FFmpeg export path share the footage, cuts and narration. The final export used FFmpeg after the Remotion frame server returned `ERR_NETWORK_CHANGED`. The verified media decoded cleanly, and the authenticated desktop player played and sought to 1:16 with 18 caption cues. The authenticated 390 px player played and sought successfully. Its hosted caption track did not load in the verification harness before timeout. The identical local 390 px player displayed all 18 cues. The hosted WebVTT matched the verified local file byte for byte and the preview returned HTTP byte ranges for seeking.

[Desktop playback capture](screenshots/premium/player-desktop.png) · [Watch the protected demo](https://wicklatch-ekjej2dba-julianahonour20-8470s-projects.vercel.app/#demo) · [Motion walkthrough](https://wicklatch-ekjej2dba-julianahonour20-8470s-projects.vercel.app/demo/resize-motion.mp4) · [Caption track](https://wicklatch-ekjej2dba-julianahonour20-8470s-projects.vercel.app/demo/captions.vtt) · [Editable source](../video/README.md)
