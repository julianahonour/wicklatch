import { createHash } from 'node:crypto';
import { address, getAddressDecoder } from '@solana/addresses';
import type { Asset, ExitOrder, Position, Side } from '../coverage.ts';

export const PROGRAM = 'PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu';
export const JLP_POOL = '5BUwFW4nRbftYTDMbgxykoFWqWHPzahFSNAaaaJtVKsq';
export const MARKETS: Readonly<Record<string, { asset: Asset; mint: string }>> = {
  '7xS2gz2bTp3fwCC7knJvUWTEU9Tycczu6VhJYKgi1wdz': {
    asset: 'SOL',
    mint: 'So11111111111111111111111111111111111111112',
  },
  '5Pv3gM9JrFFH883SWAhvJC9RPYmo8UNxuFtv5bMMALkm': {
    asset: 'BTC',
    mint: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  },
  'AQCGyheWPLeo6Qp9WpYS9m3Qj479t7R636N9ey1rEjEn': {
    asset: 'ETH',
    mint: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
  },
};

function discriminator(name: string) {
  return createHash('sha256').update(`account:${name}`).digest().subarray(0, 8);
}

const POSITION = discriminator('Position');
const REQUEST = discriminator('PositionRequest');
const decodeAddress = getAddressDecoder();

export interface RawAccount {
  address: string;
  owner: string;
  space?: number;
  base64: string;
}

type RawPosition = Omit<Position, 'asset' | 'side'> & { side: Side | null };
type RawRequest = Omit<ExitOrder, 'role' | 'direction' | 'entirePosition' | 'triggerUsd' | 'state' | 'side'> & {
  side: Side | null;
  change: number;
  requestType: number;
  triggeredAbove: boolean | null;
  entirePosition: boolean | null;
  triggerUsd: string | null;
  executed: boolean;
  mint: string;
};

export type DecodedAccount =
  | { kind: 'position'; value: RawPosition }
  | { kind: 'request'; value: RawRequest };

export function validateAddress(input: string) {
  return address(input.trim());
}

class Reader {
  offset = 8;
  readonly bytes: Buffer;

  constructor(bytes: Buffer) {
    this.bytes = bytes;
  }

  pubkey() {
    const value = decodeAddress.decode(this.bytes, this.offset);
    this.offset += 32;
    return value;
  }

  u8() {
    return this.bytes.readUInt8(this.offset++);
  }

  bool() {
    const value = this.u8();
    if (value !== 0 && value !== 1) throw new Error('Invalid Borsh boolean');
    return value === 1;
  }

  u64() {
    const value = this.bytes.readBigUInt64LE(this.offset);
    this.offset += 8;
    return value.toString();
  }

  timestamp() {
    const value = this.bytes.readBigInt64LE(this.offset);
    this.offset += 8;
    if (value < 0n || value > 8_640_000_000_000n) throw new Error('Invalid Unix timestamp');
    return Number(value);
  }

  option<T>(read: () => T): T | null {
    return this.bool() ? read() : null;
  }

  side(): Side | null {
    const value = this.u8();
    if (value > 2) throw new Error('Unsupported side variant');
    return value === 1 ? 'long' : value === 2 ? 'short' : null;
  }
}

export function decodeAccount(raw: RawAccount): DecodedAccount {
  const accountAddress = validateAddress(raw.address);
  if (raw.owner !== PROGRAM) throw new Error('Unexpected program owner');
  const bytes = Buffer.from(raw.base64, 'base64');
  if (raw.space !== undefined && raw.space !== bytes.length) throw new Error('Incomplete account bytes');
  const tag = bytes.subarray(0, 8);
  const r = new Reader(bytes);
  if (tag.equals(POSITION) && bytes.length === 216) {
    const wallet = r.pubkey();
    const pool = r.pubkey();
    const custody = r.pubkey();
    const collateralCustody = r.pubkey();
    const openedAt = r.timestamp();
    const updatedAt = r.timestamp();
    const side = r.side();
    const entryPriceUsd = r.u64();
    const sizeUsd = r.u64();
    return { kind: 'position', value: { address: accountAddress, wallet, pool, custody, collateralCustody, openedAt, updatedAt, side, sizeUsd, entryPriceUsd } };
  }
  if (tag.equals(REQUEST) && bytes.length === 312) {
    const wallet = r.pubkey();
    const pool = r.pubkey();
    const custody = r.pubkey();
    const position = r.pubkey();
    const mint = r.pubkey();
    const openedAt = r.timestamp();
    const updatedAt = r.timestamp();
    const configuredUsd = r.u64();
    r.u64();
    const change = r.u8();
    const requestType = r.u8();
    const side = r.side();
    r.option(() => r.u64());
    r.option(() => r.u64());
    r.option(() => r.u64());
    const triggerUsd = r.option(() => r.u64());
    const triggeredAbove = r.option(() => r.bool());
    const entirePosition = r.option(() => r.bool());
    const executed = r.bool();
    return {
      kind: 'request',
      value: { address: accountAddress, wallet, pool, custody, position, mint, openedAt, updatedAt, configuredUsd, change, requestType, side, triggerUsd, triggeredAbove, entirePosition, executed },
    };
  }
  throw new Error('Unsupported Jupiter account discriminator or layout');
}

export function asExitOrder(request: RawRequest, position: Position): ExitOrder | null {
  if (request.requestType === 0 || request.change === 1) return null;
  if (request.change !== 2 || request.requestType !== 1 || !request.side ||
      request.triggeredAbove === null || request.entirePosition === null ||
      request.triggerUsd === null || request.triggerUsd === '0') {
    throw new Error('Unsupported conditional position request');
  }
  const { address, wallet, pool, custody, side, triggerUsd, entirePosition, openedAt, updatedAt, configuredUsd } = request;
  return {
    address, wallet, pool, custody, side, triggerUsd, entirePosition, openedAt, updatedAt, configuredUsd,
    position: request.position,
    state: request.executed ? 'executed' : openedAt < position.openedAt ? 'uncertain' : 'pending',
    direction: request.triggeredAbove ? 'above' : 'below',
    role: request.triggeredAbove === (side === 'short') ? 'stop-loss' : 'take-profit',
  };
}
