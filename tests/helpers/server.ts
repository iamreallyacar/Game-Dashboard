import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';
import { buildApp } from '../../apps/server/src/app.js';
import { openInMemoryDatabase } from '../../apps/server/src/database/open-database.js';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import type { TypedFastify } from '../../apps/server/src/typed-fastify.js';

export const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const BUILT_WEB_APP_DIR = join(REPO_ROOT, 'apps', 'web', 'dist');
const MISSING_WEB_APP_DIR = join(tmpdir(), 'no-browser-build-in-this-test');

export interface InMemoryServer {
  readonly app: TypedFastify;
  readonly database: DatabaseSync;
  close(): Promise<void>;
}

export interface InMemoryServerOptions {
  readonly webAppDir?: string;
  readonly saveSlotsPerGame?: number;
}

/** The real server with its real game registry and an isolated in-memory database. */
export async function startInMemoryServer(
  options: InMemoryServerOptions = {},
): Promise<InMemoryServer> {
  const database = openInMemoryDatabase();
  const app = await buildApp({
    database,
    games: createGameRegistry(),
    saveSlotsPerGame: options.saveSlotsPerGame ?? 10,
    webAppDir: options.webAppDir ?? MISSING_WEB_APP_DIR,
    logRequests: false,
  });
  return {
    app,
    database,
    async close() {
      await app.close();
      database.close();
    },
  };
}

export interface HttpServer extends InMemoryServer {
  readonly baseUrl: string;
}

/** The real server behind a real network socket, for browser and HTTP client tests. */
export async function startHttpServer(options: InMemoryServerOptions = {}): Promise<HttpServer> {
  const server = await startInMemoryServer(options);
  await server.app.listen({ host: '127.0.0.1', port: 0 });
  const address = server.app.server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('The test server did not report a TCP port');
  }
  return { ...server, baseUrl: `http://127.0.0.1:${String(address.port)}` };
}

/** A temporary folder holding a tiny built browser app. */
export function makeWebAppDir(): string {
  const webAppDir = mkdtempSync(join(tmpdir(), 'game-dashboard-web-app-'));
  writeFileSync(join(webAppDir, 'index.html'), '<html><body>Game Dashboard</body></html>');
  writeFileSync(join(webAppDir, 'app.js'), 'console.log("browser app");');
  return webAppDir;
}

/** A port that was free a moment ago, so a spawned server can listen on it. */
export async function reservePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('Could not reserve a test port');
  }
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error === undefined) {
        resolve();
      } else {
        reject(error);
      }
    });
  });
  return address.port;
}

export interface SpawnedServer {
  readonly baseUrl: string;
  readonly dataDir: string;
  readonly output: () => string;
  stop(): Promise<void>;
}

export interface SpawnServerOptions {
  readonly dataDir: string;
  readonly port?: number;
  readonly extraEnv?: NodeJS.ProcessEnv;
}

/** Starts the built server entry point the same way the host starts it. */
export async function startBuiltServer(options: SpawnServerOptions): Promise<SpawnedServer> {
  const port = options.port ?? (await reservePort());
  const child = spawn(process.execPath, ['apps/server/dist/index.js'], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      DATA_DIR: options.dataDir,
      ...options.extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  const baseUrl = `http://127.0.0.1:${String(port)}`;
  try {
    await waitForHealth(baseUrl, child, 15_000);
  } catch (error) {
    child.kill('SIGKILL');
    throw new Error(`The built server did not become healthy. Output: ${output}`, { cause: error });
  }
  return {
    baseUrl,
    dataDir: options.dataDir,
    output: () => output,
    async stop() {
      if (child.exitCode !== null) {
        return;
      }
      child.kill('SIGTERM');
      await once(child, 'exit');
    },
  };
}

/** Runs the built entry point with invalid settings and returns its exit code and output. */
export async function runBuiltServerUntilExit(
  env: NodeJS.ProcessEnv,
): Promise<{ readonly exitCode: number | null; readonly output: string }> {
  const child = spawn(process.execPath, ['apps/server/dist/index.js'], {
    cwd: REPO_ROOT,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  const [code] = (await once(child, 'exit')) as [number | null, NodeJS.Signals | null];
  return { exitCode: code, output };
}

async function waitForHealth(
  baseUrl: string,
  child: ChildProcess,
  timeoutMs: number,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`The server exited with code ${String(child.exitCode)}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for the server health route');
}
