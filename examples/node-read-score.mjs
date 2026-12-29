/* global process, console */
import { createSorobanOracle, GRYDLOCK_TESTNET, OracleError } from 'grydlock-oracle-adapter';

const oracle = createSorobanOracle({ ...GRYDLOCK_TESTNET, environment: 'development' });
try {
  const result = await oracle.getScoreDetailed(process.argv[2] ?? '');
  const { score, cacheStatus, ledgerSequence, contractId } = result;
  console.log({ score, cacheStatus, ledgerSequence, contractId });
} catch (error) {
  console.error(error instanceof OracleError ? error.code : 'Lookup failed');
  process.exitCode = 1;
}
