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

export function ProductGuide({ snapshots, primary, selectCase, openPhoenix }: {
  snapshots: WalletSnapshot[]; primary: string; selectCase: (snapshot: WalletSnapshot) => void; openPhoenix: () => void;
}) {
  return <>
    <section className="product-guide" id="testing" aria-labelledby="testing-title">
      <div>
        <h2 id="testing-title">Check coverage in three steps</h2>
        <ol>
          <li>Open a recorded case or inspect a public wallet on its venue.</li>
          <li>Read the coverage ruler and compare the active stops with the position. Try <strong>What if?</strong> on Jupiter.</li>
          <li>Open <strong>Evidence</strong> to see the finalized slot, account links and calculation.</li>
        </ol>
        <p className="fine"><a href={guide}>Browser testing guide</a> · No wallet connection, deposit or signature required.</p>
      </div>
      <div>
        <h2>Verified case library</h2>
        <ul className="guide-links">
          {snapshots.map(snapshot => <li key={snapshot.wallet}><a href={'#case=' + snapshot.wallet} onClick={event => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            event.preventDefault(); selectCase(snapshot); document.getElementById('page-title')?.focus();
          }}>{recordedCaseName(snapshot, primary)} <span>{snapshot.exchange ?? 'Jupiter'} · Recorded</span></a></li>)}
          <li><button type="button" onClick={() => { openPhoenix(); document.getElementById('page-title')?.focus(); }}>Phoenix sample wallet <span>Phoenix · Live lookup</span></button></li>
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
        <p>The owner’s hands-on test led to separate position and stop fields and the one-click 50% scenario. Recruited trader feedback is still pending.</p>
      </div>
      <div><a href={feedback}>Share feedback on GitHub</a><p className="fine muted">Public and optional. You can also reply privately to the owner who invited you.</p></div>
    </section>
  </>;
}

export function ProductFooter() {
  return <footer className="app-footer"><div className="wrap"><span>WickLatch · Read-only Solana inspection</span>
      <nav aria-label="Footer"><a href="#testing">Testing guide</a><a href={repository}>GitHub</a><a href={repository + '/blob/main/README.md'}>Documentation</a></nav>
    </div></footer>;
}
