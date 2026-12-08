import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { evaluateCoverage } from './coverage.ts';
import type { Coverage } from './coverage.ts';
import { coveragePercent, explorer, money } from './format.ts';
import type { Recorded } from './components.tsx';
import type { WalletSnapshot } from './snapshot.ts';

const repo = 'https://github.com/julianahonour/wicklatch';
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function AnimatedNumber({ value, format }: { value: number; format: (value: number) => string }) {
  const previous = useRef(value);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = text.current;
    if (!node) return;
    const start = previous.current;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    if (start === value || preference.matches) {
      node.textContent = format(value);
      previous.current = value;
      return;
    }
    const since = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = preference.matches ? 1 : Math.min(1, (now - since) / 460);
      previous.current = start + (value - start) * (1 - (1 - progress) ** 3);
      node.textContent = format(previous.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, format]);
  return <><span className="sr-only">{format(value)}</span><span ref={text} aria-hidden="true">{format(value)}</span></>;
}

const cash = (value: number) => dollars.format(value);
const pct = (value: number) => value.toFixed(2).replace(/\.?0+$/, '') + '%';

function Amount({ units }: { units: string | null }) {
  return units === null ? <span>Unknown</span> : <AnimatedNumber value={Number(units) / 1e6} format={cash} />;
}

export function CaseInstrument({ snapshot, coverage, notional, stage = 'Recorded snapshot', verified = false }: {
  snapshot: WalletSnapshot; coverage: Coverage; notional: string; stage?: string; verified?: boolean;
}) {
  const { position, orders } = snapshot.inspections[0];
  const stop = orders.find(row => row.role === 'stop-loss')!;
  const scale = Math.max(450_000_000, Number(notional));
  const split = Number(coverage.coveredUsd ?? 0) / scale;
  return <figure className="case-instrument" data-verified={verified} data-known={coverage.state === 'known'} style={{
    '--position-length': Number(notional) / scale, '--stop-length': Number(stop.configuredUsd) / scale, '--covered-length': split,
  } as CSSProperties}>
    <figcaption><strong>Jupiter / {position.asset} {position.side}</strong><span className="instrument-stage">{stage}</span></figcaption>
    <div className="instrument-metrics">
      <div><span>Position notional</span><strong><Amount units={notional} /></strong></div>
      <div><span>Configured coverage</span><strong className="instrument-percent">{coverage.basisPoints === null
        ? coveragePercent(coverage) : <AnimatedNumber value={coverage.basisPoints / 100} format={pct} />}</strong></div>
    </div>
    <div className="instrument-scale" aria-hidden="true">
      <div className="instrument-position"/><div className="instrument-covered"/><div className="instrument-pin"/>
      <div className="instrument-ticks">{[0, 100, 200, 300, 400].map(n => <span key={n} style={{ insetInlineStart: (n / 450 * 100) + '%' }}>${n}</span>)}</div>
    </div>
    <div className="instrument-metrics instrument-bottom">
      <div><span>Fixed stop</span><strong><Amount units={stop.configuredUsd} /></strong></div>
      <div><span>Remaining notional</span><strong><Amount units={coverage.remainingUsd} /></strong></div>
    </div>
    <div className="instrument-trigger">
      <span><i /> Stop triggers at or below <b className="numeric">{money(stop.triggerUsd)}</b></span>
      <span>{verified ? 'RPC accounts matched' : 'Price threshold only'}</span>
    </div>
  </figure>;
}

export function Hero({ snapshot, openRecorded }: { snapshot: WalletSnapshot; openRecorded: () => void }) {
  const { position, coverage } = snapshot.inspections[0];
  return <section className="showcase-hero" aria-labelledby="page-title">
    <div className="hero-copy">
      <h1 id="page-title">See how much of your perp position your stops are set to close.</h1>
      <p>WickLatch reads Jupiter and Phoenix positions on Solana to reveal configured stop coverage, remaining exposure and verifiable on-chain evidence.</p>
      <div className="hero-actions"><a className="button-link primary-link" href="#terminal">Open terminal</a><a className="button-link" href="#demo">Watch demo</a><a href="#how-to-use">How to use</a></div>
      <p className="attribution"><span>Built on Solana</span><span>Powered by Helius</span><span>Jupiter &amp; Phoenix</span></p>
    </div>
    <div>
      <CaseInstrument snapshot={snapshot} coverage={coverage} notional={position.sizeUsd} />
      <div className="case-provenance"><span className="numeric">Finalized slot {snapshot.slot.toLocaleString('en-US')}</span>
        <a href={'#case=' + snapshot.wallet} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); openRecorded();
        }}>Inspect recorded case</a></div>
    </div>
  </section>;
}

export function Replay({ snapshot, recorded }: { snapshot: WalletSnapshot; recorded: Recorded }) {
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const { position, orders, coverage } = snapshot.inspections[0];
  const open = recorded.timeline[0];
  const created = recorded.timeline[1];
  const reduced = recorded.timeline[2];
  const increased = recorded.timeline[3];
  const sizeAt = (event: Recorded['timeline'][number]) => {
    const row = event.events.find(item => 'positionSizeUsd' in item.fields);
    return row && 'positionSizeUsd' in row.fields ? row.fields.positionSizeUsd : position.sizeUsd;
  };
  const steps = [
    { title: 'The stop has a fixed size', size: sizeAt(open), evidence: created,
      copy: 'A $297.49 stop was set while the SOL long had $413.73 in notional.' },
    { title: 'The position shrinks', size: sizeAt(reduced), evidence: reduced,
      copy: 'A reduction left $38.68 in notional. The oversized fixed stop remains recorded, so effective coverage is unknown.' },
    { title: 'The position grows again', size: sizeAt(increased), evidence: increased,
      copy: 'Notional increased to $318.81 without touching the stop account. The same $297.49 stop now covers 93.31% of the position.' },
    { title: 'Check the finalized evidence', size: position.sizeUsd, evidence: null,
      copy: 'The later account snapshot confirms $21.32 remaining. Solana public RPC and PublicNode returned matching account bytes. A configured stop can fail to execute.' },
  ];
  useEffect(() => {
    let pending = 0;
    const update = () => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const threshold = innerHeight * 0.56;
        const step = chapters.current.findIndex(node => node && node.getBoundingClientRect().bottom > threshold);
        setActive(step < 0 ? chapters.current.length - 1 : step);
      });
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); cancelAnimationFrame(pending); };
  }, []);
  const step = steps[active];
  const projected = active === steps.length - 1 ? coverage : evaluateCoverage({ ...position, sizeUsd: step.size }, orders, true);
  return <section className="showcase-section replay" id="resize-replay" aria-labelledby="replay-title">
    <div className="showcase-heading"><h2 id="replay-title">A fixed stop can outlast a resize.</h2><p>Recorded mainnet replay. Each step is a discrete observation from the same Jupiter SOL position.</p></div>
    <div className="replay-layout">
      <div className="replay-sticky">
        <CaseInstrument snapshot={snapshot} coverage={projected} notional={step.size} stage={step.title} verified={active === steps.length - 1} />
        <div className="replay-stage-bar" aria-hidden="true">{steps.map(item => <i key={item.title} data-active={item.title === step.title} />)}</div>
      </div>
      <div className="replay-chapters">{steps.map((item, index) => <article key={item.title} ref={el => { chapters.current[index] = el; }} data-active={index === active}>
        <span className="numeric">{String(index + 1).padStart(2, '0')}</span><h3>{item.title}</h3><p>{item.copy}</p>
        <a className="external" href={item.evidence ? explorer(item.evidence.signature, 'tx') : explorer(position.address)} target="_blank" rel="noreferrer">
          {item.evidence ? 'View transaction' : 'View position account'}</a>
        <span className="numeric chapter-slot">Slot {(item.evidence?.slot ?? snapshot.slot).toLocaleString('en-US')}</span>
      </article>)}</div>
    </div>
  </section>;
}

export function Architecture() {
  return <section className="showcase-section" id="architecture" aria-labelledby="architecture-title">
    <div className="showcase-heading"><h2 id="architecture-title">From accounts to an inspectable result.</h2><p>WickLatch reconciles venue state and finalized Solana data before it calculates coverage.</p></div>
    <ol className="verification-flow">
      <li><strong>Venue state</strong><p>Jupiter JLP or Phoenix positions and stops.</p></li>
      <li><strong>Finalized Solana reads</strong><p>Helius primary, Solana public RPC fallback.</p></li>
      <li><strong>Decode and compare</strong><p>Check owner, layout and order linkage. Compare with PublicNode when available.</p></li>
      <li><strong>Evaluate and explain</strong><p>Exact integer arithmetic. Unresolved configuration stays unknown.</p></li>
    </ol>
    <p className="fine muted">Jupiter uses a finalized wallet-scoped program scan. Phoenix derives keyed accounts from public trader state. Recorded transaction evidence and runtime account comparison are separate checks.</p>
    <a href={repo + '/blob/main/docs/expansion.md'}>Read the verification methodology</a>
  </section>;
}
