import { heliusProvider, readKeys, rpcResult } from '../src/server/read.ts';

const position = 'CQRJWEX5FHoyv6WLX7KnWduD9NSWjTsVjXN8ywaT25zV';
const custody = '7xS2gz2bTp3fwCC7knJvUWTEU9Tycczu6VhJYKgi1wdz';
const signature = '5SSdqWRKrReVQvWD9UFKpJtC6BtWiwYW1tTNCjpfC3srmjZzgsjKhQmQS8BjhB3HbYepWbPNrEmt7xknv21LxbWn';
const publicNode = { name: 'PublicNode', url: 'https://solana-rpc.publicnode.com' };
const helius = heliusProvider();

if (!helius) {
  console.log('Helius not provisioned. Set HELIUS_API_KEY or HELIUS_RPC_URL in the local server environment.');
  process.exitCode = 1;
} else {
  const tx = { commitment: 'finalized', encoding: 'json', maxSupportedTransactionVersion: 0 };
  type Transaction = { slot: number; meta: { err: unknown }; transaction: { signatures: string[] } };
  try {
    const [a, b, txA, txB] = await Promise.all([
      readKeys(helius, [custody, position]), readKeys(publicNode, [custody, position]),
      rpcResult<Transaction>(helius, 'getTransaction', [signature, tx]),
      rpcResult<Transaction>(publicNode, 'getTransaction', [signature, tx]),
    ]);
    const accountMatch = a.accounts.every((row, i) => row?.owner === b.accounts[i]?.owner && row?.base64 === b.accounts[i]?.base64);
    const transactionMatch = txA?.slot === 478187663 && txB?.slot === txA.slot &&
      txA.meta?.err === null && txB.meta?.err === null &&
      txA.transaction.signatures[0] === signature && txB.transaction.signatures[0] === signature;
    console.log(JSON.stringify({ heliusSlot: a.slot, publicNodeSlot: b.slot, accountsPresent: a.accounts.filter(Boolean).length,
      accountMatch, transactionSlot: txA?.slot, transactionMatch }));
    if (!a.accounts[0] || !accountMatch || !transactionMatch) process.exitCode = 1;
  } catch {
    console.error('Provider comparison failed. Check server credentials and provider availability.');
    process.exitCode = 1;
  }
}
