import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Keypair } from '@stellar/stellar-sdk';
import {
  GRYDLOCK_TESTNET,
  InvalidDestinationError,
  MalformedOracleResponseError,
  OracleTimeoutError,
  OracleUnavailableError,
  ScoreNotYetComputedError,
  SorobanOracle,
  UnrecognizedDestinationError,
  createSorobanOracle,
} from '../../src';
import { scores } from '../../src/fixtures/testkit';
import { createRiskOracleFixture } from './riskOracleFixture';
import { SorobanRpcServerHandle, startSorobanRpcServer } from './sorobanRpcHarness';

const TESTNET_PASSPHRASE = GRYDLOCK_TESTNET.networkPassphrase;
const CONTRACT_ID = GRYDLOCK_TESTNET.contractId;

function pickKnownDestination(): { destination: string; score: number } {
  const destination = Object.keys(scores)[0];
  if (destination === undefined) {
    throw new Error('the vendored testkit score fixture is empty');
  }
  return { destination, score: scores[destination] as number };
}

function makeUnknownDestination(): string {
  for (;;) {
    const candidate = Keypair.random().publicKey();
    if (!(candidate in scores)) return candidate;
  }
}

function createOracle(rpcUrl: string, requestBudgetMs = 5_000): SorobanOracle {
  return createSorobanOracle({
    environment: 'test',
    networkPassphrase: TESTNET_PASSPHRASE,
    rpcUrl,
    contractId: CONTRACT_ID,
    allowHttp: true,
    requestBudgetMs,
    finalityPolicy: { minConfirmations: 1, maxResultAgeMs: 60_000 },
  });
}

describe('SorobanOracle integration harness', () => {
  let server: SorobanRpcServerHandle;
  let oracle: SorobanOracle;
  let known: { destination: string; score: number };

  beforeAll(async () => {
    known = pickKnownDestination();
    server = await startSorobanRpcServer(createRiskOracleFixture(scores));
    oracle = createOracle(server.url);
  });

  afterAll(async () => {
    await server.close();
  });

  it('returns the fixture score for a known destination', async () => {
    const score = await oracle.getScore(known.destination);
    expect(score).toBe(known.score);
  });

  it('exercises the local RPC boundary for every fixture destination', async () => {
    for (const destination of Object.keys(scores)) {
      await expect(oracle.getScore(destination)).resolves.toBe(scores[destination]);
    }
  });

  it('returns live provenance metadata for a known destination', async () => {
    const before = Date.now();
    const result = await oracle.getScoreDetailed(known.destination);
    expect(result.score).toBe(known.score);
    expect(result.source).toBe('SorobanOracle');
    expect(result.cacheStatus).toBe('live');
    expect(result.networkPassphrase).toBe(TESTNET_PASSPHRASE);
    expect(result.contractId).toBe(CONTRACT_ID);
    expect(result.interfaceVersion).toBe(1);
    expect(result.ledgerSequence).toBe(100);
    expect(result.observedConfirmations).toBe(10);
    expect(result.timestamp).toBeGreaterThanOrEqual(before);
    expect(result.timestamp).toBeLessThanOrEqual(Date.now());
  });

  it('throws InvalidDestinationError for a malformed destination', async () => {
    await expect(oracle.getScore('not-a-destination')).rejects.toBeInstanceOf(
      InvalidDestinationError,
    );
  });

  it('throws InvalidDestinationError for a near-miss forged address', async () => {
    const tampered = known.destination.slice(0, -1) + 'O';
    await expect(oracle.getScore(tampered)).rejects.toBeInstanceOf(InvalidDestinationError);
  });

  it('throws UnrecognizedDestinationError for a valid but unknown destination', async () => {
    const unknown = makeUnknownDestination();
    await expect(oracle.getScore(unknown)).rejects.toBeInstanceOf(UnrecognizedDestinationError);
  });

  it('throws ScoreNotYetComputedError when the contract reports a pending score', async () => {
    server.behavior.pendingDestinations = new Set([known.destination]);
    try {
      await expect(oracle.getScore(known.destination)).rejects.toBeInstanceOf(
        ScoreNotYetComputedError,
      );
    } finally {
      server.behavior.pendingDestinations = undefined;
    }
  });

  it('throws OracleUnavailableError when get_score reverts during simulation', async () => {
    server.behavior.revertDestinations = new Set([known.destination]);
    try {
      await expect(oracle.getScore(known.destination)).rejects.toBeInstanceOf(
        OracleUnavailableError,
      );
    } finally {
      server.behavior.revertDestinations = undefined;
    }
  });

  it('throws MalformedOracleResponseError for a malformed return value', async () => {
    server.behavior.malformedDestinations = new Set([known.destination]);
    try {
      await expect(oracle.getScore(known.destination)).rejects.toBeInstanceOf(
        MalformedOracleResponseError,
      );
    } finally {
      server.behavior.malformedDestinations = undefined;
    }
  });

  it('throws OracleUnavailableError when the RPC endpoint is unreachable', async () => {
    const dead = await startSorobanRpcServer(createRiskOracleFixture(scores));
    const url = dead.url;
    await dead.close();

    const orphan = createOracle(url, 1_500);
    await expect(orphan.getScore(known.destination)).rejects.toBeInstanceOf(OracleUnavailableError);
  });

  it('throws OracleUnavailableError when the RPC responds with a 5xx', async () => {
    server.behavior.httpStatus = 500;
    try {
      await expect(oracle.getScore(known.destination)).rejects.toBeInstanceOf(
        OracleUnavailableError,
      );
    } finally {
      server.behavior.httpStatus = undefined;
    }
  });

  it('throws OracleTimeoutError when the RPC is too slow', async () => {
    server.behavior.delayMs = 300;
    const slow = createOracle(server.url, 50);
    try {
      await expect(slow.getScore(known.destination)).rejects.toBeInstanceOf(OracleTimeoutError);
    } finally {
      server.behavior.delayMs = undefined;
    }
  });
});
