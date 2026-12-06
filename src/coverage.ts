export type Side = 'long' | 'short';
export type Asset = 'SOL' | 'BTC' | 'ETH';

interface Linkage {
  wallet: string;
  pool: string;
  custody: string;
  side: Side;
}

export interface Position extends Linkage {
  address: string;
  id?: string;
  entryPriceUsd?: string;
  phoenix?: { lots: string; decimals: number; subaccount: number };
  collateralCustody: string;
  asset: Asset;
  sizeUsd: string;
  openedAt: number;
  updatedAt: number;
}

export interface ExitOrder extends Linkage {
  address: string;
  reference?: string;
  executionPriceUsd?: string;
  configuredLots?: string;
  phoenixSizing?: 'entire' | 'fixed' | 'percentage' | 'linked';
  triggerVerified?: boolean;
  placedSlot?: number;
  position: string;
  role: 'stop-loss' | 'take-profit';
  direction: 'above' | 'below';
  triggerUsd: string;
  configuredUsd: string;
  entirePosition: boolean;
  state: 'pending' | 'executed' | 'uncertain';
  openedAt: number;
  updatedAt: number;
}

export interface Coverage {
  state: 'known' | 'unknown' | 'closed';
  reason?: 'snapshot' | 'overlap' | 'oversubscribed' | 'order';
  coveredUsd: string | null;
  remainingUsd: string | null;
  basisPoints: number | null;
  excessUsd: string | null;
  ceilingUsd: string | null;
}

export const MICRO = 1_000_000n;

export function parseUsd(input: string): string | null {
  const match = /^(\d{1,14})(?:\.(\d{0,6}))?$/.exec(input.trim());
  if (!match) return null;
  const value = BigInt(match[1]) * MICRO + BigInt((match[2] ?? '').padEnd(6, '0'));
  return value <= 18_446_744_073_709_551_615n ? value.toString() : null;
}

export function decimalUsd(units: string, minimumDecimals = 2): string {
  const value = BigInt(units);
  const fraction = (value % MICRO).toString().padStart(6, '0').replace(/0+$/, '');
  return `${value / MICRO}.${fraction.padEnd(minimumDecimals, '0')}`.replace(/\.$/, '');
}

function unknown(reason: Coverage['reason'], excessUsd: string | null = null, ceilingUsd: string | null = null): Coverage {
  return { state: 'unknown', reason, coveredUsd: null, remainingUsd: null, basisPoints: null, excessUsd, ceilingUsd };
}

export function evaluateCoverage(position: Position, orders: readonly ExitOrder[], reconciled: boolean): Coverage {
  const size = BigInt(position.sizeUsd);
  if (size === 0n) {
    return { state: 'closed', coveredUsd: '0', remainingUsd: '0', basisPoints: null, excessUsd: null, ceilingUsd: '0' };
  }
  if (!reconciled) return unknown('snapshot');

  const adverseDirection = position.side === 'long' ? 'below' : 'above';
  const related = orders.filter(order => order.position === position.address && order.state !== 'executed');
  if (related.some(order =>
    order.wallet !== position.wallet || order.pool !== position.pool || order.custody !== position.custody ||
    order.side !== position.side || order.openedAt < position.openedAt || order.state === 'uncertain' ||
    (order.role === 'stop-loss') !== (order.direction === adverseDirection)
  )) return unknown('order');

  const stops = related.filter(order => order.role === 'stop-loss');
  const unique = new Set(stops.map(stop => stop.reference ?? stop.address));
  if (unique.size !== stops.length) return unknown('order');
  const fixedTotal = stops.reduce((sum, stop) => stop.entirePosition ? sum : sum + BigInt(stop.configuredUsd), 0n);
  const excess = fixedTotal > size ? (fixedTotal - size).toString() : null;
  if (stops.length > 1) return unknown('overlap', excess, size.toString());
  if (stops.some(stop => !stop.entirePosition && BigInt(stop.configuredUsd) <= 0n)) return unknown('order');
  if (excess) return unknown('oversubscribed', excess, size.toString());

  const covered = stops[0]?.entirePosition ? size : fixedTotal;
  return {
    state: 'known',
    coveredUsd: covered.toString(),
    remainingUsd: (size - covered).toString(),
    basisPoints: Number((covered * 10_000n + size / 2n) / size),
    ceilingUsd: covered.toString(),
    excessUsd: null,
  };
}
