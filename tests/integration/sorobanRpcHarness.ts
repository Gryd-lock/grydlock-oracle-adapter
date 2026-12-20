import http, { type Server } from 'node:http';
import { nativeToScVal } from '@stellar/stellar-sdk';
import { RiskOracleFixtureContract, encodeReturnValue, extractInvocation } from './riskOracleFixture';

/**
 * Per-server behavior knobs used to drive the failure-mode tests. Each knob
 * mirrors a real Soroban RPC failure the adapter must survive.
 */
export interface SorobanRpcServerBehavior {
  /**
   * Destinations for which `get_score` should succeed but return a malformed
   * (not a `(Score, LedgerStamp, u32)` tuple) return value.
   */
  malformedDestinations?: ReadonlySet<string>;
  /**
   * Destinations for which `get_score` should simulate a contract revert,
   * overriding any fixture score.
   */
  revertDestinations?: ReadonlySet<string>;
  /**
   * Destinations for which `get_score` should return `Score::Pending`,
   * overriding any fixture score.
   */
  pendingDestinations?: ReadonlySet<string>;
  /** Delay every `simulateTransaction` response by this many milliseconds. */
  delayMs?: number;
  /** When set, `simulateTransaction` responds with this HTTP status. */
  httpStatus?: number;
}

export interface SorobanRpcServerHandle {
  /** The `http://127.0.0.1:<port>` base URL the oracle should target. */
  url: string;
  /** Mutable behavior knobs; tests set fields between calls. */
  behavior: SorobanRpcServerBehavior;
  /** Total number of JSON-RPC requests received so far. */
  getRequestCount(): number;
  /** Stops the HTTP server and waits for the port to be released. */
  close(): Promise<void>;
}

const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';
const LEDGER_ID = '0'.repeat(64);
const RESULT_LEDGER_SEQUENCE = 100;
const LATEST_LEDGER_SEQUENCE = 110;

function jsonResponse(res: http.ServerResponse, id: number, result: unknown, status = 200): void {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ jsonrpc: '2.0', id, result }));
}

function jsonRpcError(res: http.ServerResponse, id: number, message: string, status = 500): void {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(
    JSON.stringify({
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message },
    }),
  );
}

/** Recovers the adapter's canonical destination string from a `Target` arg. */
function destinationOf(target: unknown): string | undefined {
  if (!Array.isArray(target)) return undefined;
  if (target[0] === 'Address' && typeof target[1] === 'string') return target[1];
  if (target[0] === 'Asset' && typeof target[1] === 'string' && typeof target[2] === 'string') {
    return `${target[1]}:${target[2]}`;
  }
  return undefined;
}

/**
 * Starts a local, self-contained Soroban RPC fixture server bound to
 * `127.0.0.1`. It emulates just enough of the Soroban RPC surface the
 * adapter's live `StellarRpcTransport` uses (`getNetwork`,
 * `simulateTransaction`, `getHealth`) against a
 * {@link RiskOracleFixtureContract}, so integration tests exercise the real
 * HTTP + XDR boundary with no external network access.
 */
export async function startSorobanRpcServer(
  contract: RiskOracleFixtureContract,
): Promise<SorobanRpcServerHandle> {
  const behavior: SorobanRpcServerBehavior = {};
  let requestCount = 0;

  const server: Server = http.createServer(
    (req: http.IncomingMessage, res: http.ServerResponse) => {
      let body = '';
      req.on('data', (chunk: Buffer) => {
        body += chunk;
      });
      req.on('end', () => {
        void handleRequest(req, body, res);
      });
    },
  );

  async function handleRequest(
    req: http.IncomingMessage,
    body: string,
    res: http.ServerResponse,
  ): Promise<void> {
    let parsed: { id?: number; method?: string; params?: { transaction?: string } };
    try {
      parsed = JSON.parse(body);
    } catch {
      jsonRpcError(res, 0, 'invalid JSON-RPC request body', 400);
      return;
    }

    requestCount += 1;
    const id = parsed.id ?? 1;

    if (req.method !== 'POST') {
      jsonRpcError(res, id, 'only POST is supported', 405);
      return;
    }

    if (parsed.method === 'getNetwork') {
      jsonResponse(res, id, {
        passphrase: NETWORK_PASSPHRASE,
        protocolVersion: 23,
      });
      return;
    }

    if (parsed.method === 'getHealth') {
      jsonResponse(res, id, {
        status: 'healthy',
        latestLedger: LATEST_LEDGER_SEQUENCE,
        ledgerRetentionWindow: 10,
        oldestLedger: 1,
      });
      return;
    }

    if (parsed.method !== 'simulateTransaction') {
      jsonRpcError(res, id, `method ${parsed.method} not found`, 404);
      return;
    }

    if (behavior.httpStatus !== undefined) {
      jsonRpcError(res, id, 'simulateTransaction failed', behavior.httpStatus);
      return;
    }

    const txXdr = parsed.params?.transaction;
    if (typeof txXdr !== 'string' || txXdr.length === 0) {
      jsonRpcError(res, id, 'missing transaction envelope', 400);
      return;
    }

    if (behavior.delayMs !== undefined && behavior.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, behavior.delayMs));
    }

    try {
      const { functionName, args } = extractInvocation(txXdr);
      if (functionName !== 'get_score') {
        jsonResponse(res, id, {
          id: LEDGER_ID,
          latestLedger: LATEST_LEDGER_SEQUENCE,
          events: [],
          error: `HostError: unknown function ${functionName}`,
        });
        return;
      }

      const destination = destinationOf(args[0]);
      if (destination === undefined) {
        jsonResponse(res, id, {
          id: LEDGER_ID,
          latestLedger: LATEST_LEDGER_SEQUENCE,
          events: [],
          error: 'HostError: get_score expects a Target argument',
        });
        return;
      }

      if (behavior.revertDestinations?.has(destination)) {
        jsonResponse(res, id, {
          id: LEDGER_ID,
          latestLedger: LATEST_LEDGER_SEQUENCE,
          events: [],
          error: `HostError: Error(Contract, #1) destination not recognized: ${destination}`,
        });
        return;
      }

      const xdrValue = behavior.malformedDestinations?.has(destination)
        ? nativeToScVal('not-a-tuple', { type: 'string' }).toXDR('base64')
        : encodeReturnValue(contract.getScore(destination), {
            sequence: RESULT_LEDGER_SEQUENCE,
            pending: behavior.pendingDestinations?.has(destination),
          });

      jsonResponse(res, id, {
        id: LEDGER_ID,
        latestLedger: LATEST_LEDGER_SEQUENCE,
        events: [],
        results: [
          {
            auth: [],
            xdr: xdrValue,
          },
        ],
        cost: { cpuInsns: '1000000', memBytes: '1000' },
        transactionData: '',
        minResourceFee: '0',
      });
    } catch (err) {
      jsonRpcError(res, id, `simulation failed: ${String(err)}`);
    }
  }

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  return {
    url: `http://127.0.0.1:${port}`,
    behavior,
    getRequestCount: () => requestCount,
    close() {
      return new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  } as SorobanRpcServerHandle;
}
