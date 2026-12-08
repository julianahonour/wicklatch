# Production release verification

[WickLatch](https://wicklatch-rouge.vercel.app/) is a public, read-only perpetual futures stop-coverage terminal. Its recorded case, interactive guide and demo are available in the browser without authentication or wallet connection.

[Watch the demo](https://wicklatch-rouge.vercel.app/#demo) · [MP4](https://wicklatch-rouge.vercel.app/demo/wicklatch.mp4) · [English captions](https://wicklatch-rouge.vercel.app/demo/captions.vtt) · [Evidence gallery](https://wicklatch-rouge.vercel.app/#verification) · [Brand files](../public/brand)

## Reproduce

Run `npm test`, `npm run typecheck`, `npm run verify:evidence` and `npm run build` from the repository root. With Playwright and Chromium available, run `node scripts/verify-production.mjs https://wicklatch-rouge.vercel.app` for the public browser checks. The optional `WICKLATCH_PLAYWRIGHT_MODULE` and `WICKLATCH_CHROME_PATH` variables point to locally installed tools.

The prior production release marker is `9c4c7b12a2a761ceb66afd565d10c678bdb2d433`. The repository rollback checkpoint is `2e28bd2b4b8ce5baa74864d8cea5813e217273b5`. [Provider evidence](expansion.md#helius-verification) · [User testing](USER_TESTING.md) · [Submission answers](submission-draft.md)
