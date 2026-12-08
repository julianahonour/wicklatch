import { useRef } from 'react';
import { explorer, money } from './format.ts';
import type { Recorded } from './components.tsx';
import type { WalletSnapshot } from './snapshot.ts';

const repo = 'https://github.com/julianahonour/wicklatch/blob/premium-preview';

export function VerificationGallery({ recorded, phoenix }: { recorded: Recorded; phoenix: WalletSnapshot }) {
  const rail = useRef<HTMLDivElement>(null);
  const historical = recorded.timeline.slice(1).map((event, index) => ({
    title: event.label, kind: 'Recorded mainnet evidence', venue: 'Jupiter / SOL long', slot: event.slot,
    description: [
      '$297.49 fixed stop and a separate take-profit. The take-profit is excluded from coverage.',
      '$38.684510 after reduction. The fixed stop exceeded position size, leaving coverage unknown.',
      '$318.810810 after increase. The unchanged stop covers 93.31%, leaving $21.320810.',
    ][index], href: explorer(event.signature, 'tx'), label: 'View Solana transaction',
  }));
  const jupiterStops = recorded.snapshots.filter(row => row.wallet !== recorded.primary).map(row => {
    const { orders, position } = row.inspections[0];
    const stop = orders.find(order => order.role === 'stop-loss')!;
    return {
      title: stop.entirePosition ? 'Entire-position stop' : 'Partial configured stop', kind: 'Recorded mainnet evidence',
      venue: 'Jupiter / ' + position.asset, slot: row.slot,
      description: stop.entirePosition ? 'The order is configured for the entire position.' : money(stop.configuredUsd) + ' fixed stop on ' + money(position.sizeUsd) + ' notional.',
      href: explorer(stop.address), label: 'View stop account',
    };
  });
  const placement = phoenix.transactions?.[0];
  const entries = [...historical, ...jupiterStops,
    ...(placement ? [{ title: 'Position-scoped conditional stop', kind: 'Recorded mainnet evidence', venue: 'Phoenix / SOL long',
      slot: placement.slot, description: 'Unattached 100% stop on an isolated position. The conditional account matches the venue evidence.',
      href: explorer(placement.signature, 'tx'), label: 'View Solana transaction' }] : []),
    { title: 'Multiple or unresolved stops', kind: 'Reproducible test fixture', venue: 'Coverage engine', slot: null,
      description: 'Overlapping and unresolved requests leave combined coverage unknown.', href: repo + '/test/coverage.test.ts', label: 'Review automated fixtures' },
    { title: 'RPC outage and fallback', kind: 'Simulated failure condition', venue: 'Jupiter / Phoenix', slot: null,
      description: 'An unavailable Helius endpoint exercises public Solana fallback and an independent check when available.',
      href: repo + '/docs/expansion.md#helius-verification', label: 'Read the fallback verification' },
    { title: 'Independent account comparison', kind: 'Historical production observation', venue: 'Jupiter / Phoenix', slot: null,
      description: 'Signed-out live lookups showed Helius as primary. The capture records matched and unavailable independent reads.',
      href: repo + '/evidence/helius-mainnet.json', label: 'Open sanitized production evidence' },
  ];
  return <section className="showcase-section" id="verification" aria-labelledby="verification-title">
    <div className="showcase-heading gallery-heading"><div><h2 id="verification-title">Follow the evidence.</h2><p>Historical records and reproducible checks, each with its source.</p></div>
      <div className="actions"><button type="button" onClick={() => rail.current?.scrollBy({ left: -320 })}>Previous</button><button type="button" onClick={() => rail.current?.scrollBy({ left: 320 })}>Next</button></div></div>
    <div className="verification-rail" ref={rail} tabIndex={0} aria-label="Scrollable verification records">{entries.map(item =>
      <article key={item.title}><p className="fine muted">{item.kind}</p><h3>{item.title}</h3>
        <p className="numeric fine">{item.venue}</p><p>{item.description}</p>
        {item.slot !== null && <p className="numeric fine">Finalized slot {item.slot.toLocaleString('en-US')}</p>}
        <a className="external" href={item.href} target="_blank" rel="noreferrer">{item.label}</a>
      </article>)}</div>
  </section>;
}

export function DemoPlayer() {
  const video = import.meta.env.VITE_WICKLATCH_DEMO === '1';
  return <section className="showcase-section" id="demo" aria-labelledby="demo-title">
    <div className="showcase-heading"><h2 id="demo-title">Watch the WickLatch walkthrough.</h2>
      <p>Follow the recorded resize, try a hypothetical stop and replay the underlying Solana evidence.</p></div>
    {video ? <video className="demo-player" controls playsInline preload="metadata" poster="/demo/poster.webp">
      <source src="/demo/wicklatch.mp4" type="video/mp4" />
      <track kind="captions" src="/demo/captions.vtt" srcLang="en" label="English" default />
      <a href="/demo/wicklatch.mp4">Download the walkthrough</a>
    </video> : <p className="demo-note">Use the <a href="#how-to-use">interactive walkthrough</a> to follow the same steps in the terminal.</p>}
  </section>;
}
