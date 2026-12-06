import { decimalUsd } from './coverage.ts';
import type { Coverage } from './coverage.ts';

export function money(units: string | null | undefined, decimals = 2): string {
  if (units == null) return '—';
  const scale = 10n ** BigInt(6 - decimals);
  const value = BigInt(units);
  if (value > 0n && value < scale) return `$${decimalUsd(units)}`;
  const rounded = (value + scale / 2n) / scale * scale;
  const [whole, fraction] = decimalUsd(rounded.toString(), decimals).split('.');
  return `$${BigInt(whole).toLocaleString('en-US')}${decimals ? `.${(fraction ?? '').slice(0, decimals)}` : ''}`;
}

export function percent(points: number | null): string {
  if (points === null) return 'Unknown';
  return `${(points / 100).toFixed(2).replace(/\.?0+$/, '')}%`;
}

export function coveragePercent(coverage: Coverage): string {
  if (coverage.basisPoints === 0 && coverage.coveredUsd !== '0') return '<0.01%';
  if (coverage.basisPoints === 10000 && coverage.remainingUsd !== '0') return '>99.99%';
  return percent(coverage.basisPoints);
}

export function shortKey(key: string) {
  return `${key.slice(0, 6)}…${key.slice(-5)}`;
}

export function explorer(key: string, type: 'address' | 'tx' = 'address') {
  return `https://explorer.solana.com/${type}/${key}`;
}

export function utc(time: number | string) {
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    second: '2-digit', timeZone: 'UTC', timeZoneName: 'short',
  }).format(typeof time === 'number' ? time * 1000 : new Date(time));
}
