# Phase 0 evidence and build decision

**Decision on December 5, 2026: proceed with Jupiter JLP Perps.** The public case below establishes both a genuine partial stop and a position increase that left its configured fixed reduction unchanged. Entire-position stops already track the position size by design. WickLatch adds the transaction-backed change history, a single calculation of configured and remaining notional, and an address-only workflow for replaying evidence and modeling size changes.

## Event and submission ownership

The official [Solana event page](https://hackathons.solana.com/hackathons/perps-and-prediction-markets) lists December 8 and its embedded event payload sets `submission_deadline` to `2026-12-08T21:00:00.000Z` (4 p.m. Eastern). Register and provide at least one GitHub, live demo, or video link. Edits are open until closing. Individuals and teams may participate, with one submission per team. If building on existing software, identify the work done during the event. The event page gives no specific video length. RuleLock was already submitted. A WickLatch entry requires organizer clarification.

## What the deployed program establishes

Jupiter JLP Perps uses [PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu](https://explorer.solana.com/address/PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu). Its upgradeable ProgramData reported last deployment slot **477642367**. The program-owned [on-chain Anchor IDL](https://explorer.solana.com/address/38GK1i4cQPAxqrbfKX4RRMNfXpKRn5PgLFHVJeXm1C8Y) is version 0.1.0. The [IDL excerpt](../evidence/jupiter-idl-excerpt.json) preserves the observed account and event schemas. The [evidence capture](../evidence/jupiter-mainnet.json) includes the decompressed IDL hash and raw account bytes. No source-to-binary verification claim is made.

The documented [position](https://developers.jup.ag/docs/perps/position-account) and [request](https://developers.jup.ag/docs/perps/position-request-account) layouts are consistent with the observed legacy Anchor accounts, with two important details from the on-chain IDL: request fields for direction and entire-position are Borsh options, and the request stores the exact position key rather than a separate collateral-custody field. The position stores collateral custody. Observed account allocations are 216 bytes for Position and 312 for PositionRequest, and allocation padding is outside the decoded struct. USD size and trigger price use integer millionths of USD. Size is stored position notional. Request mint indicates the desired payout asset, which can differ from the position's collateral and market mint.

- The deployed schema includes `createDecreasePositionRequest2` and `updateDecreasePositionRequest2` as well as `instantCreateTpsl` and `instantUpdateTpsl`. They share the PositionRequest account model. The instant update carries size and trigger price. In the observed full-stop edit the keeper used `closePositionRequest3` followed by `instantCreateTpsl` at the **same** request address. Address equality alone cannot prove a stop went unchanged. [Edit transaction](https://explorer.solana.com/tx/41FqpQJLbD2zXy3eqCBL88AhuZNTxA9qhM8zKuuGTnRgdL7k2GdDC8ixTzfkMt88d5heuaDpCz4hL9rQbETPHyyX)
- A conditional decrease below or at the trigger is a long stop. A conditional decrease above or at the trigger is a short stop. The opposite direction is take-profit. Pending increase requests and market decreases are outside the stop calculation. The deployed keeper execution instructions use a custody oracle account. The API's mark-price field is a different input from the request trigger, and this evidence does not measure the realized execution price.
- An unexecuted, reconciled Trigger/Decrease request is a pending configuration. With `entirePosition: true`, it closes remaining position size if it executes. Zero raw size is valid for this flag. With `false`, `sizeUsdDelta` is the configured reduction. The case below directly demonstrates persistence after both a reduction and an increase. Oversized requests can remain stored. The evidence does not establish whether that oversized request would reject or resize at execution. A missing entire-position flag is unsupported.
- A cancelled request can close its account. A successful trigger can also close the request, so absence alone does not establish the reason. A finalized historical TP/SL execution used `DecreasePositionWithTpslAndInternalSwap` and `ClosePositionRequest2` in one successful transaction. This execution proves lifecycle behavior at its recorded slot, before the latest deployment. Current account and edit evidence supports pending and close behavior. [Historical execution](https://explorer.solana.com/tx/4HKSVSXhkMQAT4PRbKvs3LAvZbfeTV25HDzQcYBM5ezitDsqazZE1MmjxGEURoEGb7NQE7ByWnF9tBBKvA8jiT6M)
- The deployed request layout contains no per-request expiry or OCO/OTO link field. The Jupiter API has an expired-order endpoint, and program execution or keeper filtering can impose additional conditions. An account missing from the venue list, one predating the current position, or conflicting or overlapping requests cannot justify exact executable coverage. Multiple pending stops are listed individually. Combined coverage remains unknown where execution ordering or interaction can change the result. The product evaluates configured coverage, conditional on execution.
- Jupiter's beta markets use a separate workflow and are outside this JLP adapter. The signed-out venue UI distinguishes JLP and Beta markets. [Jupiter Perps](https://jup.ag/perps/long/SOL-SOL), [Jupiter accounts documentation](https://docs.gum.ag/perps/accounts)

## Public example

The paired account reads at finalized slots **477968685** (Solana public RPC) and **477968684** (PublicNode) returned byte-identical account data. Slot 477968685 has block time **2026-12-05 23:50:59 UTC**. Jupiter's v2 API independently reported the same individual position notional, stop amounts, designations and prices, with a per-order rounded-up-looking percentage of 94 for the main stop. Use exact integer ratios from chain inputs rather than relying on the venue display rounding.

| Case | Position | Pending stop | Configured coverage in the recorded snapshot |
| --- | --- | --- | --- |
| Resized SOL long | [CQRJWEX5…](https://explorer.solana.com/address/CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV) | [EpdZq3ww…](https://explorer.solana.com/address/EpdZq3wwadM6h9Z6hNTQkRmREv9m8sjaU5XuhNozNkTo), $297.49 fixed, at or below $52.30 | $297.49 / $318.810810 = **93.31%**, $21.320810 remaining. The separate $312.47 take-profit is excluded. |
| SOL long, single fixed stop | [CxbHsCi1…](https://explorer.solana.com/address/CxbHsCi1uJhK8EiegDDnUkG6Lzq5aZ3AsJLipsAmVu8f) | [BVAbLbM4…](https://explorer.solana.com/address/BVAbLbM4rwGG2tCdSerBEowD3Sq2T1fG73jMfwvhBEoQ), $13,272.347100 fixed, at or below $55.30 | $13,272.347100 / $27,110.330350 = **48.96%**, $13,837.983250 remaining. |
| SOL long, entire position | [CX4UTuSJ…](https://explorer.solana.com/address/CX4UTuSJ37CZuekuHqWvzdr45xNpdRK8MFMyaCiB5Bv9) | [4cAHob1Z…](https://explorer.solana.com/address/4cAHob1ZmcL9G2LNMCLrT8hBo6uBXeDsQJQjVKdvhdUY), entire position, at or below $56.28 | Raw fixed size 0 with entire-position true. Current recorded notional **$37,026.198352** is the configured scope. |

### Confirmed change on the main case

| Finalized slot and index | Observation |
| --- | --- |
| 477597309 / 270 | Initial `InstantIncreasePositionEvent` records $413.734510 position size. [Transaction](https://explorer.solana.com/tx/3CEd1FMGKiebdWjUD1m96ZdCreVytopvPCs4mHtznu3VB5W1yQd4homrQom4hjgFFNZAzFwcHrRLVKVn7qXxPn1F) |
| 477598696 / 254 | Creates the $297.49 fixed stop and a separate take-profit. The initial fixed stop was about 71.90% of recorded size. [Transaction](https://explorer.solana.com/tx/3mFHDr9zbYmDJrh1ZVyWJKw4vqfSXyQfR3jE6nPVk7trqXAJz5LbBR4rFNztitarnacc9BhE8Y9QnCsCpZGjVzAL) |
| 477964413 / 119 | `InstantDecreasePositionEvent` records $38.684510 remaining after a $375.05 decrease. The configured stop exceeded position size by $258.805490. Executable coverage for this state is unknown. [Transaction](https://explorer.solana.com/tx/FprtdJssXj4uQALDSsWcgngrzA25LkjcDLB1L5XwbNRY7T7X8cvFF7yaotfZVyd7bhC7WsSiZubDzY4zpuo1gNf) |
| 477966385 / 348 | `InstantIncreasePositionEvent` records a $280.126300 increase to $318.810810. Neither resize transaction contains the stop key among static or loaded accounts. Finalized history of that stop between creation and capture shows only the creation transaction. [Transaction](https://explorer.solana.com/tx/uo5TPVmipn9QgTyyTGcS7XtkZC8YWrEwpcpNUxSUXp9hVL8R1JnvwYmaSLJkP1eaXvFAjSoCPdKMcUz22CCdYyB) |

The history provides discrete observations and does not assign intent, a failed fill, or a loss to the trader.

## Reproduce

1. Use public Solana JSON-RPC `getMultipleAccounts` with the position and requests above, `encoding: "base64"` and `commitment: "finalized"`. Compare the stored capture for historical values. Present account state may have changed. Check program ownership and the first eight bytes of SHA-256 of `account:Position` or `account:PositionRequest`.
2. Call `getProgramAccounts` for the JLP program with `withContext: true`, `commitment: "finalized"`, and a single memcmp filter at byte 8 for the wallet address. This yields a consistent position and order set in one RPC call. It worked on Solana's public mainnet endpoint. PublicNode requires a personal token for program scans. PublicNode supported an independent keyed account read.
3. Call `getSignaturesForAddress` on the position and stop, then `getTransaction` with `maxSupportedTransactionVersion: 0` for the listed transactions. Resolve address-table keys as static keys, then loaded writable keys, then loaded readonly keys. Decode event CPI data after its eight-byte tag and eight-byte event discriminator. The capture preserves the raw event bytes and exact relevant fields.
4. Query [the main case in Jupiter v2](https://perps-api.jup.ag/v2/positions?walletAddress=3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ) for the venue comparison. Its result is current and has no shared RPC context slot. [v1 reference](https://perps-api.jup.ag/v1/docs), [v2 reference](https://perps-api.jup.ag/v2/docs), [Helius data documentation](https://www.helius.dev/docs/getting-data)

## Existing workflow and user validation

Jupiter's signed-out JLP web terminal has Positions, Open Orders and History tabs and prompts for wallet connection to see trades. The connected view was outside this inspection. Jupiter Portfolio also supports public-address watch mode. The official CLI supports address-only positions and history. Its JSON prints TP/SL type, trigger and address, and its human-readable table selects the first TP and SL. The underlying Jupiter API does contain individual order size percentages. WickLatch's differentiation is the joined remaining-notional calculation, transaction-backed resize history and what-if. [Jupiter UI](https://jup.ag/perps/long/SOL-SOL), [portfolio FAQ](https://support.jup.ag/), [CLI source](https://github.com/jup-ag/cli/blob/main/src/commands/PerpsCommand.ts)

Public discussions show that traders wanted deliberate partial stops before the feature shipped, and that multiple partial TP/SL later shipped. Treat this as context and a recruitment lead, without counting posts as validation of WickLatch. [Partial-stop discussion](https://www.reddit.com/r/jupiterexchange/comments/1gtq767/), [release discussion](https://www.reddit.com/r/jupiterexchange/comments/1kj361z/), [Jupiter Research](https://discuss.jup.ag/t/perpetuals-limit-orders/16883)

Questions for owner-recruited testers:

1. How do you currently check how much of a Jupiter Perps position your stops would close?
2. When you add to or reduce a position, how do you decide whether to change each stop? When do you deliberately leave part of a position without a stop?
3. After changing position size, would you use an address-only coverage check? What would it need to show before you trust the result?

No testers have been contacted or interviewed. Phoenix documentation was read for orientation. The case and the gate use Solana RPC, PublicNode and Jupiter. No Helius or OrbitFlare credential was configured in the session. [Phoenix API guide](https://www.phoenix.trade/learn/trade-perps-with-api)
