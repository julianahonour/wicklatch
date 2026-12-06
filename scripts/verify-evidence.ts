import assert from 'node:assert/strict';
import capture from '../evidence/jupiter-mainnet.json' with { type: 'json' };
import { loadRecorded, RECORDED_POSITION } from '../src/server/recorded.ts';

const recorded = loadRecorded();
const primary = recorded.snapshots.find(snapshot => snapshot.wallet === recorded.primary)?.inspections[0];
assert(primary);
assert.equal(primary.position.address, RECORDED_POSITION);
assert.equal(primary.position.sizeUsd, '318810810');
assert.equal(primary.coverage.coveredUsd, '297490000');
assert.equal(primary.coverage.remainingUsd, '21320810');
const created = capture.history[1].events.find(({ fields }) => 'positionRequestKey' in fields && fields.positionRequestKey === primary.orders[0].address);
const decrease = capture.history[2].events[0].fields;
const increase = capture.history[3].events[0].fields;
assert.equal(created?.fields.sizeUsdDelta, primary.orders[0].configuredUsd);
assert('positionSizeUsd' in decrease && 'positionSizeUsd' in increase);
assert.equal(BigInt(decrease.positionSizeUsd) + BigInt(increase.sizeUsdDelta), BigInt(increase.positionSizeUsd));
assert.equal(capture.history[2].stopInTransactionKeys, false);
assert.equal(capture.history[3].stopInTransactionKeys, false);
for (const sample of recorded.snapshots) {
  const { position, coverage } = sample.inspections[0];
  console.log(JSON.stringify({ slot: sample.slot, account: position.address, sizeUsd: position.sizeUsd, ...coverage }));
}
