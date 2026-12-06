import capture from '../../evidence/jupiter-mainnet.json' with { type: 'json' };
import { decodeAccount } from './decoder.ts';
import { normalizeSnapshot } from './snapshot.ts';
import type { VenuePosition } from './snapshot.ts';

export const RECORDED_POSITION = 'CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV';

export function loadRecorded() {
  const accounts = capture.snapshot.accounts.slice(1);
  const snapshots = capture.venue.positions.map(venue => {
    const raw = accounts.find(entry => entry.address === venue.positionPubkey);
    if (!raw) throw new Error('Missing recorded position');
    const decoded = decodeAccount(raw);
    if (decoded.kind !== 'position') throw new Error('Invalid recorded position');
    const keys = new Set([venue.positionPubkey, ...venue.tpslRequests.map(order => order.positionRequestPubkey)]);
    return normalizeSnapshot({
      wallet: decoded.value.wallet,
      accounts: accounts.filter(entry => keys.has(entry.address)),
      venue: [venue as VenuePosition],
      complete: true,
      slot: capture.snapshot.slot,
      checkedAt: new Date(capture.snapshot.blockTime * 1000).toISOString(),
      chain: capture.snapshot.provider,
      independent: 'matched',
      independentProvider: capture.snapshot.independentProvider,
      independentSlot: capture.snapshot.independentSlot,
      mode: 'recorded',
    });
  });
  const primary = snapshots.find(example => example.inspections[0]?.position.address === RECORDED_POSITION);
  if (!primary) throw new Error('Missing recorded resize case');
  return {
    primary: primary.wallet,
    snapshots,
    timeline: capture.history.map(event => ({
      ...event,
      events: event.events.map(({ name, fields }) => ({ name, fields })),
    })),
    fullStopTimeline: capture.fullStopHistory.map(event => ({
      ...event,
      events: event.events.map(({ name, fields }) => ({ name, fields })),
    })),
  };
}
