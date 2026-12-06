import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Asset } from '../src/coverage.ts';
import type { MarketRange } from '../src/market.ts';
import { marketAssets, marketRanges } from '../src/market.ts';
import { getMarketData } from '../src/server/market.ts';

export default async function market(request: IncomingMessage, response: ServerResponse) {
  response.setHeader('Content-Type', 'application/json');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.writeHead(405).end(JSON.stringify({ error: 'Use GET.' }));
    return;
  }
  const query = new URL(request.url ?? '/', 'http://localhost').searchParams;
  const venue = query.get('venue');
  const asset = query.get('asset') as Asset;
  const range = query.get('range') as MarketRange;
  if ((venue !== 'Phoenix' && venue !== 'Jupiter') || !marketAssets.includes(asset) || !Object.hasOwn(marketRanges, range)) {
    response.writeHead(400).end(JSON.stringify({ error: 'Choose a supported venue, market and range.' }));
    return;
  }
  // No wallet input. Query combinations are restricted and safe to cache.
  const data = await getMarketData(venue, asset, range, query.get('detail') === 'quotes');
  response.setHeader('Cache-Control', 'public, max-age=10, s-maxage=20');
  response.writeHead(200).end(JSON.stringify(data));
}
