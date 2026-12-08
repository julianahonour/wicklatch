# WickLatch user testing

Independent perpetual futures trader testing is underway. **Participant feedback is pending.** Automated checks and product QA are documented separately and do not count as participant feedback.

## Method

Use the same reviewed build on a desktop or mobile browser. Let participants work without coaching through the [browser testing guide](tester-guide.md). Ask them to think aloud and explain the result in their own words. A recorded case is sufficient. Participants can use a public wallet of their choice for live inspection. No wallet connection, credentials, deposits or transactions are required.

| Task | What to observe |
| --- | --- |
| Open the recorded Jupiter case | Can the participant identify the position, fixed stop, configured coverage and amount remaining? |
| Review the resize | Can they tell why the intermediate state is unknown and what remained fixed? |
| Run a scenario | Can they change the position and stop independently and distinguish the hypothetical result from recorded figures? |
| Verify the result | Can they follow an account or transaction link and explain the source and finalized slot? |
| Inspect a public wallet | Can they distinguish live, stale, unavailable and recorded states? |
| Check Phoenix and the watchlist | Can they change venue and explain what the browser-local watchlist does? |

Ask what the participant uses today, when they last resized a position, how they recheck exits, and what would make them return. Collect feedback via [GitHub issues](https://github.com/julianahonour/wicklatch/issues/new) or the private feedback route offered when inviting them.

## Participant feedback

No independent feedback has been received for this record. Add only actual feedback. Ask permission before publishing an identifiable quote, name, recording or account address. Omit unnecessary identifiers and encourage participants to reproduce with the recorded wallet.

## Findings, bugs and fixes

Earlier product QA identified that the scenario’s position and fixed-stop inputs could be confused. The release now labels them separately and includes **$500 position, $250 stop**. This is an earlier usability finding, separate from pending independent feedback. [Before-and-after release evidence](expansion.md#production-acceptance)

There are no independent tester-reported bugs recorded yet. For an incoming reproducible issue, record the build commit, device, task, steps, expected and observed behavior, severity, supporting evidence and fix status. Preserve a before capture before changing the interface, then attach a retest and after capture for the same steps. Address wrong coverage, stale data presented as live, broken core flows, and keyboard or mobile blockers before lower-severity polish.

## Remaining limitations

A configured stop may fail to execute. Unsupported, ambiguous or oversized orders may show unknown coverage. A live wallet can change between observations. Independent RPC comparison can be unavailable. Phoenix coverage supports the verified position-scoped subset, and the watchlist operates locally while the tab is visible. [Technical limits](expansion.md)
