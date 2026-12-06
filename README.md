# WickLatch

See how much of a Jupiter JLP Perps position its stops are set to close.

Open the recorded SOL resize case without signing in or paste a public Solana address for an inspection. WickLatch uses finalized Solana account data, Jupiter v2 and a secondary RPC comparison where available. Read the [real case and replay instructions](docs/phase-0.md).

## Local setup

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
```

To configure an optional provider, copy [.env.example](.env.example) to `.env.local` and set the server-side values. The default uses public Solana RPC and PublicNode. Only a public Solana address is needed.

```sh
npm test
npm run typecheck
npm run verify:evidence
npm run build
```

The recorded case and layout are available in the production build. Vercel serves the `POST /api/inspect` read-only function. A stored stop is conditional, and partial exits may be intentional.
