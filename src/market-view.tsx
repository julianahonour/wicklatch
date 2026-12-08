import { useEffect, useState } from 'react';
import type { Asset } from './coverage.ts';
import { AnimatedNumber } from './showcase.tsx';
import { explorer, utc } from './format.ts';
import { decodeFills, marketAssets, marketRanges } from './market.ts';
import type { Fill, MarketData, MarketRange, Quote } from './market.ts';
import type { Exchange, Inspection } from './snapshot.ts';

const price = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (value: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, signDisplay: 'exceptZero' }).format(value) + '%';
const utcClock = (at: number) => new Date(at).toISOString().slice(11, 19) + ' UTC';
const micros = (units: string | null | undefined) => units == null ? null : Number(units) / 1e6;

export function useMarket(venue: Exchange, asset: Asset, range: MarketRange, quotesOnly = false) {
  const [result, setResult] = useState<{ data: MarketData | null; failed: boolean }>({ data: null, failed: false });
  useEffect(() => {
    let pending: AbortController | null = null;
    let stopped = false;
    async function check() {
      if (document.hidden || pending) return;
      pending = new AbortController();
      try {
        const query = new URLSearchParams({ venue, asset, range });
        if (quotesOnly) query.set('detail', 'quotes');
        const response = await fetch('/api/market?' + query, { signal: pending.signal });
        if (!response.ok) throw new Error();
        const data: MarketData = await response.json();
        if (!stopped) setResult(previous => ({
          failed: false,
          data: { ...data, quotes: data.quotes.length ? data.quotes : previous.data?.quotes.filter(quote => quote.venue === venue) ?? [],
            candles: data.candles ?? previous.data?.candles ?? null },
        }));
      } catch {
        if (!stopped) setResult(previous => ({ ...previous, failed: true }));
      } finally { pending = null; }
    }
    void check();
    const interval = window.setInterval(() => { void check(); }, 30_000);
    const visible = () => { if (!document.hidden) void check(); };
    document.addEventListener('visibilitychange', visible);
    return () => {
      stopped = true;
      pending?.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [venue, asset, range, quotesOnly]);
  return result;
}

export function MarketTicker({ venue, quotes, failed, now }: { venue: Exchange; quotes: Quote[]; failed: boolean; now: number }) {
  const [paused, setPaused] = useState(false);
  const old = quotes.some(quote => now - quote.at > 120_000);
  const updated = quotes.reduce((at, quote) => Math.max(at, quote.at), 0);
  return <section className="market-ticker" aria-label="Live market prices">
    <div className="ticker-head">
      <strong>{venue} · {venue === 'Phoenix' ? 'mark prices' : 'market prices'}</strong>
      <span>{quotes.length === 0 ? failed ? 'Unavailable' : 'Checking…' : failed || old ? 'Stale prices' : quotes.length < 3 ? 'Partial feed' : 'Live market'}
        {updated > 0 && ' · ' + utcClock(updated)}</span>
      {quotes.length > 0 && !failed && !old && <button type="button" onClick={() => setPaused(!paused)}>{paused ? 'Resume ticker' : 'Pause ticker'}</button>}
    </div>
    <div className="ticker-clip" tabIndex={0} aria-label="Scrollable market quotes">
      <div className="ticker-track" data-paused={paused || failed || old || quotes.length === 0}>
        {[0, 1].map(group => <div className="ticker-values" key={group} aria-hidden={group === 1 || undefined}>{[0, 1, 2].map(copy => marketAssets.map(asset => {
          const quote = quotes.find(row => row.asset === asset);
          return <div key={asset + copy} className="ticker-quote" data-copy={copy} aria-hidden={copy > 0 || undefined}><strong>{asset}</strong>
            {quote ? <><span className="numeric"><AnimatedNumber value={quote.price} format={price} /></span>
              {quote.change !== null && <span className={quote.change >= 0 ? 'market-up' : 'market-down'} title="24-hour price change">{percent(quote.change)} <small>24h</small></span>}
              {quote.funding !== null && <span className="ticker-funding" title="Eight-hour funding rate">{percent(quote.funding)} funding / 8h</span>}</>
              : <span className="muted">Unavailable</span>}
          </div>;
        }))}</div>)}
      </div>
    </div>
  </section>;
}

const fillIdentity = (row: Fill) => [row.signature, row.price, row.size, row.at].join(':');
function fillRows(fills: Fill[]) {
  const occurrences = new Map<string, number>();
  return fills.map(fill => {
    const key = fillIdentity(fill);
    const previous = occurrences.get(key) ?? 0;
    occurrences.set(key, previous + 1);
    return { ...fill, key: key + ':' + previous };
  });
}

function RecentFills({ asset, fills, failed, now }: { asset: Asset; fills: Fill[] | null; failed: boolean; now: number }) {
  const [stream, setStream] = useState<Fill[]>([]);
  const [channel, setChannel] = useState('Connecting');
  useEffect(() => {
    let socket: WebSocket | null = null;
    const close = () => { const active = socket; socket = null; active?.close(); };
    const connect = () => {
      if (document.hidden) { close(); setChannel('Paused'); return; }
      if (socket) return;
      setChannel('Connecting');
      const next = new WebSocket('wss://perp-api.phoenix.trade/v1/ws');
      socket = next;
      next.onopen = () => next.send(JSON.stringify({ type: 'subscribe', subscription: { channel: 'fills', marketSymbol: asset } }));
      next.onclose = () => { if (socket === next) { socket = null; setChannel('Streaming unavailable'); } };
      next.onerror = () => { if (socket === next) { close(); setChannel('Streaming unavailable'); } };
      next.onmessage = event => {
        if (socket !== next) return;
        try {
          const update = JSON.parse(event.data);
          if ((update.channel === 'subscriptionStatus' && update.status === 'subscribed') || update.type === 'subscriptionConfirmed') setChannel('Streaming');
          if (update.channel === 'fills' && update.symbol === asset) {
            const incoming = decodeFills(update.fills, asset);
            if (incoming.length) setStream(previous => [...incoming, ...previous].slice(0, 16));
            setChannel('Streaming');
          }
        } catch { /* A malformed frame is ignored; bounded REST fills remain available. */ }
      };
    };
    connect();
    const retry = window.setInterval(connect, 45_000);
    document.addEventListener('visibilitychange', connect);
    return () => { close(); window.clearInterval(retry); document.removeEventListener('visibilitychange', connect); };
  }, [asset]);
  const restKeys = new Set(stream.map(fillIdentity));
  const rows = [...stream, ...(fills ?? []).filter(row => !restKeys.has(fillIdentity(row)))]
    .sort((a, b) => b.at - a.at).slice(0, 12);
  const delayed = rows.length > 0 && now - rows[0].at > 120_000;
  return <section className="surface market-panel" aria-labelledby="fills-title">
    <div className="section-head"><h2 id="fills-title">{asset} recent fills</h2><span className="muted fine">Phoenix Perps</span></div>
    <p className="fine muted">{channel === 'Streaming' ? 'Phoenix live feed' : fills !== null && !failed ? 'Phoenix REST refresh' : channel}
      {rows.length > 0 && ` · Last fill ${utcClock(rows[0].at)}${delayed ? ' · Older than 2 min' : ''}`}</p>
    {rows.length ? <div className="fill-scroll" tabIndex={0} aria-label="Scrollable recent fills">
      <table><thead><tr><th scope="col">Time UTC</th><th scope="col">Execution price</th><th scope="col">Size ({asset})</th></tr></thead>
        <tbody>{fillRows(rows).map(row => <tr key={row.key} className="market-change">
          <td><a href={explorer(row.signature, 'tx')} title={utc(new Date(row.at).toISOString())} className="external" target="_blank" rel="noreferrer">{utcClock(row.at).slice(0, 8)}</a></td>
          <td>{price(row.price)}</td><td>{row.size.toLocaleString('en-US', { maximumFractionDigits: 8 })}</td>
        </tr>)}</tbody></table>
      </div> : <p className="fine">{fills === null && (failed || channel === 'Streaming unavailable') ? 'The recent-fills feed is unavailable.' : fills?.length === 0 ? 'Phoenix has returned no recent fills.' : 'Checking Phoenix fills…'}</p>}
  </section>;
}

function PriceChart({ data, failed, range, setRange, inspection, asset, now, overlaysFresh }: {
  data: MarketData | null; failed: boolean; range: MarketRange; setRange: (range: MarketRange) => void;
  inspection?: Inspection; asset: Asset; now: number; overlaysFresh: boolean;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const bars = data?.candles ?? [];
  const quote = data?.quotes.find(row => row.asset === asset);
  const liveMark = quote && now - quote.at <= 120_000 ? quote.price : null;
  const levels: { name: string; price: number | null; style: string }[] = [
    { name: 'Mark', price: liveMark, style: 'mark' },
    { name: 'Entry', price: micros(inspection?.position.entryPriceUsd), style: 'entry' },
    ...(overlaysFresh ? (inspection?.orders ?? []).filter(row => row.triggerVerified && row.state !== 'executed').map(row => ({
      name: row.role === 'stop-loss' ? 'Stop trigger' : 'Take-profit trigger', price: micros(row.triggerUsd),
      style: row.role === 'stop-loss' ? 'stop' : 'profit',
    })) : []),
  ];
  const width = 640, left = 14, right = 550, top = 13, bottom = 186;
  const min = Math.min(...bars.map(bar => bar.low));
  const max = Math.max(...bars.map(bar => bar.high));
  const pad = Math.max((max - min) * 0.09, max * 0.0003);
  const low = min - pad, high = max + pad;
  const windowLength = marketRanges[range][0] * 60_000;
  const end = Math.max(bars.at(-1)?.at ?? 0, data?.at ?? 0);
  const start = end - windowLength;
  const x = (at: number) => left + (at - start) / windowLength * (right - left);
  const y = (p: number) => bottom - (p - low) / (high - low) * (bottom - top);
  const index = Math.min(cursor ?? bars.length - 1, bars.length - 1);
  const current = bars[index];
  const stale = failed || !data?.candles || (current && now - (bars.at(-1)?.at ?? 0) > (range === '24h' ? 62 : range === '6h' ? 12 : 4) * 60_000);
  return <section className="surface market-panel" aria-labelledby="chart-title">
    <div className="section-head chart-head"><div><h2 id="chart-title">{asset} price history</h2><p className="fine muted">Phoenix execution candles · {marketRanges[range][1]} bars</p></div>
      <div className="actions range-switch" aria-label="Chart time range">{Object.keys(marketRanges).map(value => <button key={value} type="button" aria-pressed={value === range} onClick={() => setRange(value as MarketRange)}>{value}</button>)}</div>
    </div>
    {current ? <>
      {stale && <p className="fine stale-message">Candle history is stale. Last complete candle {utcClock(bars.at(-1)!.at)}.</p>}
      <svg viewBox={`0 0 ${width} 211`} className="price-chart" role="img" aria-label={`${asset} candlestick chart; use Inspect candle for exact values`}
        onPointerMove={event => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const requested = start + (((event.clientX - bounds.left) / bounds.width * width - left) / (right - left)) * windowLength;
          setCursor(bars.reduce((closest, bar, i) => Math.abs(bar.at - requested) < Math.abs(bars[closest].at - requested) ? i : closest, 0));
        }}>
        {[0, 1, 2, 3].map(step => {
          const tick = low + (high - low) * step / 3;
          return <g key={step}><line className="chart-grid" x1={left} x2={right} y1={y(tick)} y2={y(tick)} /><text x={right + 8} y={y(tick) + 4}>{price(tick)}</text></g>;
        })}
        {bars.filter(bar => bar.at >= start && bar.at <= end).map(bar => {
          const column = Math.min(7, (right - left) / Math.max(bars.length, 30) * 0.56);
          return <g key={bar.at} className={bar.close >= bar.open ? 'candle-up' : 'candle-down'}>
            <line x1={x(bar.at)} x2={x(bar.at)} y1={y(bar.high)} y2={y(bar.low)} />
            <rect x={x(bar.at) - column / 2} width={column} y={Math.min(y(bar.open), y(bar.close))} height={Math.max(1, Math.abs(y(bar.open) - y(bar.close)))} />
          </g>;
        })}
        {levels.map(({ price: line, style, name }, i) => line !== null && line >= low && line <= high &&
          <line key={name + i} className={'chart-level ' + style} x1={left} x2={right} y1={y(line)} y2={y(line)} />)}
        {current.at >= start && <g className="chart-crosshair"><line x1={x(current.at)} x2={x(current.at)} y1={top} y2={bottom} />
          <line x1={left} x2={right} y1={y(current.close)} y2={y(current.close)} /></g>}
        <text x={left} y="207">{utcClock(start).slice(0, 5)}</text>
        <text x={right - 52} y="207">{utcClock(end).slice(0, 5)} UTC</text>
      </svg>
      <label className="candle-slider fine">Inspect candle
        <input aria-valuetext={utc(new Date(current.at).toISOString())} type="range" min={0} max={bars.length - 1} value={index} onChange={event => setCursor(Number(event.target.value))} />
      </label>
      <p className="fine muted candle-values"><strong>{utcClock(current.at)}</strong> <span>Open {price(current.open)}</span> <span>High {price(current.high)}</span> <span>Low {price(current.low)}</span> <span>Close {price(current.close)}</span></p>
    </> : <p className="fine">{failed || data ? 'No complete candles are available for this range.' : 'Loading venue candles…'}</p>}
    <ul className="chart-legend fine">{levels.map((level, i) => level.price !== null &&
      <li key={level.name + i} className={level.style}>{level.name} {price(level.price)} {current && (level.price < low || level.price > high) && <span className="muted">(outside range)</span>}</li>)}
      {quote?.oracle != null && <li>Oracle index {price(quote.oracle)}{liveMark === null ? ' (stale)' : ''}</li>}</ul>
  </section>;
}

export function MarketPanels({ venue, asset, range, setRange, result, inspection, now, overlaysFresh }: {
  venue: Exchange; asset: Asset; range: MarketRange; setRange: (range: MarketRange) => void;
  result: ReturnType<typeof useMarket>; inspection?: Inspection; now: number; overlaysFresh: boolean;
}) {
  return <div className={'market-panels' + (venue === 'Jupiter' ? ' fills-only' : '')}>
    {venue === 'Phoenix' && <PriceChart data={result.data} failed={result.failed} range={range} setRange={setRange}
      inspection={inspection} asset={asset} now={now} overlaysFresh={overlaysFresh} />}
    <RecentFills key={asset} asset={asset} fills={result.data?.fills ?? null} failed={result.failed || result.data !== null && result.data.fills === null} now={now} />
  </div>;
}
