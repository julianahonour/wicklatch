import proof from '../../evidence/phoenix-mainnet.json' with { type: 'json' };
import type { WalletSnapshot } from '../snapshot.ts';
import { normalizePhoenix, phoenixPlan } from './phoenix.ts';
import type { PhoenixTraderState } from './phoenix.ts';

export async function loadPhoenixRecorded(): Promise<WalletSnapshot> {
  const wallet = proof.venue.authority;
  const plan = await phoenixPlan(wallet, proof.venue as PhoenixTraderState);
  const accounts = new Map(proof.accounts.map(row => [
    row.address, row.owner && row.space && row.base64 ? { address: row.address, owner: row.owner, space: row.space, base64: row.base64 } : null,
  ]));
  const inspections = plan.map(item => normalizePhoenix(item, wallet, accounts));
  return {
    exchange: 'Phoenix', wallet, mode: 'recorded', slot: proof.primary.slot, checkedAt: proof.capturedAt,
    venueSlot: proof.venue.slot, commitment: 'finalized', unsupportedPositions: 0, inspections,
    source: { chain: proof.primary.provider, venue: 'matched', independent: 'matched', independentProvider: proof.independent.provider,
      independentSlot: proof.independent.slot, complete: true },
    transactions: [{ label: 'SOL conditional stop placement', signature: proof.placement.signature, slot: proof.placement.slot,
      blockTime: proof.placement.blockTime, position: inspections.find(row => row.position.asset === 'SOL')?.position.id }],
  };
}
