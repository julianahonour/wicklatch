import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import handleInspect from '../api/inspect.ts';

const publicWallet = '3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ';

async function invoke(method: string, wallet: unknown, client = '127.0.0.10') {
  const socket = new Socket();
  Object.defineProperty(socket, 'remoteAddress', { value: client });
  const req = Object.assign(new IncomingMessage(socket), {
    method, headers: { 'content-type': 'application/json' }, body: { wallet },
  });
  const res = new ServerResponse(req);
  let response: { status?: number; body?: { error: string }; headers?: object } = {};
  res.writeHead = ((status: number, headers: object) => {
    response = { ...response, status, headers };
    return res;
  }) as typeof res.writeHead;
  res.end = ((body: string) => {
    response.body = JSON.parse(body);
    return res;
  }) as typeof res.end;
  await handleInspect(req, res);
  return response;
}

test('API rejects unsupported methods and invalid public addresses before provider access', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  assert.equal((await invoke('GET', publicWallet)).status, 405);
  assert.equal((await invoke('POST', 'invalid')).status, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('API fails honestly on provider outage and applies a bounded read limit', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  for (let index = 0; index < 10; index++) {
    const outage = await invoke('POST', publicWallet);
    assert.equal(outage.status, 503);
    assert.match(outage.body?.error ?? '', /unavailable/);
  }
  const before = fetchMock.mock.callCount();
  const limited = await invoke('POST', publicWallet);
  assert.equal(limited.status, 429);
  assert.equal((limited.headers as Record<string, string>)['Retry-After'], '60');
  assert.equal(fetchMock.mock.callCount(), before);
  assert.equal((await invoke('POST', publicWallet, '127.0.0.11')).status, 503);
});
