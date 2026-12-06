import type { RawAccount } from './decoder.ts';

export type Provider = { url: string; name: string };
export type AccountWire = { owner: string; executable: boolean; space?: number; data: [string, 'base64'] };

export const publicRpc: Provider = { url: 'https://api.mainnet-beta.solana.com', name: 'Solana public RPC' };

export function heliusProvider(): Provider | null {
  const url = process.env.HELIUS_RPC_URL?.trim() || (process.env.HELIUS_API_KEY?.trim()
    ? `https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(process.env.HELIUS_API_KEY.trim())}` : '');
  return url ? { url, name: 'Helius' } : null;
}

export function independentProvider(): Provider {
  const url = process.env.ORBITFLARE_RPC_URL?.trim();
  return url ? { url, name: 'OrbitFlare' } : { url: 'https://solana-rpc.publicnode.com', name: 'PublicNode' };
}

export async function jsonResponse(url: string, options?: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(6_000), cache: 'no-store' });
  if (!response.ok) throw new Error('Read provider unavailable');
  const body = response.body;
  if (!body) throw new Error('Read provider returned no body');
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let json = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 1_250_000) {
      await reader.cancel();
      throw new Error('Read provider response exceeded the wallet limit');
    }
    json += decoder.decode(value, { stream: true });
  }
  return JSON.parse(json + decoder.decode());
}

interface SlotResult<T> {
  context: { slot: number };
  value: T;
}

export async function rpc<T>(provider: Provider, method: string, params: unknown[]): Promise<SlotResult<T>> {
  const payload = await rpcResult<{ context: { slot: number }; value: T }>(provider, method, params);
  if (!payload || !Number.isSafeInteger(payload.context?.slot)) throw new Error('Solana RPC unavailable');
  return payload;
}

export async function rpcResult<T>(provider: Provider, method: string, params: unknown[]): Promise<T> {
  const payload = await jsonResponse(provider.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  }) as { result?: T; error?: unknown };
  if (!('result' in payload) || payload.error) throw new Error('Solana RPC unavailable');
  return payload.result as T;
}

export function readAccount(address: string, wire: AccountWire): RawAccount {
  if (wire.executable || wire.data?.[1] !== 'base64' || typeof wire.data[0] !== 'string') {
    throw new Error('Unsupported Solana account response');
  }
  return { address, owner: wire.owner, space: wire.space, base64: wire.data[0] };
}

export async function readKeys(provider: Provider, keys: string[], minContextSlot?: number) {
  const { context, value } = await rpc<(AccountWire | null)[]>(provider, 'getMultipleAccounts', [
    keys, { encoding: 'base64', commitment: 'finalized', minContextSlot },
  ]);
  if (!Array.isArray(value) || value.length !== keys.length) throw new Error('Incomplete keyed read');
  return { slot: context.slot, accounts: value.map((entry, index) => entry ? readAccount(keys[index], entry) : null) };
}
