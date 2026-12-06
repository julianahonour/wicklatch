import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import proof from '../evidence/phoenix-mainnet.json' with { type: 'json' };
import { decodeCandles, phoenixQuote } from '../src/server/market.ts';
import { decodeFills } from '../src/market.ts';
import { normalizePhoenix, phoenixPlan } from '../src/server/phoenix.ts';
import type { PhoenixTraderState } from '../src/server/phoenix.ts';

test('Phoenix finalized replay reconciles both live-observed entire-position stops', async () => {
  const wallet = proof.venue.authority;
  const plan = await phoenixPlan(wallet, proof.venue as PhoenixTraderState);
  const accounts = new Map(proof.accounts.map(row => {
    if (!row.base64 || !row.owner || !row.space) return [row.address, null] as const;
    const expected = createHash('sha256').update(Buffer.from(row.base64, 'base64')).digest('hex');
    assert.equal(row.primarySha256, expected);
    assert.equal(row.independentSha256, expected);
    return [row.address, { address: row.address, owner: row.owner, base64: row.base64, space: row.space }] as const;
  }));
  assert.deepEqual(plan.map(item => item.trader), [proof.accounts[0].address, proof.accounts[3].address]);
  const [btc, sol] = plan.map(item => normalizePhoenix(item, wallet, accounts));
  assert.deepEqual([btc, sol].map(row => [row.position.asset, row.position.phoenix?.lots, row.position.sizeUsd, row.coverage.basisPoints, row.orders[0].triggerUsd]), [
    ['BTC', '433', '1984006000', 10_000, '46342000000'],
    ['SOL', '1260', '764946000', 10_000, '61170000'],
  ]);
  assert.equal(sol.orders[0].placedSlot, proof.placement.slot);
  assert.ok(proof.placement.accounts.includes(sol.orders[0].address));
  assert.equal(normalizePhoenix(plan[0], wallet, accounts, true).coverage.state, 'unknown');
  accounts.delete(proof.accounts[0].address);
  assert.equal(normalizePhoenix(plan[0], wallet, accounts).coverage.state, 'unknown');
});

test('market normalizers distinguish mark, oracle, funding and execution', () => {
  const at = Date.now() - 1000;
  const quote = phoenixQuote({ symbol: 'SOL', timestamp_ms: String(at), mark_price: 110, oracle_price: 109, prev_day_mark_price: 100, eight_hour_funding_rate: 0.00012 }, 'SOL');
  assert.equal(quote?.price, 110);
  assert.equal(quote?.oracle, 109);
  assert.equal(quote?.funding, 0.012);
  assert.equal(phoenixQuote({ symbol: 'BTC', timestamp_ms: String(at), mark_price: 93 }, 'SOL'), null);
  const candle = { time: at, open: 10, high: 12, low: 8, close: 11, isFinal: true };
  assert.deepEqual(decodeCandles({ symbol: 'SOL', timeframe: '1m', bars: [candle, { ...candle, time: at + 1, isFinal: false }] }, 'SOL', '1m'),
    [{ at, open: 10, high: 12, low: 8, close: 11 }]);
  const fill = { marketSymbol: 'SOL', baseQty: '-0.06', price: '56.73', timestamp: new Date(at).toISOString(), transactionSignature: proof.placement.signature };
  assert.equal(decodeFills([fill], 'SOL')[0].size, 0.06);
  assert.deepEqual(decodeFills([{ ...fill, transactionSignature: 'invalid' }], 'SOL'), []);
});
