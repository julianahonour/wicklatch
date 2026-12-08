import type { WalletSnapshot } from './snapshot.ts';

const repository = 'https://github.com/julianahonour/wicklatch';
const guide = repository + '/blob/main/docs/tester-guide.md';
const prompts = [
  'Do you trade perpetuals?',
  'Which venue do you use?',
  'How do you currently check stop-order coverage?',
  'Have you ever resized a position and subsequently checked your stop orders?',
  'Does WickLatch make this check easier?',
  'Would you use it again?',
  'What is confusing or missing?',
];
const feedback = repository + '/issues/new?' + new URLSearchParams({
  title: 'WickLatch trader feedback', body: prompts.map(prompt => `### ${prompt}\n\n`).join('\n'),
});
export function recordedCaseName(snapshot: WalletSnapshot, primary: string) {
  if (snapshot.exchange === 'Phoenix') return 'BTC and SOL entire-position stops';
  if (snapshot.wallet === primary) return 'Resize with fixed stop';
  return snapshot.inspections.some(row => row.orders.some(order => order.entirePosition)) ? 'Entire-position stop' : 'Fixed partial stop';
}

export function ProductGuide({ snapshots, primary, selectCase, openPhoenix, onAction }: {
  snapshots: WalletSnapshot[]; primary: string; selectCase: (snapshot: WalletSnapshot) => void; openPhoenix: () => void; onAction: (action: string) => void;
}) {
  return <>
    <section className="product-guide" id="how-to-use" aria-labelledby="testing-title">
      <div>
        <h2 id="testing-title">How to use WickLatch</h2>
        <ol className="guide-steps">
          {[
            ['case', 'Open the recorded Jupiter case', 'Start with a real position without connecting a wallet.'],
            ['position-overview', 'Inspect the position and stop', 'Open the stop row for the trigger and configured notional.'],
            ['position-overview', 'Read the coverage ruler', 'Compare what is set to close with the amount remaining.'],
            ['coverage-timeline', 'Replay the resize', 'Find both position changes and their transaction links.'],
            ['scenario', 'Try a hypothetical resize', 'Use the $500 position and $250 stop to see 50% coverage.'],
            ['proof', 'Verify the inputs', 'Compare the finalized slot, provider status and original accounts.'],
            ['wallet', 'Look up a public wallet', 'Choose a venue and enter only a public Solana address.'],
            ['watchlist', 'Open your local watchlist', 'Use Save wallet in the terminal to track a public address while the tab is visible.'],
            ['phoenix', 'Inspect Phoenix', 'Compare the isolated BTC and SOL full-position stops.'],
            ['venue-continuation', 'Continue to the venue', 'Follow the management link beside the inspected position.'],
          ].map(([action, title, detail]) => <li key={title}><button type="button" onClick={() => onAction(action)}>{title}</button><p>{detail}</p></li>)}
        </ol>
        <p className="fine"><a href={guide}>Browser testing guide</a>. WickLatch is read-only. Never enter a seed phrase, private key, or wallet credentials.</p>
      </div>
      <div>
        <h2>Verified case library</h2>
        <ul className="guide-links">
          {snapshots.map(snapshot => <li key={snapshot.wallet}><a href={'#case=' + snapshot.wallet} onClick={event => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            event.preventDefault(); selectCase(snapshot);
          }}>{recordedCaseName(snapshot, primary)} <span>{snapshot.exchange ?? 'Jupiter'} · Recorded</span></a></li>)}
          <li><button type="button" onClick={() => { openPhoenix(); }}>Phoenix sample wallet <span>Phoenix · Live lookup</span></button></li>
        </ul>
      </div>
    </section>
    <section className="product-guide" aria-labelledby="method-title">
      <div>
        <h2 id="method-title">From account data to coverage</h2>
        <p>WickLatch matches stops to the position, checks Solana accounts against the venue, and divides configured stop size by position size. The ruler shows the amount configured to close and the remaining amount.</p>
        <p><strong>Jupiter JLP</strong> uses position notional. <strong>Phoenix</strong> uses base lots with USD entry notional for display. Both inspect SOL, BTC and ETH within their supported account layouts.</p>
        <p className="fine"><a href={repository + '/blob/main/docs/phase-0.md'}>Jupiter methodology</a> · <a href={repository + '/blob/main/docs/expansion.md'}>Phoenix and provider evidence</a></p>
      </div>
      <div className="guide-faq">
        <h2>Common questions</h2>
        <details><summary>How do fixed and entire-position stops differ?</summary><p>A fixed Jupiter stop retains its configured reduction after a resize. An entire-position stop targets the remaining position when triggered. Phoenix coverage supports verified unattached 100% conditionals.</p></details>
        <details><summary>Why is coverage unknown?</summary><p>Sources can disagree or be stale. Overlapping, oversized or unsupported linked orders can also make the configured outcome uncertain. A partial exit may be intentional.</p></details>
        <details><summary>Can a configured stop fail?</summary><p>Yes. Triggering and execution are separate. Venue rules, keeper processing, available liquidity and market conditions can affect whether and how much executes.</p></details>
        <details><summary>What gets saved to my browser?</summary><p>When you save a public wallet, the watchlist stays in this browser. A visible tab checks one saved wallet per minute.</p></details>
      </div>
    </section>
    <section className="product-guide guide-feedback" aria-labelledby="feedback-title">
      <div>
        <h2 id="feedback-title">Trader feedback</h2>
        <p>Independent trader feedback is pending. Feedback on the coverage ruler, scenario inputs and evidence is welcome.</p>
      </div>
      <div><a href={feedback}>Share feedback on GitHub</a><p className="fine muted">Public and optional. You can also reply privately to your testing contact.</p></div>
    </section>
  </>;
}

export function ProductFooter() {
  return <footer className="app-footer"><div className="wrap"><span>WickLatch · Read-only Solana inspection</span>
      <nav aria-label="Footer"><a href="#how-to-use">Testing guide</a><a href={repository}>GitHub</a><a href={repository + '/blob/main/README.md'}>Documentation</a></nav>
    </div></footer>;
}
