import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decimalUsd, evaluateCoverage, parseUsd } from '../src/coverage.ts';
import { loadRecorded } from '../src/server/recorded.ts';
import { decodeAccount, validateAddress } from '../src/server/decoder.ts';
import { normalizeSnapshot } from '../src/server/snapshot.ts';
import capture from '../evidence/jupiter-mainnet.json' with { type: 'json' };
import type { VenuePosition } from '../src/server/snapshot.ts';

const recorded = loadRecorded();
const resize = recorded.snapshots.find(snapshot => snapshot.wallet === recorded.primary)!.inspections[0];
const { position, orders } = resize;
const [stop, takeProfit] = orders;

test('recorded Jupiter stop and take-profit produce exact configured and remaining notional', () => {
  assert.equal(stop.role, 'stop-loss');
  assert.equal(takeProfit.role, 'take-profit');
  assert.equal(resize.coverage.coveredUsd, '297490000');
  assert.equal(resize.coverage.remainingUsd, '21320810');
  assert.equal(resize.coverage.basisPoints, 9331);
  assert.equal(recorded.snapshots[0].inspections[0].coverage.basisPoints, 4896);
});

test('observed entire-position stop covers proposed size and has a zero fixed delta', () => {
  const full = recorded.snapshots[2].inspections[0];
  assert.equal(full.orders[0].configuredUsd, '0');
  const expanded = { ...full.position, sizeUsd: '18000000000' };
  assert.equal(evaluateCoverage(expanded, full.orders, true).coveredUsd, expanded.sizeUsd);
  assert.equal(evaluateCoverage(expanded, full.orders, true).basisPoints, 10000);
});

test('what-if keeps fixed delta constant and exposes oversubscribed reduction', () => {
  assert.equal(evaluateCoverage({ ...position, sizeUsd: '413734510' }, orders, true).basisPoints, 7190);
  const before = evaluateCoverage({ ...position, sizeUsd: '38684510' }, orders, true);
  assert.equal(before.reason, 'oversubscribed');
  assert.equal(before.excessUsd, '258805490');
  assert.equal(before.ceilingUsd, '38684510');
  assert.equal(before.coveredUsd, null);
});

test('synthetic short, unrelated and executed requests', () => {
  const short = { ...position, side: 'short' as const };
  const shortStop = { ...stop, side: 'short' as const, direction: 'above' as const };
  const other = { ...stop, position: takeProfit.address };
  const terminal = { ...stop, state: 'executed' as const };
  assert.equal(evaluateCoverage(short, [shortStop, other, terminal], true).basisPoints, 9331);
  assert.equal(evaluateCoverage(short, [{ ...shortStop, direction: 'below' }], true).reason, 'order');
  assert.equal(evaluateCoverage(position, [other, terminal], true).coveredUsd, '0');
  assert.equal(evaluateCoverage(position, [{ ...stop, custody: 'different' }], true).reason, 'order');
});

test('synthetic ambiguous, stale and unreconciled requests cannot claim coverage', () => {
  const overlap = evaluateCoverage(position, [stop, { ...stop, address: takeProfit.address }], true);
  assert.equal(overlap.reason, 'overlap');
  assert.equal(overlap.excessUsd, '276169190');
  assert.equal(evaluateCoverage(position, [stop, stop], true).reason, 'order');
  assert.equal(evaluateCoverage(position, [{ ...stop, openedAt: position.openedAt - 1 }], true).reason, 'order');
  assert.equal(evaluateCoverage(position, [], false).coveredUsd, null);
  assert.equal(evaluateCoverage({ ...position, sizeUsd: '0' }, orders, true).state, 'closed');
});

test('decimal inputs preserve exact micro-USD values and reject invalid precision', () => {
  assert.equal(parseUsd('18446744073709.551615'), '18446744073709551615');
  assert.equal(parseUsd('18446744073709.551616'), null);
  assert.equal(parseUsd('1.000001'), '1000001');
  assert.equal(parseUsd('1.0000001'), null);
  assert.equal(parseUsd('-12'), null);
  assert.equal(parseUsd('2e4'), null);
  assert.equal(decimalUsd('21320810'), '21.32081');
  assert.equal(decimalUsd('297490000'), '297.49');
});

test('decoder enforces owner, discriminator and allocated layout', () => {
  const raw = capture.snapshot.accounts[3];
  const decoded = decodeAccount(raw);
  assert.equal(decoded.kind, 'position');
  assert.equal(decoded.value.address, position.address);
  assert.throws(() => decodeAccount({ ...raw, owner: position.wallet }), /owner/);
  const bytes = Buffer.from(raw.base64, 'base64');
  bytes[0] ^= 0xff;
  assert.throws(() => decodeAccount({ ...raw, base64: bytes.toString('base64') }), /discriminator/);
  assert.throws(() => decodeAccount({ ...raw, base64: bytes.subarray(0, bytes.length - 1).toString('base64') }), /Incomplete/);
  assert.throws(() => validateAddress('not a Solana address'));
});

test('one-slot wallet scan corroborates matching venue data; failures yield unknown', () => {
  const input = {
    wallet: capture.walletScan.owner,
    accounts: capture.walletScan.accounts,
    venue: [capture.venue.positions[1] as VenuePosition],
    complete: true,
    slot: capture.walletScan.slot,
    checkedAt: '2026-12-05T23:51:00Z',
    chain: 'Solana public RPC',
    independent: 'unavailable' as const,
    independentSlot: null,
    mode: 'live' as const,
  };
  assert.equal(normalizeSnapshot(input).inspections[0].coverage.basisPoints, 9331);
  assert.equal(normalizeSnapshot({ ...input, venue: null }).inspections[0].coverage.state, 'unknown');
  assert.equal(normalizeSnapshot({ ...input, complete: false }).inspections[0].coverage.state, 'unknown');
  const staleVenue = [{ ...input.venue[0], sizeUsd: '123' }];
  assert.equal(normalizeSnapshot({ ...input, venue: staleVenue }).inspections[0].coverage.state, 'unknown');
});

test('on-chain BTC, ETH and SOL short stops reconcile with Jupiter', async () => {
  const { default: samples } = await import('../evidence/jupiter-markets.json', { with: { type: 'json' } });
  for (const sample of samples.samples) {
    const normalized = normalizeSnapshot({
      wallet: sample.wallet, accounts: sample.accounts, venue: [sample.venue as VenuePosition],
      complete: true, slot: samples.slot, checkedAt: '2026-12-06T00:09:00Z', chain: 'Solana public RPC',
      independent: 'matched', independentSlot: samples.independentSlot, mode: 'recorded',
    });
    assert.equal(normalized.inspections.length, 1, sample.label);
    const inspection = normalized.inspections[0];
    assert.equal(inspection.coverage.basisPoints, 10000, sample.label);
    assert.equal(inspection.orders[0].direction, inspection.position.side === 'short' ? 'above' : 'below');
    assert.equal(inspection.markPriceUsd, sample.venue.markPriceUsd);
  }
});

test('near-zero and near-full display avoids rounding to zero or complete coverage', async () => {
  const { coveragePercent, money } = await import('../src/format.ts');
  const tiny = evaluateCoverage(position, [{ ...stop, configuredUsd: '1' }], true);
  const almost = evaluateCoverage(position, [{ ...stop, configuredUsd: '318810809' }], true);
  assert.equal(coveragePercent(tiny), '<0.01%');
  assert.equal(coveragePercent(almost), '>99.99%');
  assert.equal(money('1'), '$0.000001');
});
