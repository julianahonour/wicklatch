import type { Asset } from '../coverage.ts';
import type { Exchange } from '../snapshot.ts';
import { decodeFills, marketAssets, marketRanges, numberFrom, positive } from '../market.ts';
import type { Candle, MarketData, MarketRange, Quote } from '../market.ts';
import { MARKETS } from './decoder.ts';
import { PHOENIX } from './phoenix.ts';
import { jsonResponse } from './read.ts';

const cache = new Map<string, { expires: number; promise: Promise<unknown> }>();
function read<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T | null> {
  const saved = cache.get(key);
  if (saved && saved.expires > Date.now()) return saved.promise as Promise<T | null>;
  const result = load().catch(() => null);
  cache.set(key, { expires: Date.now() + ttl, promise: result });
  return result;
}

export function phoenixQuote(value: unknown, asset: Asset): Quote | null {
  const row = value as Record<string, unknown> | null;
  const price = positive(row?.mark_price);
  const at = positive(row?.timestamp_ms);
  if (!price || !at || row?.symbol !== asset || at > Date.now() + 60_000) return null;
  const previous = positive(row.prev_day_mark_price);
  const funding = numberFrom(row.eight_hour_funding_rate);
  return { asset, venue: 'Phoenix', price, at, oracle: positive(row.oracle_price),
    change: previous ? (price / previous - 1) * 100 : null, funding: funding === null ? null : funding * 100 };
}

export function decodeCandles(value: unknown, asset: Asset, timeframe: string): Candle[] {
  const result = value as { symbol: string; timeframe: string; bars: Record<string, unknown>[] } | null;
  if (result?.symbol !== asset || result.timeframe !== timeframe || !Array.isArray(result.bars)) throw new Error('Invalid candle feed');
  const rows = new Map<number, Candle>();
  for (const row of result.bars.slice(0, 80)) {
    if (!row || row.isFinal !== true) continue;
    const at = positive(row.time), open = positive(row.open), high = positive(row.high), low = positive(row.low), close = positive(row.close);
    if (at && open && high && low && close && low <= Math.min(open, close) && high >= Math.max(open, close)) {
      rows.set(at, { at, open, high, low, close });
    }
  }
  return [...rows.values()].sort((a, b) => a.at - b.at);
}

export async function getMarketData(venue: Exchange, asset: Asset, range: MarketRange, quotesOnly = false): Promise<MarketData> {
  const at = Date.now();
  const [minutes, timeframe] = marketRanges[range];
  const quotes = venue === 'Phoenix' ? read('phoenix-quotes', 25_000, async () => {
    const value = await jsonResponse(PHOENIX + '/v1/markets/stats/latest');
    const rows = Array.isArray(value) ? value : (value as { markets?: unknown[] })?.markets;
    if (!Array.isArray(rows)) throw new Error('Invalid market stats');
    return marketAssets.flatMap(symbol => {
      const quote = phoenixQuote(rows.find(row => row?.symbol === symbol), symbol);
      return quote ? [quote] : [];
    });
  }) : Promise.all(marketAssets.map(symbol => read('jupiter-' + symbol, 25_000, async (): Promise<Quote> => {
    const mint = Object.values(MARKETS).find(row => row.asset === symbol)!.mint;
    const value = await jsonResponse('https://perps-api.jup.ag/v1/market-stats?mint=' + mint) as { price: unknown; priceChange24H: unknown };
    const price = positive(value?.price);
    if (!price) throw new Error('Invalid Jupiter price');
    return { asset: symbol, venue, at: Date.now(), price, oracle: null, funding: null, change: numberFrom(value.priceChange24H) };
  })));
  const [market, candles, fills] = await Promise.all([
    quotes,
    !quotesOnly && venue === 'Phoenix' ? read('candles-' + asset + range, 45_000, async () => {
      const value = await jsonResponse(`${PHOENIX}/v1/candles_v2/${asset}?timeframe=${timeframe}&from=${at - minutes * 60_000}&to=${at}&includePartial=false&limit=73`);
      return decodeCandles(value, asset, timeframe);
    }) : Promise.resolve(null),
    quotesOnly ? Promise.resolve(null) : read('fills-' + asset, 25_000, async () => {
      const value = await jsonResponse(`${PHOENIX}/v1/trades/${asset}/fills?limit=10`) as { data?: unknown };
      return decodeFills(value?.data, asset);
    }),
  ]);
  return { quotes: (market ?? []).filter((quote): quote is Quote => quote !== null), candles, fills, at };
}
