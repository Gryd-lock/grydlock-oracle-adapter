import { nativeToScVal, scValToNative, xdr } from '@stellar/stellar-sdk';

/**
 * The read-only `get_score` surface of the risk-oracle Soroban contract, as
 * seen from this adapter. A `number | undefined` return mirrors the
 * contract's `Scored(u32)` / `Unscored` outcomes.
 */
export interface RiskOracleFixtureContract {
  /**
   * @param destination The canonical destination passed to `get_score`.
   * @returns The fixture score (0-100), or `undefined` when the contract has
   * no score for the destination.
   */
  getScore(destination: string): number | undefined;
}

/**
 * A representative risk-oracle contract fixture backed by the vendored
 * `grydlock-testkit` scores. The real contract implements
 * `get_score(Target) -> (Score, LedgerStamp, u32)` (see contract/README.md).
 */
export function createRiskOracleFixture(
  scores: Readonly<Record<string, number>>,
): RiskOracleFixtureContract {
  return {
    getScore(destination) {
      return scores[destination];
    },
  };
}

/**
 * Pulls the invoked function name and its native arguments out of a base-64
 * transaction envelope, mirroring what a Soroban RPC node does before
 * executing a simulated `InvokeHostFunctionOp`.
 */
export function extractInvocation(txXdr: string): { functionName: string; args: unknown[] } {
  const envelope = xdr.TransactionEnvelope.fromXDR(txXdr, 'base64');
  const operation = envelope.value().tx().operations()[0];
  const hostFunction = operation.body().value().hostFunction();

  if (hostFunction.switch().name !== 'hostFunctionTypeInvokeContract') {
    throw new Error(`Expected an invoke-contract host function, got ${hostFunction.switch().name}`);
  }

  const invocation = hostFunction.value();
  return {
    functionName: invocation.functionName().toString(),
    args: invocation.args().map((scVal) => scValToNative(scVal)),
  };
}

export interface EncodeReturnValueOptions {
  /** Ledger sequence the result is stamped with. */
  sequence?: number;
  /** Ledger close time, in unix seconds. */
  timestampSecs?: number;
  /** Contract interface version included in the response tuple. */
  version?: number;
  /** Return `Score::Pending` instead of a scored/unscored outcome. */
  pending?: boolean;
}

/**
 * Encodes a `get_score` return value as base-64 XDR, the form Soroban RPC
 * places in `result.results[0].xdr`. The tuple is
 * `(Score, LedgerStamp, u32 interface_version)`.
 */
export function encodeReturnValue(
  score: number | undefined,
  options: EncodeReturnValueOptions = {},
): string {
  const scoreVariant = options.pending
    ? xdr.ScVal.scvVec([xdr.ScVal.scvSymbol('Pending')])
    : score === undefined
      ? xdr.ScVal.scvVec([xdr.ScVal.scvSymbol('Unscored')])
      : xdr.ScVal.scvVec([xdr.ScVal.scvSymbol('Scored'), xdr.ScVal.scvU32(score)]);

  const stamp = nativeToScVal(
    {
      sequence: options.sequence ?? 100,
      timestamp: BigInt(options.timestampSecs ?? Math.floor(Date.now() / 1000)),
    },
    { type: { sequence: ['symbol', 'u32'], timestamp: ['symbol', 'u64'] } },
  );

  return xdr.ScVal.scvVec([scoreVariant, stamp, xdr.ScVal.scvU32(options.version ?? 1)]).toXDR(
    'base64',
  );
}
