import { createServer } from 'node:net';
import { createServer as createHttpServer } from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  InvalidDestinationError,
  MalformedOracleResponseError,
  OracleUnavailableError,
  UnrecognizedDestinationError,
  createSorobanOracle,
} from '../../src';
import scoresFixture from '../../src/fixtures/testkit/scores.json';

/**
 * Integration suite for the real local Soroban RPC boundary. It is excluded
 * from `npm test` and must be run through `npm run test:integration:local`
 * (or `npm run test:integration` against an externally managed local stack
 * with SOROBAN_LOCAL_* env vars set — see scripts/soroban-local.mjs).
 */
const rpcUrl = process.env.SOROBAN_LOCAL_RPC_URL;
const contractId = process.env.SOROBAN_LOCAL_CONTRACT_ID;
const malformedContractId = process.env.SOROBAN_LOCAL_MALFORMED_CONTRACT_ID;
const networkPassphrase =
  process.env.SOROBAN_LOCAL_NETWORK_PASSPHRASE ?? 'Standalone Network ; February 2017';

if (!rpcUrl || !contractId || !malformedContractId) {
  throw new Error(
    'Local Soroban integration environment is not configured. Run ' +
      '`npm run test:integration:local`, or set SOROBAN_LOCAL_RPC_URL, ' +
      'SOROBAN_LOCAL_CONTRACT_ID and SOROBAN_LOCAL_MALFORMED_CONTRACT_ID.',
  );
}

const scores = scoresFixture as Record<string, number>;
const seededAccount = Object.keys(scores).find((key) => key.startsWith('G'))!;
const seededAsset = Object.keys(scores).find((key) => key.includes(':'))!;
// A syntactically valid account that the vendored scores never seed.
const UNSEEDED_ACCOUNT = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H';

/**
 * minConfirmations is 0 here because the local network closes a ledger every
 * second and a freshly seeded entry can be read back from the same ledger it
 * was written in. Finality thresholds are covered by the fast unit suite.
 */
function localOracle(
  overrides: { contractId?: string; rpcUrl?: string; requestBudgetMs?: number } = {},
) {
  return createSorobanOracle({
    environment: 'test',
    networkPassphrase,
    rpcUrl: overrides.rpcUrl ?? rpcUrl!,
    contractId: overrides.contractId ?? contractId!,
    allowHttp: true,
    requestBudgetMs: overrides.requestBudgetMs ?? 15_000,
    finalityPolicy: { minConfirmations: 0, maxResultAgeMs: 7 * 24 * 60 * 60 * 1000 },
  });
}

async function closedLocalPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

describe('local Soroban integration (real RPC + reference contract)', () => {
  it('reads a seeded account score with full provenance', async () => {
    const result = await localOracle().getScoreDetailed(seededAccount);

    expect(result.score).toBe(scores[seededAccount]);
    expect(result.source).toBe('SorobanOracle');
    expect(result.contractId).toBe(contractId);
    expect(result.networkPassphrase).toBe(networkPassphrase);
    expect(result.interfaceVersion).toBe(1);
    expect(result.ledgerSequence).toBeGreaterThan(0);
    expect(result.ledgerCloseTimeUnixMs).toBeGreaterThan(0);
    expect(result.cacheStatus).toBe('live');
  });

  it('reads a seeded SEP-11 asset score', async () => {
    await expect(localOracle().getScore(seededAsset)).resolves.toBe(scores[seededAsset]);
  });

  it('rejects an invalid destination before making an RPC call', async () => {
    const oracle = localOracle();
    await expect(oracle.getScore('not-a-stellar-address')).rejects.toBeInstanceOf(
      InvalidDestinationError,
    );
    await expect(
      oracle.getScore('SC5O7VZUXDJ6JBDSZ74DSERXL7W3Y5LTOAMRF7RQRL3TAGAPS7LUVG3L'),
    ).rejects.toBeInstanceOf(InvalidDestinationError);
  });

  it('reports an unseeded destination as unrecognized, not as a number', async () => {
    await expect(localOracle().getScore(UNSEEDED_ACCOUNT)).rejects.toBeInstanceOf(
      UnrecognizedDestinationError,
    );
  });

  it('rejects a malformed get_score return value from a real contract', async () => {
    await expect(
      localOracle({ contractId: malformedContractId }).getScore(UNSEEDED_ACCOUNT),
    ).rejects.toBeInstanceOf(MalformedOracleResponseError);
  });

  it('surfaces an unreachable local RPC as OracleUnavailableError', async () => {
    const port = await closedLocalPort();
    await expect(
      localOracle({ rpcUrl: `http://127.0.0.1:${port}/rpc`, requestBudgetMs: 5_000 }).getScore(
        seededAccount,
      ),
    ).rejects.toBeInstanceOf(OracleUnavailableError);
  });

  it('surfaces an RPC HTTP failure as OracleUnavailableError', async () => {
    const server = createHttpServer((_request, response) => {
      response.writeHead(503, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ error: 'local rpc unavailable' }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    try {
      await expect(
        localOracle({ rpcUrl: `http://127.0.0.1:${port}/rpc`, requestBudgetMs: 5_000 }).getScore(
          seededAccount,
        ),
      ).rejects.toBeInstanceOf(OracleUnavailableError);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
