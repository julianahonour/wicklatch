# Venue and partner scope

## Jupiter JLP markets

SOL, BTC and ETH share the observed JLP account layouts and six-decimal USD fields. The [market evidence capture](../evidence/jupiter-markets.json) preserves each program-owned custody prefix with the pool and mint, the base64 Position and PositionRequest accounts, and matching Jupiter API values. Solana public RPC at finalized slot **477973675** and PublicNode at **477973674** returned matching bytes. The case list covers a BTC long and an ETH long using entire-position stops, and a SOL short with a stop above its price threshold and a separate take-profit below its threshold. The real-case unit test checks all three.

| Observed case | Raw position USD in millionths | Stop |
| --- | ---: | --- |
| BTC long | 7929891952 | Entire position at or below $42,660. [Account](https://explorer.solana.com/address/DC1bYqGY4j2XKVLgxsedhnit6uf14a5DCoRD6wzc5zH2) |
| ETH long | 116343929485 | Entire position at or below $1,326.40. [Account](https://explorer.solana.com/address/CLkmy2D5V3CtRMcJ1ECWK4Sdd2ce1Zcw1ZjuarUmtR91) |
| SOL short | 2602169500 | Entire position at or above $57.19. [Account](https://explorer.solana.com/address/DvtKphvYJY44Wauej9WZPMCeGGiXrMTS4VJv5zjHY3Q2) |

The separate beta markets remain outside the JLP adapter. Venue mark price is available alongside matched v2 position data for live lookup. It is a venue observation at lookup, separate from the on-chain request trigger. No continuous chart or history is reconstructed from that point.

## Phoenix

The following documents the original checkpoint. The expansion reconciled two actual Phoenix stops and shipped a scoped adapter. [Current Phoenix evidence](expansion.md#phoenix)

Phoenix documents a public trader-state read, the Rise SDK, a separate conditional-orders account, and market and trader subscriptions. Trader accounts are keyed by authority and portfolio index, with cross margin on subaccount 0 and isolated exposure on nonzero subaccounts. Trigger rows belong to a symbol **within that subaccount**. Position-scoped brackets close the current position size and use the Phoenix mark price. Attached exits are reduce-only children that follow the filled share of their parent before detaching. Parent cancellation removes its attached children, and flips invalidate previous conditionals. The canonical API trigger rows expose status, trigger and execution ticks, attachment sequence and fillable base lots. [Accounts](https://docs.phoenix.trade/phoenix/collateral-and-accounts/accounts), [TP/SL](https://docs.phoenix.trade/phoenix/matching-engine/take-profit-stop-loss), [Trader state](https://docs.phoenix.trade/api/trader/get-trader-state), [Rise orders](https://docs.phoenix.trade/sdk/orders)

Anonymous requests to exchange status, SOL fills and six public trader-state endpoints succeeded. The authority candidates came from seven finalized SOL fill transactions. The six trader snapshots covered slots 477973627 through 477974100 and contained no active trigger rows, so there was no verified active position-to-stop case to cross-check against its on-chain conditional-orders account. In this bounded sample, Phoenix's documented schemas and public positions alone did not meet the adapter acceptance gate. WickLatch ships Jupiter JLP Perps. [Example public fill transaction](https://explorer.solana.com/tx/3qPqfyhp86oBkD25Nj6PBBhUGMEJJXh9nBmczJmwmh5riTf91tUg85BmuhFkHg2pTAhSrg4xPXnERtKBfPheYwbT)

The original release used Jupiter v2, Solana public RPC and the PublicNode read cross-check. Helius was subsequently provisioned and independently verified. OrbitFlare remains optional. [Helius evidence](expansion.md#helius-verification) A pasted public address covers the inspection workflow without Solflare. PREDICT is outside the perp workflow.
