# Hackathon readiness checklist

The official event lists December 8, 2026 as the deadline and one submission per team. The official timeline gives **4 p.m. ET**. RuleLock has already been submitted. Whether the same team may enter WickLatch remains unresolved pending organizer clarification. [Official event and judging](https://hackathons.solana.com/hackathons/perps-and-prediction-markets)

| Requirement | Status | Evidence |
| --- | --- | --- |
| Target users and observed problem | Met | Perpetual traders checking fixed exits after a resize. The recorded Jupiter position changed while its fixed stop remained unchanged. [Resize evidence](phase-0.md) |
| Existing alternatives | Met | Jupiter CLI documents partial decreases and full closes. Phoenix documents attached bracket and position-scoped stop types. Earlier Jupiter public discussions describe friction around partial exits, and Jupiter subsequently announced native partial and multiple stops. These are context, separate from participant validation. [Jupiter CLI](https://github.com/jup-ag/cli/blob/main/docs/perps.md) · [Phoenix orders](https://docs.phoenix.trade/phoenix/matching-engine/take-profit-stop-loss) · [Jupiter forum](https://discuss.jup.ag/t/perpetuals-limit-orders/16883) · [Jupiter upgrade announcement](https://www.reddit.com/r/jupiterexchange/comments/1kj361z/) |
| Distinctive mechanism and repeat-use value | Met | An independent, read-only coverage calculation, remaining notional, resize replay and scenario tool make the check repeatable after size changes. |
| Evidence of repeat use and independent feedback | Unmet | Independent feedback is pending. The browser guide and optional feedback channel are available. [Testing guide](tester-guide.md) |
| Solana relevance and mainnet outcome | Met | Finalized program accounts and actual transaction data establish the observed configuration. No stop execution outcome or trader intent is inferred. |
| Helius and fallback | Met | Verified finalized Helius reads for both venues, independently compared with PublicNode. Simulated outage exercised Solana public RPC fallback. [Sanitized evidence](../evidence/helius-mainnet.json) |
| Phoenix | Partially met | Live account reconciliation and recorded SOL/BTC examples. Fixed, linked, legacy and overlapping configurations can remain unknown. [Phoenix evidence](expansion.md#phoenix) |
| End-to-end workflow and product accessibility | Met | Recorded case, public inspection, scenarios, watchlist, market context, evidence and venue continuation. See the release verification for browser results. |
| Professional interface, evidence gallery and motion | Met | Responsive ruler, scroll replay, reduced-motion mode, interactive guide and inspectable sources. [Design](../DESIGN.md) |
| Public repository, README and reproducible verification | Met | The repository contains reproducible commands, tests, capture inputs, commit history and scope. [README](../README.md) |
| Demo public availability | Met | Signed-out desktop and phone playback, seeking to 1:16 and active captions passed. [Production verification](PRODUCTION_RELEASE.md) · [Public demo](https://wicklatch-rouge.vercel.app/#demo) |
| Limits and event-period contributions | Met | Scope and gaps are recorded in the README. Git history establishes implementation dates. |
| PREDICT sponsor bounty | Not applicable | WickLatch does not use the PREDICT pm-AMM. No sponsor prize qualification is claimed. |
| Second-entry eligibility | Unmet | Organizer confirmation is pending. |
