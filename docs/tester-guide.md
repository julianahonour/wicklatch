# Try WickLatch in three minutes

Open [WickLatch](https://wicklatch-rouge.vercel.app/) in your browser. You can complete every step without signing in, connecting a wallet, or funding an account.

1. **Read the recorded case.** Click **Open verified case**. In your own words, what would the $297.49 stop be set to close, and how much of the $318.81 displayed notional would remain? Which exit order is excluded?
2. **Try a hypothetical change.** Click **What if?** and change the position size to **500** while leaving the stop at **297.49**. What changed? Close the panel to return to the recorded values.
3. **Inspect the evidence.** Open **Evidence**, expand **Decoded inputs and replay** and open the stop account link. Then open the position-increase transaction in the coverage timeline. The snapshot is dated and the explorer can show a newer account state.
4. **Try a live lookup.** Paste a public address you're comfortable using and click **Inspect wallet**. A position-free address is suitable for checking the empty state. You can use the [public recorded address](https://explorer.solana.com/address/3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ) for a separate live lookup. Its current configuration can differ from the example.

## Share feedback

Reply privately to the owner who invited you, or open a [public GitHub issue](https://github.com/julianahonour/wicklatch/issues/new) using the recorded case for reproduction. Share personal addresses only if you choose. A screenshot or steps are enough to report a bug.

- How do you currently check how much of a position your stops are configured to close?
- When are partial exits intentional for you? Which parts of WickLatch made that clear or confusing?
- Would you use this after adding or reducing size? What would you need to check before trusting it?

The owner will request permission before quoting your feedback, and can record the feedback without your name or wallet address. The repository currently has no participant feedback to report.
