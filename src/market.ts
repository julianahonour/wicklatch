import type { Asset } from './coverage.ts';
import type { Exchange } from './snapshot.ts';

export const marketAssets = ['SOL', 'BTC', 'ETH'] as const;
export const marketRanges = { '1h': [60, '1m'], '6h': [360, '5m'], '24h': [1440, '30m'] } as const;
export type MarketRange = keyof typeof marketRanges;

export interface Quote {
  asset: Asset;
  venue: Exchange;
  price: number;
  oracle: number | null;
  change: number | null;
  funding: number | null;
  at: number;
}

export interface Fill {
  asset: Asset;
  size: number;
  price: number;
  at: number;
  signature: string;
}

export interface Candle {
  at: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface MarketData {
  quotes: Quote[];
  candles: Candle[] | null;
  fills: Fill[] | null;
  at: number;
}

export function numberFrom(value: unknown): number | null {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value))) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function positive(value: unknown): number | null {
  const n = numberFrom(value);
  return n !== null && n > 0 ? n : null;
}

export function decodeFills(value: unknown, asset: Asset): Fill[] {
  if (!Array.isArray(value)) throw new Error('Invalid fill feed');
  return value.slice(0, 40).flatMap(raw => {
    if (!raw || raw.marketSymbol !== asset) return [];
    const size = numberFrom(raw.baseQty);
    const price = positive(raw.price);
    const at = typeof raw.timestamp === 'string' ? Date.parse(raw.timestamp) : NaN;
    const signature = raw.transactionSignature;
    return size && price && Number.isFinite(at) && typeof signature === 'string' && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature)
      ? [{ asset, size: Math.abs(size), price, at, signature }] : [];
  });
}
