import type { IncomingMessage, ServerResponse } from 'node:http';
import { inspectWallet } from '../src/server/snapshot.ts';
import { inspectPhoenix } from '../src/server/phoenix.ts';
import { validateAddress } from '../src/server/decoder.ts';
import type { WalletSnapshot } from '../src/snapshot.ts';

type Request = IncomingMessage & { body?: unknown };
const limits = new Map<string, { window: number; count: number }>();
const inFlight = new Map<string, Promise<WalletSnapshot>>();
const minute = 60_000;

function send(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 429 && { 'Retry-After': '60' }),
  });
  response.end(JSON.stringify(body));
}

function allowRequest(request: Request) {
  const forwarded = request.headers['x-vercel-forwarded-for'];
  const client = process.env.VERCEL && typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : request.socket.remoteAddress ?? 'unknown';
  const window = Math.floor(Date.now() / minute);
  for (const [key, state] of limits) {
    if (state.window !== window) limits.delete(key);
  }
  const existing = limits.get(client);
  if ((existing?.count ?? 0) >= 10 || (!existing && limits.size >= 500)) return false;
  limits.set(client, { window, count: (existing?.count ?? 0) + 1 });
  return true;
}

async function walletFrom(request: Request) {
  let body = request.body;
  if (body === undefined) {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bytes += buffer.length;
      if (bytes > 256) throw new Error('Invalid request body');
      chunks.push(buffer);
    }
    body = Buffer.concat(chunks).toString('utf8');
  }
  if (typeof body === 'string') body = JSON.parse(body);
  const wallet = (body as { wallet?: unknown } | null)?.wallet;
  if (typeof wallet !== 'string' || wallet.length > 64) throw new Error('Invalid wallet');
  const venue = (body as { venue?: unknown }).venue ?? 'Jupiter';
  if (venue !== 'Jupiter' && venue !== 'Phoenix') throw new Error('Unknown venue');
  return { wallet: validateAddress(wallet), venue };
}

export default async function handler(request: Request, response: ServerResponse) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    send(response, 405, { error: 'Use POST to inspect a public address.' });
    return;
  }
  if (!request.headers['content-type']?.startsWith('application/json') ||
      Number(request.headers['content-length'] ?? 0) > 256) {
    send(response, 400, { error: 'Enter a valid public Solana address.' });
    return;
  }
  let input: Awaited<ReturnType<typeof walletFrom>>;
  try {
    input = await walletFrom(request);
  } catch {
    send(response, 400, { error: 'Enter a valid public Solana address.' });
    return;
  }
  const key = input.venue + ':' + input.wallet;
  if (!allowRequest(request) || (!inFlight.has(key) && inFlight.size >= 8)) {
    send(response, 429, { error: 'The read limit was reached. Try again in about a minute.' });
    return;
  }
  const lookup = inFlight.get(key) ?? (input.venue === 'Phoenix' ? inspectPhoenix(input.wallet) : inspectWallet(input.wallet))
    .finally(() => inFlight.delete(key));
  inFlight.set(key, lookup);
  try {
    send(response, 200, await lookup);
  } catch {
    send(response, 503, { error: 'The Solana wallet snapshot is unavailable. Try refreshing in a moment.' });
  }
}
