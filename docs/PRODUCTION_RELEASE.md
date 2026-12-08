# Production release verification

WickLatch is a working, public, read-only perpetual futures intelligence product on Solana. Live Jupiter and Phoenix integrations reconcile venue data with finalized Helius account reads. Recorded mainnet evidence is genuine; What-if calculations are hypothetical. Order placement, modification and execution remain with the respective trading platforms.

[Production](https://wicklatch-rouge.vercel.app/) · [Public demo](https://wicklatch-rouge.vercel.app/#demo) · [Direct MP4](https://wicklatch-rouge.vercel.app/demo/wicklatch.mp4) · [English captions](https://wicklatch-rouge.vercel.app/demo/captions.vtt) · [Evidence gallery](https://wicklatch-rouge.vercel.app/#verification) · [Repository](https://github.com/julianahonour/wicklatch) · [Submission answers](submission-draft.md)

## Release identity and public access

Verification completed December 8, 2026. The public application reports source commit **`f7860ac1efc6450456204d388e15191e64d9ffc5`**, the approved terminal and narrated walkthrough release. The GitHub main branch contained this release before the final documentation update. Subsequent documentation, screenshot, evidence and QA-selector changes do not change the deployed application.

Vercel deployment **`dpl_9VDi2Z6678B5F9SKYHiaZFPY5NC2`** is READY, targets production and has `wicklatch-rouge.vercel.app` as an alias. Its generated URL is `wicklatch-45sfex2na-julianahonour20-8470s-projects.vercel.app`. This CLI deployment does not provide a Git commit in the inspected deployment metadata; source identity is verified through the public HTML release marker. The public alias was checked without authentication, bypass headers or cookies. The deployment inspection used existing credentials only to read metadata.

The public application, demo document, evidence document, captions, poster and PNG logo returned HTTP 200. The MP4 returned HTTP 200 for the full file and HTTP 206 for a byte-range request. GitHub reports a public repository with main as the default branch. [Sanitized public checks](../evidence/production-release-public.json)

No new deployment was needed for this documentation handoff. Existing environment variables and credentials were preserved. The prior production marker remains `9c4c7b12a2a761ceb66afd565d10c678bdb2d433`; the repository rollback checkpoint remains `2e28bd2b4b8ce5baa74864d8cea5813e217273b5`.

## Production screenshots

These images were captured from the public production alias in fresh signed-out Chromium contexts, with actual production fonts and data. They replace preview imagery in the README.

| View | Desktop | Phone |
| --- | --- | --- |
| Product and recorded case | [1440 px](screenshots/production/home-1440.png) | [390 px](screenshots/production/home-390.png) |
| Coverage terminal | [1440 px](screenshots/production/terminal-1440.png) | [390 px](screenshots/production/terminal-390.png) |
| Demo at 1:16 with active captions | [1440 px](screenshots/production/player-1440.png) | [390 px](screenshots/production/player-390.png) |

## Public browser results

The final signed-out production browser checks passed at 1440 and 390 CSS pixels: recorded Jupiter 93.31% coverage; hypothetical $500 position / $250 stop producing 50% coverage; saved-wallet persistence; Phoenix BTC-to-SOL position switching; venue continuation link; account and transaction evidence; guide and evidence gallery; and demo playback. Both contexts completed without JavaScript page errors or horizontal page overflow.

The existing responsive QA also checked production at 1920, 1440, 1280, 768 and 390 CSS pixels. It samples movement across multiple frames of the resize instrument and verifies reduced motion disables its transition and the ticker animation. [Detailed browser evidence](../evidence/production-release-browser.json)

The QA script's obsolete “interactive walkthrough” selector was updated to the current “How to use” link. An interrupted responsive run encountered `ERR_NETWORK_CHANGED`; only the remaining viewport checks were resumed. The older temporary screenshot script also timed out on its section-heading check; the maintained production browser script completed all its checks and produced the published screenshots. No application change was required.

## Live finalized provider evidence

The recovered release checks are timestamped observations, not promises that a wallet retains the same positions.

| Observation (UTC, December 8) | Finalized source | Independent check | Result |
| --- | --- | --- | --- |
| Jupiter, 05:44:02 | Helius slot 478878144 | PublicNode slot 478878145, matched | Live response, one position |
| Phoenix follow-up, 05:45:14 | Helius slot 478878484 | PublicNode slot 478878484, matched | Live response, two positions, venue matched |

The first Phoenix samples at 05:44 had unavailable independent comparison. The follow-up establishes a successful comparison without hiding those unavailable observations. [Initial observations](../evidence/production-release-initial.json) · [Phoenix follow-up](../evidence/production-release-phoenix.json)

Earlier verification matched full bytes for three Jupiter custody accounts and finalized Phoenix conditional-stop transaction data. The Solana public RPC fallback passed the earlier provider-outage and preview verification; this documentation continuation did not repeat that successful work. [Provider comparison](../evidence/helius-mainnet.json) · [Fallback and prior acceptance](PREVIEW_VERIFICATION.md) · [Integration details](expansion.md)

## Approved demo and upload files

The approved video was preserved, not regenerated. Full public downloads matched the repository MP4 byte for byte: **11,650,992 bytes**, SHA-256 **`f5d5e022ca057529e9ee4b1dd7082cc2e917e09554a21906324b05c3a5a6a019`**. Media inspection reports **104 seconds**, **1920 × 1080**, **30 fps**, **H.264** and **AAC**. Both public desktop and phone players played, sought to **76 seconds**, loaded **18 caption cues** and displayed one active cue. Native controls and inline playback are enabled; autoplay is disabled.

Windows upload copies were created and checked against the existing files:

- Demo: `C:\Users\ADMIN\Downloads\WickLatch-Final-Demo.mp4`
- Existing professional PNG wordmark: `C:\Users\ADMIN\Downloads\WickLatch-Logo.png`
- Logo SHA-256: `16bc2f137cb07444f54fdf1c024d3f8de8185351421725c19f4d60f81e2d220f`

Windows Explorer and PowerShell launch attempts returned `Exec format error` in this environment. The files are present in Downloads; Explorer could not be opened automatically. [Public PNG logo](https://wicklatch-rouge.vercel.app/brand/wordmark-dark.png) · [Editable approved video source](../video/README.md)

## Technical verification and reproduction

All **14 automated unit and API checks**, TypeScript checking and recorded evidence replay passed again during the final documentation continuation. The production build had already passed for the deployed release; application code and dependencies were unchanged, so that successful build was not repeated.

```sh
npm ci
npm test
npm run typecheck
npm run verify:evidence
npm run build
```

With Playwright and Chromium installed, reproduce the public workflow and responsive motion checks:

```sh
node scripts/verify-production.mjs https://wicklatch-rouge.vercel.app f7860ac1efc6450456204d388e15191e64d9ffc5
node scripts/verify-premium.mjs https://wicklatch-rouge.vercel.app
```

Set `WICKLATCH_PLAYWRIGHT_MODULE` and `WICKLATCH_CHROME_PATH` when using locally installed tooling. `npm run verify:helius` requires the documented server-side key and checks independent provider agreement; endpoint availability can vary. [Helius setup](expansion.md#provision-helius) · [Evidence replay](phase-0.md#reproduce)

## User testing and submission readiness

Independent trader feedback remains pending. Browser QA is technical testing, not external user validation. [Testing status](USER_TESTING.md) · [Three-minute testing guide](tester-guide.md)

The README includes product positioning, Solana/Helius/Jupiter/Phoenix context, actual production screenshots, website and video links, problem and solution, testing guide, mainnet evidence, architecture, verification, current limitations, future development and user-testing status. Its future development section explicitly describes potential capabilities rather than current functionality.

Second-entry eligibility remains unresolved. No submission has been made. The official rules still specify one submission per team; organizer confirmation is required because RuleLock has already been entered. The official deadline is **December 8, 2026, 4 p.m. ET**, equivalent to **21:00 UTC / 10 p.m. Nigeria**. [Official event rules and timeline](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)
