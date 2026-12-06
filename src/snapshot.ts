import type { Coverage, ExitOrder, Position } from './coverage.ts';

export interface Inspection {
  position: Position;
  orders: ExitOrder[];
  reconciled: boolean;
  coverage: Coverage;
  markPriceUsd: string | null;
}

export type Exchange = 'Jupiter' | 'Phoenix';

export interface WalletSnapshot {
  exchange?: Exchange;
  venueSlot?: number;
  transactions?: { label: string; signature: string; slot: number; blockTime: number; position?: string }[];
  wallet: string;
  mode: 'live' | 'recorded';
  slot: number;
  checkedAt: string;
  commitment: 'finalized';
  source: {
    chain: string;
    venue: 'matched' | 'partial' | 'unavailable';
    independent: 'matched' | 'different' | 'unavailable';
    independentProvider?: string;
    independentSlot: number | null;
    complete: boolean;
  };
  inspections: Inspection[];
  unsupportedPositions: number;
}
