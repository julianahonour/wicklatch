import { evaluateCoverage } from '../coverage.ts';
import type { ExitOrder, Position } from '../coverage.ts';
import type { WalletSnapshot } from '../snapshot.ts';
import { asExitOrder, decodeAccount, JLP_POOL, MARKETS, PROGRAM, validateAddress } from './decoder.ts';
import type { DecodedAccount, RawAccount } from './decoder.ts';

const VENUE = 'https://perps-api.jup.ag/v2/positions';

import { heliusProvider, independentProvider, jsonResponse, publicRpc, readAccount, readKeys, rpc } from './read.ts';
import type { AccountWire, Provider } from './read.ts';

interface VenueOrder {
  positionRequestPubkey: string;
  requestType: 'sl' | 'tp';
  desiredMint: string;
  entirePosition: boolean;
  sizeUsd: string;
  triggerPriceUsd: string;
}

export interface VenuePosition {
  positionPubkey: string;
  asset: string;
  assetMint: string;
  side: string;
  sizeUsd: string;
  markPriceUsd?: string;
  tpslRequests: VenueOrder[];
}

interface SnapshotInput {
  wallet: string;
  accounts: RawAccount[];
  venue: VenuePosition[] | null;
  complete: boolean;
  slot: number;
  checkedAt: string;
  chain: string;
  independent: WalletSnapshot['source']['independent'];
  independentSlot: number | null;
  independentProvider?: string;
  mode: WalletSnapshot['mode'];
}

export function normalizeSnapshot(input: SnapshotInput): WalletSnapshot {
  let complete = input.complete;
  const decoded: DecodedAccount[] = [];
  const unique = new Set<string>();
  for (const account of input.accounts) {
    try {
      if (unique.has(account.address)) throw new Error('Duplicate account');
      unique.add(account.address);
      const item = decodeAccount(account);
      if (item.value.wallet !== input.wallet) throw new Error('Wallet mismatch');
      decoded.push(item);
    } catch {
      complete = false;
    }
  }
  const requests = decoded.filter(item => item.kind === 'request').map(item => item.value);
  const open = decoded.filter(item => item.kind === 'position').map(item => item.value).filter(position => position.sizeUsd !== '0');
  const inspections = open.flatMap(raw => {
    const market = MARKETS[raw.custody];
    if (!market || raw.pool !== JLP_POOL || !raw.side) return [];
    const position: Position = { ...raw, side: raw.side, asset: market.asset };
    const responses = input.venue?.filter(row => row.positionPubkey === position.address) ?? [];
    const reported = responses[0];
    const reportedOrders = reported?.tpslRequests;
    let reconciled = complete && responses.length === 1 && reported.asset === market.asset &&
      reported.assetMint === market.mint && reported.side === position.side &&
      reported.sizeUsd === position.sizeUsd && Array.isArray(reportedOrders);
    const orders: ExitOrder[] = [];
    for (const request of requests.filter(item => item.position === position.address)) {
      try {
        const order = asExitOrder(request, position);
        if (!order) continue;
        if (order.state === 'executed') continue;
        const matches = reportedOrders?.filter(order => order.positionRequestPubkey === request.address) ?? [];
        const venueOrder = matches[0];
        const expectedSize = order.entirePosition ? position.sizeUsd : order.configuredUsd;
        if (matches.length !== 1 || order.wallet !== position.wallet || order.pool !== position.pool ||
            order.custody !== position.custody || order.side !== position.side ||
            venueOrder.requestType !== (order.role === 'stop-loss' ? 'sl' : 'tp') ||
            venueOrder.desiredMint !== request.mint || venueOrder.entirePosition !== order.entirePosition ||
            venueOrder.triggerPriceUsd !== order.triggerUsd || venueOrder.sizeUsd !== expectedSize) {
          order.state = 'uncertain';
          reconciled = false;
        }
        orders.push(order);
      } catch {
        reconciled = false;
      }
    }
    if (reportedOrders && orders.length !== reportedOrders.length) reconciled = false;
    orders.sort((a, b) => a.role.localeCompare(b.role) || a.address.localeCompare(b.address));
    const mark = reported?.markPriceUsd;
    const markPriceUsd = reconciled && typeof mark === 'string' && /^[1-9][0-9]{0,19}$/.test(mark) ? mark : null;
    return [{ position, orders, reconciled, coverage: evaluateCoverage(position, orders, reconciled), markPriceUsd }];
  });
  const relevant = input.venue?.filter(row => Object.values(MARKETS).some(market => market.mint === row.assetMint)) ?? [];
  const venueMatched = complete && inspections.every(entry => entry.reconciled) &&
    relevant.every(row => inspections.some(entry => entry.position.address === row.positionPubkey));
  return {
    wallet: input.wallet, mode: input.mode, slot: input.slot, checkedAt: input.checkedAt, commitment: 'finalized',
    source: {
      chain: input.chain,
      venue: input.venue === null ? 'unavailable' : venueMatched ? 'matched' : 'partial',
      independent: input.independent,
      independentSlot: input.independentSlot,
      independentProvider: input.independentProvider,
      complete,
    },
    inspections: inspections.sort((a, b) => a.position.asset.localeCompare(b.position.asset) || a.position.side.localeCompare(b.position.side)),
    unsupportedPositions: open.length - inspections.length,
  };
}

async function readVenue(wallet: string) {
  const result = await jsonResponse(`${VENUE}?walletAddress=${wallet}`) as { dataList?: VenuePosition[]; count?: number };
  if (!Array.isArray(result.dataList) || result.dataList.length > 100 ||
      result.count !== result.dataList.length ||
      result.dataList.some(row => !row || !Array.isArray(row.tpslRequests) ||
        row.tpslRequests.some(order => !order || typeof order.positionRequestPubkey !== 'string'))) {
    throw new Error('Unrecognized Jupiter read response');
  }
  return result.dataList;
}

async function scanWallet(wallet: string, provider: Provider) {
  const { context, value } = await rpc<{ pubkey: string; account: AccountWire }[]>(provider, 'getProgramAccounts', [
    PROGRAM, { encoding: 'base64', commitment: 'finalized', withContext: true, filters: [{ memcmp: { offset: 8, bytes: wallet } }] },
  ]);
  if (!Array.isArray(value) || value.length > 200) throw new Error('Wallet account scan exceeds supported scope');
  return { slot: context.slot, accounts: value.map(row => readAccount(row.pubkey, row.account)) };
}

export async function inspectWallet(input: string): Promise<WalletSnapshot> {
  const wallet = validateAddress(input);
  let primary = heliusProvider() ?? publicRpc;
  const venuePromise = readVenue(wallet).catch(() => null);
  let scan = await scanWallet(wallet, primary).catch(() => null);
  if (!scan && primary !== publicRpc) {
    primary = publicRpc;
    scan = await scanWallet(wallet, primary).catch(() => null);
  }

  const venue = await venuePromise;
  const complete = scan !== null;
  if (!scan) {
    const keys = [...new Set(venue?.flatMap(row => [row.positionPubkey, ...row.tpslRequests.map(order => order.positionRequestPubkey)]) ?? [])];
    if (!keys.length || keys.length > 100) throw new Error('Complete Solana wallet read unavailable');
    const keyed = await readKeys(primary, keys.map(key => validateAddress(key)));
    scan = { slot: keyed.slot, accounts: keyed.accounts.filter(entry => entry !== null) };
  }

  const keys = scan.accounts.map(account => account.address);
  const secondary = independentProvider();
  const secondaryLimit = secondary.name === 'PublicNode' ? 10 : 100;
  const independent = keys.length > 0 && keys.length <= secondaryLimit && secondary.url !== primary.url
    ? await readKeys(secondary, keys, scan.slot).catch(() => null)
    : null;
  const matched = independent?.accounts.every((other, index) =>
    other?.owner === scan.accounts[index].owner && other.base64 === scan.accounts[index].base64);
  let result = normalizeSnapshot({
    wallet, accounts: scan.accounts, venue, complete, slot: scan.slot, checkedAt: new Date().toISOString(),
    chain: primary.name, independent: independent ? matched ? 'matched' : 'different' : 'unavailable',
    independentSlot: independent?.slot ?? null, independentProvider: secondary.name, mode: 'live',
  });
  if (independent && !matched) {
    result = {
      ...result,
      inspections: result.inspections.map(entry => ({
        ...entry, reconciled: false, markPriceUsd: null, coverage: evaluateCoverage(entry.position, entry.orders, false),
      })),
    };
  }
  return result;
}
