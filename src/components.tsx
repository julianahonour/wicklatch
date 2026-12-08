import { useState } from 'react';
import type { CSSProperties } from 'react';
import { decimalUsd, evaluateCoverage, parseUsd } from './coverage.ts';
import type { Coverage, Position } from './coverage.ts';
import { coveragePercent, explorer, money, percent, shortKey, utc } from './format.ts';
import type { Inspection, WalletSnapshot } from './snapshot.ts';
import { AnimatedNumber } from './showcase.tsx';
import type { loadRecorded } from './server/recorded.ts';

export type Recorded = ReturnType<typeof loadRecorded>;

const usd = (value: number) => money(String(Math.round(value)));
const animatedPercent = (value: number) => percent(Math.round(value));

export function CoverageView({ position, coverage, hypothetical = false }: { position: Position; coverage: Coverage; hypothetical?: boolean }) {
  const detail = {
    snapshot: 'The position and orders could not be reconciled.',
    overlap: 'These stops may interact. Combined coverage is unknown.',
    oversubscribed: hypothetical
      ? 'The hypothetical stop is larger than the position. Increase the position size or lower the fixed stop amount to see a coverage estimate.'
      : 'The configured reduction exceeds the position size. Coverage is unknown.',
    order: 'An order could not be matched to this position.',
  };
  return (
    <div className="coverage-view">
      <div className="coverage-head">
        <div><span className="label">{hypothetical ? 'Hypothetical coverage' : 'Configured coverage'}</span><strong>{hypothetical && coverage.basisPoints !== null && coveragePercent(coverage) === percent(coverage.basisPoints)
          ? <AnimatedNumber value={coverage.basisPoints} format={animatedPercent} /> : coveragePercent(coverage)}</strong></div>
        <div><span className="label">{position.phoenix ? 'Entry notional' : 'Position notional'}</span><strong>{money(position.sizeUsd)}</strong></div>
      </div>
      <div className={`coverage-track ${coverage.basisPoints === null ? 'is-unknown' : ''}`}
        role="img" aria-label={`${hypothetical ? 'Hypothetical' : 'Configured'} coverage ${coveragePercent(coverage)} of ${money(position.sizeUsd)} position notional`}
        style={{ '--coverage-ratio': (coverage.basisPoints ?? 0) / 10_000 } as CSSProperties}>
        <span className="coverage-fill" />
        <div className="coverage-ticks" aria-hidden="true">{[1, 2, 3].map(tick => <i key={tick} />)}</div>
      </div>
      <div className="coverage-scale" aria-hidden="true">{[0, 25, 50, 75, 100].map(tick => <span key={tick}>{tick}%</span>)}</div>
      <dl className="coverage-legend">
        <div><dt><i className="covered-dot" /> Set to close</dt><dd>{money(coverage.coveredUsd)}</dd></div>
        <div><dt><i className="remaining-dot" /> Remaining notional</dt><dd>{hypothetical && coverage.remainingUsd !== null && Number.isSafeInteger(Number(coverage.remainingUsd))
          ? <AnimatedNumber value={Number(coverage.remainingUsd)} format={usd} /> : money(coverage.remainingUsd)}</dd></div>
      </dl>
      {coverage.reason && <p className="notice">{detail[coverage.reason]}
        {coverage.excessUsd && <> Fixed requests exceed notional by {money(coverage.excessUsd)}.</>}
      </p>}
    </div>
  );
}

function PriceLevels({ inspection }: { inspection: Inspection }) {
  const { markPriceUsd, orders } = inspection;
  const pending = orders.filter(order => order.state === 'pending');
  if (!markPriceUsd || !pending.length) return null;
  const points = [
    { label: 'Venue mark', usd: markPriceUsd, kind: 'mark', key: 'mark' },
    ...(inspection.position.entryPriceUsd ? [{ label: 'Entry', usd: inspection.position.entryPriceUsd, kind: 'entry', key: 'entry' }] : []),
    ...pending.map(order => ({
      label: order.role === 'stop-loss' ? 'Stop trigger' : 'Take-profit trigger', usd: order.triggerUsd,
      kind: order.role, key: order.address,
    })),
  ];
  const amounts = points.map(point => BigInt(point.usd));
  const low = amounts.reduce((left, right) => left < right ? left : right);
  const high = amounts.reduce((left, right) => left > right ? left : right);
  const range = high - low;
  return (
    <div className="price-levels">
      <h3>Price levels at lookup</h3>
      <div className="price-axis" aria-hidden="true">
        {points.map((point, index) => {
          const offset = range === 0n ? 50 : 4 + Number((amounts[index] - low) * 9_200n / range) / 100;
          return <span key={point.key} className={point.kind} style={{ insetInlineStart: `${offset}%` }} />;
        })}
      </div>
      <dl className="price-legend">{points.map(point => (
        <div key={point.key}><dt>{point.label}</dt><dd>{money(point.usd)}</dd></div>
      ))}</dl>
      <p className="fine muted">The Jupiter mark and the program’s trigger price are separate readings.</p>
    </div>
  );
}

export function Orders({ inspection, marketContext }: { inspection: Inspection; marketContext: boolean }) {
  const { position, orders } = inspection;
  return (
    <section className="orders surface" aria-labelledby="orders-title">
      <h2 id="orders-title">Exit orders</h2>
      {!orders.length && <p>{inspection.reconciled ? 'No pending exit orders for this position.' : 'No exit orders could be verified.'}</p>}
      {orders.map(order => (
        <details className="order" key={order.reference ?? order.address}>
          <summary>
            <div className="order-type"><strong>{order.role === 'stop-loss' ? 'Stop loss' : 'Take profit'}</strong><span>{order.state}</span></div>
            <div><strong className="numeric">{order.direction === 'below' ? '≤' : '≥'} {money(order.triggerUsd)}</strong><span>Trigger price</span></div>
            <div><strong className="numeric">{money(order.entirePosition ? position.sizeUsd : order.phoenixSizing && order.phoenixSizing !== 'fixed' ? null : order.configuredUsd)}</strong><span>{order.entirePosition ? 'Entire position' : order.phoenixSizing === 'linked' ? 'Linked conditional' : order.phoenixSizing === 'percentage' ? 'Percent conditional' : 'Fixed size'}</span></div>
          </summary>
          <dl className="order-details">
            <div><dt>Request</dt><dd><a href={explorer(order.address)} target="_blank" rel="noreferrer" className="external">{shortKey(order.address)}</a></dd></div>
            <div><dt>Position</dt><dd><a href={explorer(order.position)} target="_blank" rel="noreferrer" className="external">{shortKey(order.position)}</a></dd></div>
            {order.openedAt > 0 && <div><dt>Created</dt><dd>{utc(order.openedAt)}</dd></div>}
            {order.updatedAt > 0 && <div><dt>Updated</dt><dd>{utc(order.updatedAt)}</dd></div>}
            {order.configuredLots != null
              ? <div><dt>Base lots</dt><dd>{order.configuredLots}</dd></div>
              : !position.phoenix && <div><dt>Raw size delta</dt><dd>{order.configuredUsd} μUSD</dd></div>}
            {order.placedSlot != null && <div><dt>Placement slot</dt><dd>{order.placedSlot}</dd></div>}
            {order.executionPriceUsd != null && <div><dt>Order price limit</dt><dd>{money(order.executionPriceUsd)}</dd></div>}
          </dl>
        </details>
      ))}
      <p className="muted fine">A stop can fail to execute. Partial exits may be intentional.</p>
      {marketContext && <PriceLevels inspection={inspection} />}
    </section>
  );
}

export function WhatIf({ inspection, onClose }: { inspection: Inspection; onClose: () => void }) {
  const { position, orders, reconciled } = inspection;
  const fixed = orders.filter(order => order.role === 'stop-loss' && !order.entirePosition);
  const [size, setSize] = useState(decimalUsd(position.sizeUsd));
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const proposed = parseUsd(size);
  const invalidAmount = 'Enter a dollar amount of zero or more, with up to six decimal places.';
  const valid = proposed !== null && fixed.every(order => parseUsd(sizes[order.address] ?? decimalUsd(order.configuredUsd)) !== null);
  const scenario = { ...position, sizeUsd: proposed ?? position.sizeUsd };
  const scenarioOrders = orders.map(order => ({
    ...order, configuredUsd: parseUsd(sizes[order.address] ?? '') ?? order.configuredUsd,
  }));
  const coverage = valid ? evaluateCoverage(scenario, scenarioOrders, reconciled) : null;
  const showExamples = reconciled && fixed.length === 1 && orders.filter(order => order.role === 'stop-loss').length === 1;
  return (
    <section className="what-if surface" aria-labelledby="scenario-title">
      <div className="section-head">
        <h2 id="scenario-title" tabIndex={-1}>Hypothetical coverage</h2>
        <button type="button" onClick={onClose}>Close what-if</button>
      </div>
      <p className="muted">Change either amount to see what your stop would cover. These inputs are hypothetical.</p>
      <div className="scenario-inputs">
        <fieldset>
          <legend>Position</legend>
          <label htmlFor="scenario-size">Hypothetical position size (USD)</label>
          <div className="currency-field"><span aria-hidden="true">$</span>
            <input id="scenario-size" inputMode="decimal" value={size} onChange={event => setSize(event.target.value)}
              aria-invalid={proposed === null} aria-describedby={proposed === null ? 'size-help size-error' : 'size-help'} />
          </div>
          <p id="size-help">Total size of the position you want to model.</p>
          {proposed === null && <p className="notice" id="size-error">{invalidAmount}</p>}
        </fieldset>
        <fieldset>
          <legend>Stop loss</legend>
          {!fixed.length && <p>{orders.some(order => order.role === 'stop-loss' && order.entirePosition)
            ? 'The entire-position stop follows the hypothetical position size.'
            : 'This position has no verified fixed stop to edit.'}</p>}
          {fixed.map((order, index) => {
            const id = `scenario-stop-${index}`;
            const value = sizes[order.address] ?? decimalUsd(order.configuredUsd);
            const invalid = parseUsd(value) === null;
            return <div key={order.address} className="stop-input">
              <label htmlFor={id}>Hypothetical fixed stop{fixed.length > 1 ? ` ${index + 1}` : ''} (USD)</label>
              <div className="currency-field"><span aria-hidden="true">$</span>
                <input id={id} inputMode="decimal" value={value} aria-invalid={invalid}
                  aria-describedby={invalid ? `${id}-help ${id}-error` : `${id}-help`}
                  onChange={event => setSizes({ ...sizes, [order.address]: event.target.value })} />
              </div>
              <p id={id + '-help'}>How much the stop is set to close if it executes.</p>
              {invalid && <p className="notice" id={id + '-error'}>{invalidAmount}</p>}
            </div>;
          })}
        </fieldset>
      </div>
      <div className="scenario-actions">
        {showExamples && <>
          <button type="button" onClick={() => { setSize('500'); setSizes({ [fixed[0].address]: '250' }); }}>$500 position, $250 stop</button>
          <button type="button" onClick={() => { setSize('500'); setSizes({}); }}>$500 position, keep stop</button>
        </>}
        <button type="button" onClick={() => { setSize(decimalUsd(position.sizeUsd)); setSizes({}); }}>Reset to starting values</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {coverage
          ? <CoverageView position={scenario} coverage={coverage} hypothetical />
          : <p className="notice scenario-invalid">Correct the highlighted amount to calculate hypothetical coverage.</p>}
      </div>
    </section>
  );
}

export interface Observation { checkedAt: string; slot: number; sizeUsd: string; basisPoints: number | null }

export function Timeline({ recorded, inspection, snapshot, observations }: {
  recorded: Recorded;
  inspection: Inspection;
  snapshot: WalletSnapshot;
  observations: Observation[];
}) {
  const resize = snapshot.mode === 'recorded' && snapshot.wallet === recorded.primary;
  const venueTransactions = (snapshot.transactions ?? []).filter(item => item.position === inspection.position.id);
  const history = resize ? recorded.timeline : snapshot.exchange !== 'Phoenix' && snapshot.mode === 'recorded' && inspection.orders.some(order => order.entirePosition)
    ? recorded.fullStopTimeline : [];
  const before = resize ? recorded.timeline[2]?.events[0]?.fields : undefined;
  const after = resize ? recorded.timeline[3]?.events[0]?.fields : undefined;
  const fixed = inspection.orders.find(order => order.role === 'stop-loss' && !order.entirePosition);
  return (
    <section id="coverage-timeline" className="timeline surface" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Coverage timeline</h2>
      {before && after && fixed && 'positionSizeUsd' in before && 'positionSizeUsd' in after && (
        <div className="resize-comparison">
          <div><span>Before increase</span><strong>{money(before.positionSizeUsd)}</strong></div>
          <span className="resize-divider" aria-hidden="true" />
          <div><span>After increase</span><strong>{money(after.positionSizeUsd)}</strong></div>
          <div className="resize-stop"><span>Fixed stop stayed at</span><strong>{money(fixed.configuredUsd)}</strong></div>
        </div>
      )}
      {!!history.length && <ol className="timeline-events">
        {history.map(entry => {
          const event = entry.events.find(event => 'positionSizeUsd' in event.fields);
          const fields = event?.fields;
          const after = fields && 'positionSizeUsd' in fields ? fields.positionSizeUsd : null;
          return (
            <li key={entry.signature}>
              <div className="event-text"><strong>{entry.label}</strong><span>{utc(entry.blockTime)}</span>
                {entry.label === 'Position reduced' && fixed && <p>Stop exceeded notional.</p>}
              </div>
              {after && <strong className="numeric">{money(after)}</strong>}
              <a href={explorer(entry.signature, 'tx')} className="external" target="_blank" rel="noreferrer" aria-label={`Verify ${entry.label.toLowerCase()} transaction`}>Transaction</a>
            </li>
          );
        })}
      </ol>}
      {!!venueTransactions.length && <ol className="timeline-events">{venueTransactions.map(item => <li key={item.signature}>
        <div className="event-text"><strong>{item.label}</strong><span>{utc(item.blockTime)}</span></div>
        <a className="external" href={explorer(item.signature, 'tx')} target="_blank" rel="noreferrer">Transaction</a>
      </li>)}</ol>}
      {!!observations.length && <ol className="timeline-events">
        {observations.map(entry => (
          <li key={`${entry.slot}-${entry.checkedAt}`}>
            <div className="event-text"><strong>{money(entry.sizeUsd)} notional</strong><span>{utc(entry.checkedAt)}, slot {entry.slot.toLocaleString('en-US')}</span></div>
            <strong>{percent(entry.basisPoints)}</strong>
          </li>
        ))}
      </ol>}
      <p className="muted fine">
        {history.length || venueTransactions.length ? 'Discrete finalized observations. Activity between these events may be incomplete.'
          : snapshot.mode === 'live' ? 'This session records finalized snapshots. Changes between checks may be missed.'
          : 'Only the recorded snapshot is available for this position.'}
      </p>
    </section>
  );
}

export function Evidence({ snapshot, inspection, copyLink, shareStatus, history }: {
  snapshot: WalletSnapshot;
  inspection: Inspection;
  copyLink: () => void;
  shareStatus: string;
  history: { label: string; signature: string }[];
}) {
  const { position, orders, coverage } = inspection;
  return (
    <div className="evidence-inner">
      <p>{snapshot.mode === 'recorded' ? 'Captured at' : 'Checked at'} {utc(snapshot.checkedAt)}, finalized slot {snapshot.slot.toLocaleString('en-US')}</p>
      <p>{snapshot.source.chain}. {snapshot.exchange ?? 'Jupiter'} {snapshot.source.venue}. {snapshot.source.independentProvider ?? 'Independent RPC'} {snapshot.source.independent}
        {snapshot.source.independentSlot !== null && ` at slot ${snapshot.source.independentSlot.toLocaleString('en-US')}`}</p>
      <ul>
        <li><a href={explorer(position.address)} target="_blank" rel="noreferrer" className="external">Position {shortKey(position.address)}</a></li>
        {orders.map(order => <li key={order.reference ?? order.address}><a href={explorer(order.address)} target="_blank" rel="noreferrer" className="external">
          {order.role === 'stop-loss' ? 'Stop' : 'Take-profit'} {shortKey(order.address)}
        </a></li>)}
      </ul>
      {history.length > 0 && <details>
        <summary>Source transactions</summary>
        <ul>{history.map(item => <li key={item.signature}>
          <a className="external" href={explorer(item.signature, 'tx')} target="_blank" rel="noreferrer">{item.label}</a>
        </li>)}</ul>
      </details>}
      {coverage.coveredUsd !== null && <p>
        ${decimalUsd(coverage.coveredUsd)} ÷ ${decimalUsd(position.sizeUsd)} ≈ {coveragePercent(coverage)}.
        Remaining ${decimalUsd(coverage.remainingUsd ?? '0')}.
      </p>}
      <details>
        <summary>Decoded inputs and replay</summary>
        <p>Read the same addresses with Solana <code>getMultipleAccounts</code> at finalized commitment. Verify program ownership, the account discriminators and the position key. USD integers use six decimals. Live accounts may differ from a recorded snapshot.</p>
        <pre>{JSON.stringify({
          commitment: snapshot.commitment,
          slot: snapshot.slot,
          position: position.address,
          wallet: position.wallet,
          custody: position.custody,
          collateralCustody: position.collateralCustody,
          sizeUsd: position.sizeUsd,
          phoenix: position.phoenix,
          venueSlot: snapshot.venueSlot,
          stops: orders.filter(order => order.role === 'stop-loss').map(order => ({
            address: order.address, mode: order.phoenixSizing ?? (order.entirePosition ? 'entire position' : 'fixed'),
            sizeUsdDelta: position.phoenix ? undefined : order.configuredUsd, baseLots: order.configuredLots, placedSlot: order.placedSlot, triggerUsd: order.triggerUsd, direction: order.direction, state: order.state,
          })),
        }, null, 2)}</pre>
        <a href={position.phoenix
          ? 'https://github.com/julianahonour/wicklatch/blob/main/docs/expansion.md#phoenix'
          : 'https://github.com/julianahonour/wicklatch/blob/main/docs/phase-0.md#reproduce'} target="_blank" rel="noreferrer" className="external">Replay the recorded case</a>
      </details>
      <button type="button" onClick={copyLink}>Copy evidence link</button>
      <p role="status" className="fine">{shareStatus}</p>
      {snapshot.mode === 'live' && <p className="muted fine">Opening a shared live link performs a new lookup.</p>}
    </div>
  );
}
