/* global console, process, fetch, AbortSignal */
/**
 * Local Soroban integration harness for the oracle adapter.
 *
 * Starts an ephemeral `stellar/quickstart` container on a local port, waits
 * for the local Stellar RPC to become healthy, builds and deploys the
 * reference risk-oracle contract plus the deliberately malformed fixture,
 * seeds the reference contract from the vendored testkit scores, runs the
 * integration suite against 127.0.0.1, and always tears the container down.
 *
 * Requirements (checked with actionable errors before doing anything):
 *   - Docker CLI with a reachable daemon
 *   - Stellar CLI (`stellar`) with the Rust wasm32v1-none target
 *
 * Usage:
 *   node scripts/soroban-local.mjs        (or: npm run test:integration:local)
 *
 * Environment overrides:
 *   SOROBAN_LOCAL_PORT          host port mapped to quickstart's 8000 (default 8123)
 *   SOROBAN_LOCAL_CONTAINER     container name (default grydlock-soroban-local)
 *   SOROBAN_QUICKSTART_IMAGE    quickstart image (default stellar/quickstart:testing)
 *   SOROBAN_LOCAL_READY_TIMEOUT_S  startup wait in seconds (default 240)
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTRACT_DIR = join(ROOT, 'contract');
const MALFORMED_DIR = join(ROOT, 'tests/integration/fixtures/malformed-oracle');
const STATE_DIR = join(ROOT, '.tmp', 'soroban-local');
const DEPLOYMENT_FILE = join(STATE_DIR, 'deployment.json');
const LOG_FILE = join(STATE_DIR, 'quickstart.log');
const SCORES_FILE = join(ROOT, 'src/fixtures/testkit/scores.json');

const CONTAINER_NAME = process.env.SOROBAN_LOCAL_CONTAINER || 'grydlock-soroban-local';
const PORT = Number(process.env.SOROBAN_LOCAL_PORT || '8123');
const RPC_URL = `http://127.0.0.1:${PORT}/rpc`;
const IMAGE = process.env.SOROBAN_QUICKSTART_IMAGE || 'stellar/quickstart:testing';
const READY_TIMEOUT_MS = Number(process.env.SOROBAN_LOCAL_READY_TIMEOUT_S || '240') * 1000;
const NETWORK_PASSPHRASE = 'Standalone Network ; February 2017';
// Fixed root account of stellar/quickstart --local (see its README).
const ROOT_ADDRESS = 'GBZXN7PIRZGNMHGA7MUUUF4GWPY5AYPV6LY4UV2GL6VJGIQRXFDNMADI';
const ROOT_SECRET = 'SC5O7VZUXDJ6JBDSZ74DSERXL7W3Y5LTOAMRF7RQRL3TAGAPS7LUVG3L';
const CONTRACT_ID_RE = /^C[A-Z2-7]{55}$/;

let testChild;
let stopping = false;

function log(message) {
  console.log(`[soroban-local] ${message}`);
}

function preflight() {
  const docker = spawnSync('docker', ['--version'], { encoding: 'utf8' });
  if (docker.error || docker.status !== 0) {
    throw new Error(
      'Docker CLI not found on PATH. Install Docker (or Docker Desktop) to run the local Soroban harness.',
    );
  }
  const info = spawnSync('docker', ['info'], {
    encoding: 'utf8',
    timeout: 20_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (info.error?.code === 'ETIMEDOUT' || info.status !== 0) {
    throw new Error(
      'Docker daemon is not reachable (docker info failed' +
        (info.error?.code === 'ETIMEDOUT' ? ' after 20s' : '') +
        '). Start Docker Desktop / dockerd and retry.',
    );
  }

  const stellar = spawnSync('stellar', ['--version'], { encoding: 'utf8' });
  if (stellar.error || stellar.status !== 0) {
    throw new Error(
      'Stellar CLI (`stellar`) not found on PATH. Install it from ' +
        'https://github.com/stellar/stellar-cli/releases (>= 23) and retry.',
    );
  }

  const cargo = spawnSync('cargo', ['--version'], { encoding: 'utf8' });
  if (cargo.error || cargo.status !== 0) {
    throw new Error(
      'Rust/cargo not found on PATH. Install Rust and run `rustup target add wasm32v1-none`.',
    );
  }
  const targets = spawnSync('rustup', ['target', 'list', '--installed'], { encoding: 'utf8' });
  if (!targets.error && targets.status === 0 && !targets.stdout.includes('wasm32v1-none')) {
    throw new Error(
      'Rust target wasm32v1-none is not installed. Run `rustup target add wasm32v1-none`.',
    );
  }
}

function runCli(command, args, { cwd = ROOT, label } = {}) {
  if (label) log(label);
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.error || result.status !== 0) {
    const detail = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();
    throw new Error(
      `${label ?? command} failed` +
        (result.error ? `: ${result.error.message}` : ` (exit ${result.status})`) +
        (detail ? `\n${detail}` : ''),
    );
  }
  return result.stdout.trim();
}

function stopContainer() {
  if (stopping) return;
  stopping = true;
  try {
    spawnSync('docker', ['rm', '-f', CONTAINER_NAME], {
      encoding: 'utf8',
      timeout: 30_000,
      stdio: 'ignore',
    });
  } catch {
    // Best effort; the next run pre-cleans and CI has a final cleanup step.
  }
}

function captureLogs() {
  try {
    mkdirSync(STATE_DIR, { recursive: true });
    const logs = spawnSync('docker', ['logs', CONTAINER_NAME], {
      encoding: 'utf8',
      timeout: 20_000,
    });
    if (logs.stdout || logs.stderr) {
      writeFileSync(LOG_FILE, `${logs.stdout ?? ''}${logs.stderr ?? ''}`);
    }
  } catch {
    // Nothing to capture.
  }
}

function printDiagnostics() {
  console.error(`\n[soroban-local] Diagnostics (container: ${CONTAINER_NAME})`);
  if (existsSync(LOG_FILE)) {
    const lines = readFileSync(LOG_FILE, 'utf8').trimEnd().split(/\r?\n/);
    console.error(`[soroban-local] Last ${Math.min(80, lines.length)} lines of quickstart logs:`);
    console.error(lines.slice(-80).join('\n'));
  } else {
    console.error('[soroban-local] No quickstart logs were captured.');
  }
  if (existsSync(DEPLOYMENT_FILE)) {
    console.error(`[soroban-local] Deployment state: ${DEPLOYMENT_FILE}`);
  }
  console.error(
    `[soroban-local] Hint: check Docker resources/ports, and run with SOROBAN_LOCAL_PORT=<free port> if ${PORT} is busy.`,
  );
}

function startContainer() {
  stopContainer();
  stopping = false;

  const run = spawnSync(
    'docker',
    [
      'run',
      '-d',
      '--rm',
      '--name',
      CONTAINER_NAME,
      '-p',
      `127.0.0.1:${PORT}:8000`,
      IMAGE,
      '--local',
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  if (run.error || run.status !== 0) {
    const detail = [run.stderr, run.stdout].filter(Boolean).join('\n').trim();
    throw new Error(
      `Could not start ${IMAGE} on 127.0.0.1:${PORT}: ` +
        (run.error ? run.error.message : detail || `exit ${run.status}`),
    );
  }
  log(`started ${IMAGE} as ${CONTAINER_NAME} (${RPC_URL})`);
}

function containerRunning() {
  const inspect = spawnSync('docker', ['inspect', '-f', '{{.State.Running}}', CONTAINER_NAME], {
    encoding: 'utf8',
    timeout: 10_000,
  });
  return inspect.status === 0 && inspect.stdout.trim() === 'true';
}

async function rpcCall(method, params = []) {
  const response = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function waitForRpc() {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let lastError = 'no response yet';
  log(`waiting up to ${READY_TIMEOUT_MS / 1000}s for local RPC to become healthy...`);
  while (Date.now() < deadline) {
    if (!containerRunning()) {
      throw new Error('Quickstart container exited before the local RPC became healthy.');
    }
    try {
      const health = await rpcCall('getHealth');
      if (health.result?.status === 'healthy') {
        const network = await rpcCall('getNetwork');
        if (network.result?.passphrase !== NETWORK_PASSPHRASE) {
          throw new Error(
            `Local RPC reports network passphrase ${JSON.stringify(network.result?.passphrase)}, ` +
              `expected ${JSON.stringify(NETWORK_PASSPHRASE)}.`,
          );
        }
        log('local RPC is healthy');
        return;
      }
      lastError = JSON.stringify(health.error ?? health.result ?? health);
    } catch (error) {
      if (error.message?.startsWith('Local RPC reports network passphrase')) throw error;
      lastError = error instanceof Error ? error.message : String(error);
    }
    await sleep(2_000);
  }
  throw new Error(
    `Local RPC at ${RPC_URL} was not healthy within ${READY_TIMEOUT_MS / 1000}s (${lastError}).`,
  );
}

function parseContractId(output, label) {
  const id = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => CONTRACT_ID_RE.test(line));
  if (!id) throw new Error(`${label} did not print a contract id; got:\n${output}`);
  return id;
}

function deployContract(wasmPath, label, constructorArgs = []) {
  const args = [
    'contract',
    'deploy',
    '--wasm',
    wasmPath,
    '--source-account',
    ROOT_SECRET,
    '--rpc-url',
    RPC_URL,
    '--network-passphrase',
    NETWORK_PASSPHRASE,
  ];
  if (constructorArgs.length > 0) args.push('--', ...constructorArgs);
  const output = runCli('stellar', args, { label });
  return parseContractId(output, label);
}

function toTargetArg(destination) {
  const asset = /^([A-Za-z0-9]{1,12}):(G[A-Z2-7]{55})$/.exec(destination);
  if (asset) return { Asset: [asset[1], asset[2]] };
  if (/^[GC][A-Z2-7]{55}$/.test(destination)) return { Address: destination };
  throw new Error(`Unsupported fixture destination: ${destination}`);
}

function seedScores(contractId) {
  const scores = JSON.parse(readFileSync(SCORES_FILE, 'utf8'));
  const entries = Object.entries(scores);
  for (const [destination, score] of entries) {
    runCli(
      'stellar',
      [
        'contract',
        'invoke',
        '--id',
        contractId,
        '--source-account',
        ROOT_SECRET,
        '--rpc-url',
        RPC_URL,
        '--network-passphrase',
        NETWORK_PASSPHRASE,
        '--',
        'set_score',
        '--target',
        JSON.stringify(toTargetArg(destination)),
        '--score',
        String(score),
      ],
      { label: `seed ${destination}` },
    );
  }
  log(`seeded ${entries.length} scores`);
}

function runStreaming(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env: { ...process.env, ...env },
      stdio: 'inherit',
    });
    testChild = child;
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      testChild = undefined;
      resolve(code ?? (signal ? 1 : 0));
    });
  });
}

async function main() {
  mkdirSync(STATE_DIR, { recursive: true });
  preflight();

  let exitCode = 0;
  try {
    startContainer();
    await waitForRpc();

    runCli('stellar', ['contract', 'build'], {
      cwd: CONTRACT_DIR,
      label: 'building reference risk-oracle contract',
    });
    runCli('stellar', ['contract', 'build'], {
      cwd: MALFORMED_DIR,
      label: 'building malformed oracle fixture',
    });

    const wasm = join(CONTRACT_DIR, 'target/wasm32v1-none/release/grydlock_risk_oracle.wasm');
    const malformedWasm = join(MALFORMED_DIR, 'target/wasm32v1-none/release/malformed_oracle.wasm');
    if (!existsSync(wasm)) throw new Error(`Expected reference contract wasm at ${wasm}`);
    if (!existsSync(malformedWasm)) {
      throw new Error(`Expected malformed fixture wasm at ${malformedWasm}`);
    }

    const contractId = deployContract(wasm, 'deploying reference risk-oracle contract', [
      '--admin',
      ROOT_ADDRESS,
    ]);
    log(`reference contract id: ${contractId}`);
    const malformedContractId = deployContract(malformedWasm, 'deploying malformed oracle fixture');
    log(`malformed fixture contract id: ${malformedContractId}`);

    seedScores(contractId);
    writeFileSync(
      DEPLOYMENT_FILE,
      `${JSON.stringify(
        {
          rpcUrl: RPC_URL,
          networkPassphrase: NETWORK_PASSPHRASE,
          contractId,
          malformedContractId,
        },
        null,
        2,
      )}\n`,
    );

    const vitest = join(ROOT, 'node_modules/vitest/vitest.mjs');
    if (!existsSync(vitest)) {
      throw new Error(`vitest is not installed at ${vitest}; run \`npm ci\` first.`);
    }
    log('running local Soroban integration suite');
    exitCode = await runStreaming(
      process.execPath,
      [vitest, 'run', '--config', 'vitest.integration.config.ts'],
      {
        SOROBAN_LOCAL_RPC_URL: RPC_URL,
        SOROBAN_LOCAL_NETWORK_PASSPHRASE: NETWORK_PASSPHRASE,
        SOROBAN_LOCAL_CONTRACT_ID: contractId,
        SOROBAN_LOCAL_MALFORMED_CONTRACT_ID: malformedContractId,
      },
    );
  } catch (error) {
    console.error(`\n[soroban-local] ${error instanceof Error ? error.message : String(error)}`);
    exitCode = 1;
  } finally {
    captureLogs();
    stopContainer();
    if (exitCode !== 0) printDiagnostics();
  }
  if (exitCode !== 0) process.exit(exitCode);
}

process.on('SIGINT', () => {
  testChild?.kill();
  captureLogs();
  stopContainer();
  process.exit(130);
});
process.on('SIGTERM', () => {
  testChild?.kill();
  captureLogs();
  stopContainer();
  process.exit(143);
});

main().catch((error) => {
  console.error(`[soroban-local] ${error instanceof Error ? error.message : error}`);
  stopContainer();
  process.exit(1);
});
