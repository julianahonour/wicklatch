import { isDeepStrictEqual } from 'node:util';
import markets from '../evidence/jupiter-markets.json' with { type: 'json' };
import phoenix from '../evidence/phoenix-mainnet.json' with { type: 'json' };
import { heliusProvider, readKeys, rpcResult } from '../src/server/read.ts';

const publicNode = { name: 'PublicNode', url: 'https://solana-rpc.publicnode.com' };
const helius = heliusProvider();
const custodies = markets.custodies;
const { signature, slot, blockTime, logs } = phoenix.placement;
type Transaction = {
  slot: number;
  blockTime: number;
  meta: { err: unknown; logMessages: string[]; loadedAddresses: unknown };
  transaction: { signatures: string[]; message: unknown };
};

if (!helius) {
  console.error('Helius not provisioned. Set HELIUS_API_KEY or HELIUS_RPC_URL in the local server environment.');
  process.exitCode = 1;
} else {
  const keys = custodies.map(row => row.address);
  const tx = { commitment: 'finalized', encoding: 'json', maxSupportedTransactionVersion: 0 };
  const [accountA, accountB, transactionA, transactionB] = await Promise.allSettled([
    readKeys(helius, keys),
    readKeys(publicNode, keys),
    rpcResult<Transaction>(helius, 'getTransaction', [signature, tx]),
    rpcResult<Transaction>(publicNode, 'getTransaction', [signature, tx]),
  ]);
  const a = accountA.status === 'fulfilled' ? accountA.value : null;
  const b = accountB.status === 'fulfilled' ? accountB.value : null;
  const custody = custodies.map((expected, index) => {
    const left = a?.accounts[index];
    const right = b?.accounts[index];
    const prefix = Buffer.from(expected.prefixBase64, 'base64');
    const agreesWithCapture = (row: typeof left) => row?.owner === expected.owner &&
      Buffer.from(row.base64, 'base64').subarray(0, prefix.length).equals(prefix);
    return {
      address: expected.address,
      ownerAndLayoutMatch: Boolean(agreesWithCapture(left) && agreesWithCapture(right)),
      fullBytesMatch: Boolean(left && right && left.base64 === right.base64),
    };
  });
  const txA = transactionA.status === 'fulfilled' ? transactionA.value : null;
  const txB = transactionB.status === 'fulfilled' ? transactionB.value : null;
  const transactionMatch = Boolean(txA && txB && txA.slot === slot && txB.slot === slot &&
    txA.blockTime === blockTime && txB.blockTime === blockTime &&
    txA.meta?.err === null && txB.meta?.err === null &&
    txA.transaction?.signatures?.[0] === signature && isDeepStrictEqual(txA.transaction, txB.transaction) &&
    isDeepStrictEqual(txA.meta.loadedAddresses, txB.meta.loadedAddresses) &&
    logs.every(log => txA.meta.logMessages?.includes(log) && txB.meta.logMessages?.includes(log)));
  const accountMatch = custody.every(row => row.ownerAndLayoutMatch);
  console.log(JSON.stringify({
    checkedAt: new Date().toISOString(),
    commitment: 'finalized',
    heliusSlot: a?.slot ?? null,
    publicNodeSlot: b?.slot ?? null,
    accountMatch,
    custody,
    transaction: { signature, heliusSlot: txA?.slot ?? null, publicNodeSlot: txB?.slot ?? null, match: transactionMatch },
  }, null, 2));
  if (!accountMatch || !transactionMatch) process.exitCode = 1;
}
