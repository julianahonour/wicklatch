import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { validateAddress } from './public-address.ts';
import { CoverageView, Evidence, Orders, Timeline, WhatIf } from './components.tsx';
import type { Observation, Recorded } from './components.tsx';
import { coveragePercent, explorer, money, shortKey, utc } from './format.ts';
import type { Exchange, WalletSnapshot } from './snapshot.ts';
import { MarketPanels, MarketTicker, useMarket } from './market-view.tsx';
import type { MarketRange } from './market.ts';
import { ProductFooter, ProductGuide, recordedCaseName } from './product-guide.tsx';
import { Architecture, Hero, Replay } from './showcase.tsx';
import { DemoPlayer, VerificationGallery } from './verification-gallery.tsx';
import './styles.css';
import './premium.css';

declare const __RECORDED__: Recorded;
declare const __PHOENIX_RECORDED__: WalletSnapshot;
const recorded = __RECORDED__;
const phoenixRecorded = __PHOENIX_RECORDED__;
const allCases = [...recorded.snapshots, phoenixRecorded];
const mainCase = recorded.snapshots.find(snapshot => snapshot.wallet === recorded.primary)!;
const watchKey = 'wicklatch.watchlist.v1';
const phoenixExample = '2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot';
const positionId = (position: WalletSnapshot['inspections'][number]['position']) => position.id ?? position.address;
const venueOf = (snapshot: WalletSnapshot): Exchange => snapshot.exchange ?? 'Jupiter';
const watchReadKey = (wallet: string, venue: Exchange) => venue + ':' + wallet;

function storedWatchlist(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(watchKey) ?? '[]');
    return Array.isArray(saved) ? saved.filter(item => typeof item === 'string' && validateAddress(item)).slice(0, 6) : [];
  } catch {
    return [];
  }
}

async function requestSnapshot(wallet: string, venue: Exchange, signal?: AbortSignal): Promise<WalletSnapshot> {
  const response = await fetch('/api/inspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallet, venue }),
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'The wallet check is unavailable.');
  return result;
}

function InspectionMarket({ venue, inspection, now, overlaysFresh, recorded }: {
  venue: Exchange; inspection?: WalletSnapshot['inspections'][number]; now: number; overlaysFresh: boolean; recorded: boolean;
}) {
  const [range, setRange] = useState<MarketRange>('6h');
  const asset = inspection?.position.asset ?? 'SOL';
  return <MarketWindow key={venue + ':' + asset + ':' + range} venue={venue} asset={asset} range={range}
    setRange={setRange} inspection={recorded ? undefined : inspection} now={now} overlaysFresh={overlaysFresh} recorded={recorded} />;
}

function MarketWindow({ venue, asset, range, setRange, inspection, now, overlaysFresh, recorded }: {
  venue: Exchange; asset: WalletSnapshot['inspections'][number]['position']['asset'];
  range: MarketRange; setRange: (value: MarketRange) => void; inspection?: WalletSnapshot['inspections'][number]; now: number; overlaysFresh: boolean; recorded: boolean;
}) {
  const result = useMarket(venue, asset, range);
  return <section className="market-context" aria-label="Market context">
    {recorded && <p className="fine muted market-context-note">Current market context · Separate from the recorded snapshot</p>}
    <MarketPanels venue={venue} asset={asset} range={range} setRange={setRange} inspection={inspection}
      result={result} now={now} overlaysFresh={overlaysFresh} />
    {venue === 'Jupiter' && <p className="fine muted market-attribution">Phoenix fills are separate market context. Jupiter candle history was unavailable.</p>}
  </section>;
}

function App() {
  const [wallet, setWallet] = useState('');
  const [venue, setVenue] = useState<Exchange>('Jupiter');
  const [snapshot, setSnapshot] = useState(mainCase);
  const [positionAddress, setPositionAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [scenario, setScenario] = useState(false);
  const [evidence, setEvidence] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const [watchlist, setWatchlist] = useState(storedWatchlist);
  const [watchOpen, setWatchOpen] = useState(false);
  const [watchStatus, setWatchStatus] = useState('');
  const [watchReads, setWatchReads] = useState<Record<string, { status: string; snapshot?: WalletSnapshot }>>({});
  const [observations, setObservations] = useState<Record<string, Observation[]>>({});
  const controller = useRef<AbortController | null>(null);
  const scenarioButton = useRef<HTMLButtonElement>(null);
  const evidenceButton = useRef<HTMLButtonElement>(null);
  const watchIndex = useRef(0);
  const current = useRef(snapshot);
  current.current = snapshot;
  const inspection = snapshot.inspections.find(entry => positionId(entry.position) === positionAddress) ?? snapshot.inspections[0];
  const expired = snapshot.mode === 'live' && now - Date.parse(snapshot.checkedAt) > 120_000;
  const outdated = stale || expired;
  const marketQuotes = useMarket(venue, 'SOL', '6h', true);
  const quotes = marketQuotes.data?.quotes.filter(quote => quote.venue === venue) ?? [];

  function record(next: WalletSnapshot) {
    setObservations(previous => {
      const update = { ...previous };
      for (const entry of next.inspections) {
        const key = positionId(entry.position);
        const history = previous[key] ?? [];
        if (history[0]?.slot === next.slot) continue;
        update[key] = [{
          checkedAt: next.checkedAt, slot: next.slot,
          sizeUsd: entry.position.sizeUsd, basisPoints: entry.coverage.basisPoints,
        }, ...history].slice(0, 6);
      }
      return update;
    });
  }

  function updateWatch(next: WalletSnapshot) {
    setWatchReads(previous => {
      const key = watchReadKey(next.wallet, venueOf(next));
      const last = previous[key]?.snapshot;
      const changed = last && (
        next.inspections.length !== last.inspections.length ||
        next.inspections.some(entry => {
          const before = last.inspections.find(item => positionId(item.position) === positionId(entry.position));
          return before?.position.sizeUsd !== entry.position.sizeUsd ||
            before.coverage.basisPoints !== entry.coverage.basisPoints ||
            before.orders.length !== entry.orders.length ||
            entry.orders.some(order => !before.orders.some(prior =>
              (prior.reference ?? prior.address) === (order.reference ?? order.address) && prior.updatedAt === order.updatedAt &&
              prior.configuredUsd === order.configuredUsd && prior.triggerUsd === order.triggerUsd));
        })
      );
      return { ...previous, [key]: { status: changed ? 'Changed since last check' : 'Checked', snapshot: next } };
    });
  }

  async function lookup(input: string, options?: { evidence?: boolean; selected?: string; venue?: Exchange }) {
    const checked = input.trim();
    if (!validateAddress(checked)) {
      setError('Enter a valid public Solana address.');
      return;
    }
    const target = options?.venue ?? venue;
    const readKey = watchReadKey(checked, target);
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setWallet(checked);
    setVenue(target);
    setError('');
    setBusy(true);
    setShareStatus('');
    try {
      const next = await requestSnapshot(checked, target, active.signal);
      if (active.signal.aborted) return;
      const sameWallet = current.current.wallet === checked && current.current.mode === 'live' && venueOf(current.current) === target;
      setSnapshot(next);
      setStale(false);
      setNow(Date.now());
      if (!sameWallet) {
        setPositionAddress(options?.selected ?? '');
        setEvidence(options?.evidence ?? false);
        setScenario(false);
      }
      record(next);
      updateWatch(next);
    } catch (failure) {
      if (active.signal.aborted) return;
      setError(failure instanceof Error ? failure.message : 'The wallet check is unavailable.');
      if (current.current.wallet === checked && current.current.mode === 'live' && venueOf(current.current) === target) setStale(true);
      setWatchReads(previous => ({ ...previous, [readKey]: { snapshot: previous[readKey]?.snapshot, status: 'Unavailable' } }));
    } finally {
      if (controller.current === active) {
        controller.current = null;
        setBusy(false);
      }
    }
  }

  function selectCase(example: WalletSnapshot) {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    setSnapshot(example);
    setVenue(venueOf(example));
    setWallet('');
    setError('');
    setPositionAddress('');
    setStale(false);
    setScenario(false);
    setShareStatus('');
  }

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (scenario) document.getElementById('scenario-title')?.focus();
  }, [scenario]);

  useEffect(() => {
    if (evidence) document.getElementById('evidence-title')?.focus();
  }, [evidence]);

  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    const sharedWallet = params.get('wallet');
    if (sharedWallet) {
      void lookup(sharedWallet, { evidence: true, selected: params.get('position') ?? '', venue: params.get('venue') === 'Phoenix' ? 'Phoenix' : 'Jupiter' });
      return;
    }
    const example = allCases.find(item => item.wallet === params.get('case'));
    if (example) {
      selectCase(example);
      setPositionAddress(params.get('position') ?? '');
      setEvidence(true);
    }
  }, []);

  useEffect(() => {
    if (!watchlist.length) return;
    let pending: AbortController | null = null;
    const poll = async () => {
      if (document.visibilityState !== 'visible' || controller.current || pending) return;
      const address = watchlist[watchIndex.current++ % watchlist.length];
      pending = new AbortController();
      try {
        const next = await requestSnapshot(address, venue, pending.signal);
        if (pending.signal.aborted) return;
        record(next);
        updateWatch(next);
        if (!controller.current && current.current.wallet === address && current.current.mode === 'live' && venueOf(current.current) === venue) {
          setSnapshot(next);
          setStale(false);
          setNow(Date.now());
          setError('');
        }
      } catch {
        if (pending.signal.aborted) return;
        const key = watchReadKey(address, venue);
        setWatchReads(previous => ({ ...previous, [key]: { snapshot: previous[key]?.snapshot, status: 'Unavailable' } }));
        if (current.current.wallet === address && current.current.mode === 'live' && venueOf(current.current) === venue) setStale(true);
      } finally {
        pending = null;
      }
    };
    const timer = window.setInterval(() => { void poll(); }, 60_000);
    return () => { clearInterval(timer); pending?.abort(); };
  }, [watchlist, venue]);

  function toggleWatch(address: string) {
    const has = watchlist.includes(address);
    if (!has && watchlist.length >= 6) {
      setWatchStatus('The watchlist holds up to six wallets. Remove one to save another.');
      setWatchOpen(true);
      return;
    }
    const next = has ? watchlist.filter(item => item !== address) : [...watchlist, address];
    try {
      localStorage.setItem(watchKey, JSON.stringify(next));
      setWatchlist(next);
      setWatchStatus(has ? 'Wallet removed.' : 'Wallet saved in this browser.');
    } catch {
      setWatchStatus('This browser did not allow local storage.');
    }
  }

  async function copyEvidence() {
    const link = new URL(location.href);
    link.hash = new URLSearchParams(snapshot.mode === 'recorded'
      ? { case: snapshot.wallet, position: positionId(inspection.position) }
      : { wallet: snapshot.wallet, position: positionId(inspection.position), venue: venueOf(snapshot) }).toString();
    try {
      await navigator.clipboard.writeText(link.href);
      setShareStatus('Evidence link copied.');
    } catch {
      setShareStatus(link.href);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookup(wallet);
  }

  function openCase(example: WalletSnapshot) {
    selectCase(example);
    document.getElementById('terminal')?.scrollIntoView();
  }

  function guideAction(action: string) {
    if (action === 'case' || action === 'scenario' || action === 'proof' || action === 'phoenix') {
      openCase(action === 'phoenix' ? phoenixRecorded : mainCase);
      if (action === 'scenario') setScenario(true);
      if (action === 'proof') setEvidence(true);
    } else if (action === 'wallet') document.getElementById('wallet')?.focus();
    else if (action === 'watchlist') {
      setWatchOpen(true);
      requestAnimationFrame(() => document.getElementById('watch-title')?.focus());
    } else document.getElementById(action)?.scrollIntoView();
  }

  const saved = watchlist.includes(snapshot.wallet);
  return (
    <>
      <a className="skip-link" href="#terminal">Skip to inspection</a>
      <header className="app-header">
        <div className="wrap header-inner">
          <a className="wordmark" href="/" aria-label="WickLatch home">
            <img src="/brand/wordmark-dark.svg" width="154" height="39" alt="WickLatch" />
          </a>
          <nav aria-label="Primary"><a href="#terminal">Terminal</a><a href="#verification">Evidence</a><a href="#how-to-use">How to use</a></nav>
          <button type="button" className="header-watch" aria-expanded={watchOpen} onClick={() => {
            if (watchOpen) setWatchOpen(false);
            else guideAction('watchlist');
          }}>
            Watchlist {watchlist.length > 0 && <span>({watchlist.length})</span>}
          </button>
        </div>
      </header>
      <main className="wrap" id="main">
        <MarketTicker venue={venue} quotes={quotes} failed={marketQuotes.failed || marketQuotes.data !== null && quotes.length === 0} now={now} />
        <Hero snapshot={mainCase} openRecorded={() => openCase(mainCase)} />
        <section id="terminal" className="terminal-workspace" aria-labelledby="terminal-title">
        <section className="intro">
          <div><h2 id="terminal-title">Coverage terminal</h2><p className="fine muted">Inspect a public wallet or replay a verified case.</p></div>
          <form className="lookup-form" onSubmit={submit}>
            <div className="lookup-label">
              <label htmlFor="wallet">Public Solana address</label>
              <div className="venue-select"><label htmlFor="venue">Venue</label>
                <select id="venue" value={venue} onChange={event => {
                  const selected = event.target.value as Exchange;
                  setVenue(selected);
                  if (snapshot.mode === 'live') void lookup(snapshot.wallet, { venue: selected });
                }}>
                  <option value="Jupiter">Jupiter</option>
                  <option value="Phoenix">Phoenix</option>
                </select>
              </div>
            </div>
            <div className="lookup-controls">
              <input id="wallet" value={wallet} onChange={event => setWallet(event.target.value)}
                placeholder="Paste a wallet address" maxLength={64} autoComplete="off" autoCapitalize="none" spellCheck={false} />
              <button type="submit" className="primary" disabled={busy}>{busy ? 'Checking…' : 'Inspect wallet'}</button>
              <button type="button" className="outline" onClick={() => selectCase(venue === 'Phoenix' ? phoenixRecorded : mainCase)}>Open verified case</button>
            </div>
          </form>
          {error && <p role="alert" className="notice">{error}</p>}
          {busy && <p role="status" className="lookup-status">Checking finalized accounts and venue orders…</p>}
        </section>
        {watchOpen && (
          <section className="watch-panel surface" aria-labelledby="watch-title">
            <h2 id="watch-title" tabIndex={-1}>Watchlist</h2>
            <p className="muted fine">Stored in this browser. One saved wallet is checked per minute while this tab is visible.</p>
            {watchlist.length === 0 && <p>Save a public wallet from its inspection.</p>}
            <ul>
              {watchlist.map(address => {
                const result = watchReads[watchReadKey(address, venue)];
                return (
                  <li key={address}>
                    <div><strong>{shortKey(address)}</strong><span>{result?.status ?? 'Waiting for a check'}</span>
                      {result?.snapshot && <span>{utc(result.snapshot.checkedAt)}</span>}
                    </div>
                    <button type="button" disabled={busy} onClick={() => void lookup(address)}>Refresh and open</button>
                    <button type="button" onClick={() => toggleWatch(address)} aria-label={`Remove ${shortKey(address)} from watchlist`}>Remove</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <div className="inspection-toolbar" aria-label="Snapshot controls">
          <div className="inspection-meta">
            <strong className={`status ${outdated ? 'status-stale' : ''}`}>{outdated ? 'Stale snapshot' : snapshot.mode === 'recorded' ? 'Recorded snapshot' : 'Live wallet'}</strong>
            <a href={explorer(snapshot.wallet)} target="_blank" rel="noreferrer" className="account-key" title={snapshot.wallet} aria-label={`Open wallet ${shortKey(snapshot.wallet)} on Solana Explorer`}>{shortKey(snapshot.wallet)}</a>
            <span>Finalized slot {snapshot.slot.toLocaleString('en-US')}</span>
          </div>
          <div className="actions">
            {snapshot.mode === 'live' && <button type="button" disabled={busy} onClick={() => void lookup(snapshot.wallet, { venue: venueOf(snapshot) })}>Refresh</button>}
            <button type="button" aria-pressed={saved} onClick={() => toggleWatch(snapshot.wallet)}>{saved ? 'Remove saved wallet' : 'Save wallet'}</button>
          </div>
        </div>
        <p className="fine watch-status" role="status">{watchStatus}</p>
        {snapshot.mode === 'recorded' && (
          <div className="position-choice">
            <label htmlFor="case">Recorded case</label>
            <select id="case" value={snapshot.wallet} onChange={event => selectCase(allCases.find(item => item.wallet === event.target.value)!)}>
              {allCases.map(example => <option key={example.wallet} value={example.wallet}>{example.exchange ?? 'Jupiter'} · {recordedCaseName(example, recorded.primary)}</option>)}
            </select>
          </div>
        )}
        {snapshot.inspections.length > 1 && (
          <div className="position-choice">
            <label htmlFor="position">Open position</label>
            <select id="position" value={positionId(inspection.position)} onChange={event => {
              setPositionAddress(event.target.value); setScenario(false); setShareStatus('');
            }}>
              {snapshot.inspections.map(({ position, coverage }) => <option key={positionId(position)} value={positionId(position)}>
                {position.asset} {position.side}, {money(position.sizeUsd)}, {coverage.basisPoints === null ? 'Unknown coverage' : coveragePercent(coverage)}
              </option>)}
            </select>
          </div>
        )}
        {!inspection && <section className="surface empty">
          <h2>{(snapshot.source.complete || snapshot.exchange === 'Phoenix') && snapshot.source.venue !== 'partial' ? 'No supported open positions' : 'Coverage unavailable'}</h2>
          <p>{(snapshot.source.complete || snapshot.exchange === 'Phoenix') && snapshot.source.venue !== 'partial'
            ? snapshot.exchange === 'Phoenix' ? 'Phoenix lists no supported open position in portfolio 0.' : 'No open Jupiter JLP position was found in the supported markets.'
            : 'The available sources could not confirm this wallet’s positions. Refresh to check again.'}</p>
        </section>}
        {snapshot.unsupportedPositions > 0 && <p className="fine muted">{snapshot.unsupportedPositions} open position(s) use a market or account layout outside this inspection.</p>}
        {inspection && (
          <>
            <div className="dashboard" id="position-overview">
              <section className="position surface" aria-labelledby="position-title">
                <div className="section-head">
                  <div className="position-title">
                    <div className="position-name"><h2 id="position-title">{inspection.position.asset}</h2><span>{inspection.position.side}</span></div>
                    <p className="muted fine">{inspection.position.phoenix
                      ? `Phoenix Perps · ${inspection.position.phoenix.subaccount === 0 ? 'Cross' : 'Isolated'} subaccount ${inspection.position.phoenix.subaccount}`
                      : 'Jupiter JLP Perps'}</p>
                  </div>
                  <div className="actions">
                    {!inspection.position.phoenix && <button ref={scenarioButton} type="button" aria-expanded={scenario} onClick={() => setScenario(!scenario)}>What if?</button>}
                    <button ref={evidenceButton} type="button" aria-expanded={evidence} aria-controls="evidence" onClick={() => {
                      setEvidence(!evidence); setShareStatus('');
                    }}>Evidence</button>
                  </div>
                </div>
                <CoverageView position={inspection.position} coverage={outdated ? { ...inspection.coverage, state: 'unknown', reason: 'snapshot', basisPoints: null, coveredUsd: null, remainingUsd: null } : inspection.coverage} />
                {outdated && <p className="fine stale-message">Refresh to check the current position and orders.</p>}
                <div className="position-foot">
                  <span>{snapshot.mode === 'recorded' ? 'Recorded' : 'Last checked'} {utc(snapshot.checkedAt)}</span>
                  <a id="venue-continuation" href={snapshot.exchange === 'Phoenix' ? 'https://www.phoenix.trade/' : 'https://jup.ag/perps'} target="_blank" rel="noreferrer" className="external">Manage on {venueOf(snapshot)}</a>
                </div>
              </section>
              <Orders inspection={inspection} marketContext={!outdated && snapshot.mode === 'live'} />
            </div>
            {scenario && <WhatIf key={inspection.position.address} inspection={inspection} onClose={() => {
              setScenario(false); scenarioButton.current?.focus();
            }} />}
            {evidence && <section id="evidence" className="surface evidence" aria-labelledby="evidence-title">
              <div className="section-head">
                <h2 id="evidence-title" tabIndex={-1}>Verify this calculation</h2>
                <button type="button" onClick={() => { setEvidence(false); evidenceButton.current?.focus(); }}>Close evidence</button>
              </div>
              <Evidence snapshot={snapshot} inspection={inspection} copyLink={() => void copyEvidence()} shareStatus={shareStatus}
                history={snapshot.exchange === 'Phoenix'
                  ? (snapshot.transactions ?? []).filter(item => item.position === positionId(inspection.position))
                  : snapshot.mode === 'recorded' ? snapshot.wallet === recorded.primary ? recorded.timeline
                    : inspection.orders.some(order => order.entirePosition) ? recorded.fullStopTimeline : [] : []} />
            </section>}
            <Timeline recorded={recorded} inspection={inspection} snapshot={snapshot}
              observations={snapshot.mode === 'live' ? observations[positionId(inspection.position)] ?? [] : []} />
          </>
        )}
        <InspectionMarket venue={venue} inspection={venueOf(snapshot) === venue ? inspection : undefined} now={now}
          overlaysFresh={!outdated && snapshot.mode === 'live'} recorded={snapshot.mode === 'recorded'} />
        </section>
        <Replay snapshot={mainCase} recorded={recorded} />
        <VerificationGallery recorded={recorded} phoenix={phoenixRecorded} />
        <Architecture />
        <DemoPlayer />
        <ProductGuide onAction={guideAction} snapshots={allCases} primary={recorded.primary} selectCase={example => { openCase(example); setEvidence(true); }}
          openPhoenix={() => { void lookup(phoenixExample, { venue: 'Phoenix' }); }} />
      </main>
      <ProductFooter />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
