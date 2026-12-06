import { createHash } from 'node:crypto';
import { address, getAddressEncoder, getProgramDerivedAddress } from '@solana/addresses';
import { evaluateCoverage, parseUsd } from '../coverage.ts';
import type { Asset, ExitOrder, Position } from '../coverage.ts';
import type { Inspection, WalletSnapshot } from '../snapshot.ts';
import type { RawAccount } from './decoder.ts';
import { heliusProvider, independentProvider, jsonResponse, publicRpc, readKeys, rpcResult } from './read.ts';

export const PHOENIX = 'https://perp-api.phoenix.trade';
export const PHOENIX_PROGRAM = address('EtrnLzgbS7nMMy5fbD42kXiUzGg8XQzJ972Xtk1cjWih');

// SOL/BTC/ETH specs checked against the official exchange market response.
const assets = {
  SOL: { id: 0, decimals: 2, tick: 100n, market: '71Si24E4uc3oCaPbPZTozC1ptSNNqygjjebxSmErSsC2' },
  BTC: { id: 1, decimals: 4, tick: 100n, market: 'AXFz1MuzMUBHi5UKJuK3FDCQ73o3rSzubGU2mPr4LLU7' },
  ETH: { id: 2, decimals: 3, tick: 100n, market: '9u7aqptdRFbsnnoHtjK13E5JkeM14EW5fAKTRPidVF88' },
} as const;
const encoder = getAddressEncoder();
function tag(name: string) { return createHash('sha256').update('account:' + name).digest().subarray(0, 8); }
const traderTag = tag('trader');
const conditionalTag = tag('conditional_order');
const legacyTag = tag('stop_losses');

type Trigger = {
  status: string;
  trigger: {
    triggerPriceTicks: string; executionPriceTicks: string; side: string; kind: string;
    usePercent: boolean; percent: number; maxSizeLots: string; fillableSizeLots: string;
    filledSizeLots: string; attachedOrderSequenceNumber?: string | null;
  };
};
type StatePosition = {
  symbol: Asset; basePositionLots: string; positionSequenceNumber: string; entryPriceUsd: string;
};
type StateSubaccount = {
  subaccountIndex: number;
  positions?: StatePosition[];
  triggers?: {
    symbol: Asset; stopLossTriggers?: unknown[]; takeProfitTriggers?: unknown[];
    conditionalStopLossTriggers?: Trigger[]; conditionalTakeProfitTriggers?: Trigger[];
  }[];
};
export type PhoenixTraderState = {
  authority: string; slot: number; traderPdaIndex: number;
  snapshot: { subaccounts: StateSubaccount[] };
};
type Plan = {
  trader: string; conditional: string; legacy: string; sub: StateSubaccount; position: StatePosition;
};

const isAsset = (symbol: string): symbol is Asset => Object.hasOwn(assets, symbol);
function bytes(raw: RawAccount, discriminator: Buffer) {
  const buffer = Buffer.from(raw.base64, 'base64');
  if (raw.owner !== PHOENIX_PROGRAM || raw.space !== buffer.length ||
      !buffer.subarray(0, 8).equals(discriminator)) throw new Error('Unsupported Phoenix account');
  return buffer;
}

export async function phoenixPlan(wallet: string, state: PhoenixTraderState): Promise<Plan[]> {
  if (state.authority !== wallet || state.traderPdaIndex !== 0 || !Array.isArray(state.snapshot?.subaccounts) ||
      !Number.isSafeInteger(state.slot) || state.snapshot.subaccounts.length > 128) throw new Error('Invalid Phoenix trader snapshot');
  const result = [];
  for (const sub of state.snapshot.subaccounts) {
    if (!Number.isInteger(sub.subaccountIndex) || sub.subaccountIndex < 0 || sub.subaccountIndex > 255) {
      throw new Error('Invalid Phoenix subaccount');
    }
    for (const position of sub.positions ?? []) {
      if (!isAsset(position.symbol) || !/^-?\d{1,19}$/.test(position.basePositionLots) || BigInt(position.basePositionLots) === 0n) continue;
      const [trader] = await getProgramDerivedAddress({
        programAddress: PHOENIX_PROGRAM, seeds: ['trader', encoder.encode(address(wallet)), Uint8Array.of(0, sub.subaccountIndex)],
      });
      const traderKey = encoder.encode(trader);
      const [conditional] = await getProgramDerivedAddress({ programAddress: PHOENIX_PROGRAM, seeds: ['conditional_orders', traderKey] });
      const assetId = Buffer.alloc(8);
      assetId.writeBigUInt64LE(BigInt(assets[position.symbol].id));
      const [legacy] = await getProgramDerivedAddress({ programAddress: PHOENIX_PROGRAM, seeds: ['stoploss', traderKey, assetId] });
      result.push({ trader, conditional, legacy, sub, position });
    }
  }
  if (new Set(result.map(row => row.trader + ':' + row.position.symbol)).size !== result.length) {
    throw new Error('Duplicate Phoenix positions');
  }
  return result;
}

type RawLeg = {
  trigger: bigint; execution: bigint; flags: number; sequence: number; greater: boolean;
  parent: bigint; parentPrice: bigint; max: bigint; fillable: bigint; filled: bigint; percent: number | null; placedSlot: number;
};

function conditionalLegs(account: RawAccount, trader: string, assetId: number): RawLeg[] {
  const b = bytes(account, conditionalTag);
  if (b.length < 96 || !b.subarray(8, 40).equals(Buffer.from(encoder.encode(address(trader)))) ||
      b[88] > b[89] || b.length !== 96 + b[89] * 112) throw new Error('Invalid Phoenix conditional collection');
  const legs: RawLeg[] = [];
  for (let row = 96; row < b.length; row += 112) {
    if (b.readUInt32LE(row + 56) !== assetId) continue;
    for (const offset of [64, 88]) {
      const flags = b[row + offset + 17];
      if (!(flags & 1)) continue;
      const greater = offset === 64;
      if (greater !== Boolean(flags & 2) || (flags & ~15) !== 0) throw new Error('Unknown Phoenix trigger flags');
      legs.push({
        trigger: b.readBigUInt64LE(row + offset), execution: b.readBigUInt64LE(row + offset + 8),
        sequence: b[row + offset + 16], flags, greater,
        parent: b.readBigUInt64LE(row + 16), parentPrice: b.readBigUInt64LE(row + 8),
        max: b.readBigUInt64LE(row + 24), fillable: b.readBigUInt64LE(row + 32), filled: b.readBigUInt64LE(row + 40),
        percent: b[row + 60] & 1 ? b[row + 61] : null, placedSlot: Number(b.readBigUInt64LE(row + 48)),
      });
    }
  }
  return legs;
}

function matchingTrigger(leg: RawLeg, venue: Trigger) {
  const t = venue.trigger;
  return venue.status === 'active' && t?.triggerPriceTicks === String(leg.trigger) &&
    t.executionPriceTicks === String(leg.execution) && t.side === ((leg.flags & 4) ? 'bid' : 'ask') &&
    t.kind === ((leg.flags & 8) ? 'limit' : 'ioc') &&
    t.usePercent === (leg.percent !== null) && t.percent === (leg.percent ?? 0) &&
    t.maxSizeLots === String(leg.max) && t.fillableSizeLots === String(leg.fillable) &&
    t.filledSizeLots === String(leg.filled) && (t.attachedOrderSequenceNumber ?? '0') === String(leg.parent);
}

export function normalizePhoenix(plan: Plan, wallet: string, accounts: Map<string, RawAccount | null>, independentDifferent = false): Inspection {
  const { position: api, sub, trader, conditional, legacy } = plan;
  const market = assets[api.symbol];
  const signed = BigInt(api.basePositionLots);
  const lots = signed < 0n ? -signed : signed;
  const units = 10n ** BigInt(market.decimals);
  const entry = parseUsd(api.entryPriceUsd);
  const notional = (lots * BigInt(entry ?? '0') / units).toString();
  if (entry === null || notional === '0') throw new Error('Invalid Phoenix entry basis');
  const side = signed < 0n ? 'short' : 'long';
  const position: Position = {
    id: trader + ':' + api.symbol, address: trader, wallet, pool: PHOENIX_PROGRAM, custody: market.market,
    collateralCustody: trader, asset: api.symbol, side, sizeUsd: notional, entryPriceUsd: entry,
    openedAt: 0, updatedAt: 0, phoenix: { lots: String(lots), decimals: market.decimals, subaccount: sub.subaccountIndex },
  };
  const orders: ExitOrder[] = [];
  let reconciled = !independentDifferent;
  try {
    const traderAccount = accounts.get(trader);
    if (!traderAccount) throw new Error('Missing Phoenix trader');
    const b = bytes(traderAccount, traderTag);
    if (b.length < 240 || !b.subarray(24, 56).equals(Buffer.from(encoder.encode(address(trader)))) ||
        !b.subarray(56, 88).equals(Buffer.from(encoder.encode(address(wallet)))) ||
        b[154] !== 0 || b[155] !== sub.subaccountIndex) throw new Error('Wrong Phoenix trader linkage');
    const capacity = Number(b.readBigUInt64LE(232));
    if (capacity > 128 || b.length !== 240 + capacity * 40) throw new Error('Unknown Phoenix position map');
    const matching = [];
    for (let i = 240; i < b.length; i += 40) {
      const size = b.readBigInt64LE(i + 8);
      if (size && Number(b.readBigUInt64LE(i) & 0xffff_ffffn) === market.id) matching.push({ size, sequence: b[i + 32] });
    }
    const actual = matching[0];
    if (matching.length !== 1 || actual.size !== signed || String(actual.sequence) !== api.positionSequenceNumber) {
      throw new Error('Phoenix position and venue snapshot differ');
    }
    const legacyAccount = accounts.get(legacy);
    const groups = (sub.triggers ?? []).filter(row => row.symbol === api.symbol);
    const group = groups[0];
    if (groups.length > 1 || group?.stopLossTriggers?.length || group?.takeProfitTriggers?.length) reconciled = false;
    if (legacyAccount) {
      const raw = bytes(legacyAccount, legacyTag);
      if (raw.length !== 328 || (raw[49] & 1) || (raw[129] & 1)) reconciled = false;
    }
    const raw = accounts.get(conditional);
    const legs = raw ? conditionalLegs(raw, trader, market.id) : [];
    const venueStops = group?.conditionalStopLossTriggers ?? [];
    const venueProfits = group?.conditionalTakeProfitTriggers ?? [];
    for (const [index, leg] of legs.entries()) {
      const direction = leg.greater ? 'above' : 'below';
      const stop = direction === (side === 'long' ? 'below' : 'above');
      const venueLeg = stop ? venueStops : venueProfits;
      const entirePosition = leg.percent === 100 && leg.parent === 0n && leg.parentPrice === 0n;
      const sizing = entirePosition ? 'entire' : leg.parent !== 0n || leg.parentPrice !== 0n ? 'linked' : leg.percent !== null ? 'percentage' : 'fixed';
      const known = leg.sequence === actual.sequence && Boolean(leg.flags & 4) === (side === 'short') &&
        venueLeg.filter(row => matchingTrigger(leg, row)).length === 1;
      if (!known || (stop && !entirePosition)) reconciled = false;
      orders.push({
        address: conditional, reference: conditional + ':' + index, position: trader, wallet, pool: PHOENIX_PROGRAM,
        custody: market.market, side, role: stop ? 'stop-loss' : 'take-profit', direction,
        triggerUsd: (leg.trigger * market.tick * units).toString(), executionPriceUsd: (leg.execution * market.tick * units).toString(),
        configuredUsd: entirePosition ? '0' : (leg.fillable * BigInt(entry) / units).toString(),
        entirePosition, phoenixSizing: sizing, triggerVerified: known && !independentDifferent, state: known && entirePosition ? 'pending' : 'uncertain',
        openedAt: 0, updatedAt: 0, placedSlot: leg.placedSlot,
        configuredLots: sizing === 'entire' ? String(lots) : sizing === 'fixed' ? String(leg.fillable) : undefined,
      });
    }
    if (legs.filter(leg => leg.greater === (side === 'short')).length !== venueStops.length ||
        legs.filter(leg => leg.greater !== (side === 'short')).length !== venueProfits.length) reconciled = false;
  } catch { reconciled = false; }
  return { position, orders, reconciled, coverage: evaluateCoverage(position, orders, reconciled), markPriceUsd: null };
}

export async function inspectPhoenix(wallet: string): Promise<WalletSnapshot> {
  const state = await jsonResponse(`${PHOENIX}/v1/trader/state/${wallet}?traderPdaIndex=0`) as PhoenixTraderState;
  const plan = await phoenixPlan(wallet, state);
  const keys = [...new Set(plan.flatMap(item => [item.trader, item.conditional, item.legacy]))];
  if (keys.length > 100) throw new Error('Phoenix lookup exceeds the account read limit');
  let provider = heliusProvider() ?? publicRpc;
  // Empty is a venue observation. An RPC-only empty claim cannot be made from no requested accounts.
  const empty = !keys.length;
  const read = async () => empty
    ? { slot: await rpcResult<number>(provider, 'getSlot', [{ commitment: 'finalized' }]), accounts: [] }
    : readKeys(provider, keys);
  let primary = await read().catch(() => null);
  if (!primary && provider !== publicRpc) { provider = publicRpc; primary = await read(); }
  if (!primary) throw new Error('Phoenix RPC unavailable');
  const secondary = independentProvider();
  const checked = !empty && keys.length <= (secondary.name === 'PublicNode' ? 10 : 100) && secondary.url !== provider.url
    ? await readKeys(secondary, keys, primary.slot).catch(() => null) : null;
  const equal = Boolean(checked?.accounts.every((account, i) => account?.base64 === primary.accounts[i]?.base64 &&
    account?.owner === primary.accounts[i]?.owner));
  const accountMap = new Map(keys.map((key, i) => [key, primary.accounts[i]]));
  const inspections = plan.map(item => normalizePhoenix(item, wallet, accountMap,
    Boolean(checked && !equal) || primary.slot + 80 < state.slot || state.slot + 80 < primary.slot));
  const unsupportedPositions = state.snapshot.subaccounts.flatMap(sub => sub.positions ?? [])
    .filter(position => position.basePositionLots !== '0' && !isAsset(position.symbol)).length;
  return {
    wallet, exchange: 'Phoenix', mode: 'live', slot: primary.slot, checkedAt: new Date().toISOString(),
    commitment: 'finalized', venueSlot: state.slot, inspections, unsupportedPositions,
    source: { chain: provider.name, venue: inspections.every(row => row.reconciled) ? 'matched' : 'partial',
      independent: checked ? equal ? 'matched' : 'different' : 'unavailable',
      independentProvider: secondary.name, independentSlot: checked?.slot ?? null, complete: !empty },
  };
}
