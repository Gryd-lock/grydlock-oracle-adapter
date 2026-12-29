/* global console, URL */
import {
  Account,
  Contract,
  Networks,
  TransactionBuilder,
  rpc,
  scValToNative,
} from '@stellar/stellar-sdk';
import { readFileSync } from 'node:fs';
import { createSorobanOracle, GRYDLOCK_TESTNET } from 'grydlock-oracle-adapter';
import assert from 'node:assert/strict';

const record = JSON.parse(
  readFileSync(new URL('../contract/deployments/testnet.json', import.meta.url), 'utf8'),
);
assert.equal(record.contractId, GRYDLOCK_TESTNET.contractId);
const server = new rpc.Server(GRYDLOCK_TESTNET.rpcUrl);
assert.equal((await server.getNetwork()).passphrase, Networks.TESTNET);
const tx = new TransactionBuilder(
  new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0'),
  { fee: '100', networkPassphrase: Networks.TESTNET },
)
  .addOperation(new Contract(record.contractId).call('admin'))
  .setTimeout(30)
  .build();
const result = await server.simulateTransaction(tx);
assert.ok(result.result?.retval, 'Admin simulation failed');
assert.equal(scValToNative(result.result.retval), record.admin);
const oracle = createSorobanOracle({
  ...GRYDLOCK_TESTNET,
  environment: 'test',
  requestBudgetMs: 20000,
});
const entries = Object.entries(record.seeded);
assert.ok(entries.length > 0);
for (let i = 0; i < entries.length; i += 4) {
  await Promise.all(
    entries.slice(i, i + 4).map(async ([id, expected]) => {
      const actual = await oracle.getScoreDetailed(id);
      assert.equal(actual.score, expected, id);
      assert.equal(actual.interfaceVersion, record.interfaceVersion);
    }),
  );
}
console.log('Verified admin and', entries.length, 'scores on', record.contractId);
