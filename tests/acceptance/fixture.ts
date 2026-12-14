import { spawn, type ChildProcess } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';

const BASE_PORT = 4173;
const SERVER_READY_TIMEOUT_MS = 30_000;
const HEALTH_POLL_INTERVAL_MS = 100;
const SERVER_STOP_TIMEOUT_MS = 5_000;

async function waitForHealth(baseUrl: string, child: ChildProcess): Promise<void> {
  const deadline = Date.now() + SERVER_READY_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(
        `Server exited early (code=${String(child.exitCode)}, signal=${String(child.signalCode)})`,
      );
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, HEALTH_POLL_INTERVAL_MS));
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, HEALTH_POLL_INTERVAL_MS));
  }

  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

async function stopServer(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
    }, SERVER_STOP_TIMEOUT_MS);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill('SIGTERM');
  });
}

export const test = base.extend<object, { workerBaseUrl: string }>({
  workerBaseUrl: [
    async ({ browserName }, use, workerInfo) => {
      if (browserName.length === 0) {
        throw new Error('Expected Playwright browserName');
      }
      const port = BASE_PORT + workerInfo.parallelIndex;
      const baseUrl = `http://127.0.0.1:${String(port)}`;
      const dataDir = join(
        process.cwd(),
        '.playwright-data',
        `w${String(workerInfo.parallelIndex)}`,
      );
      rmSync(dataDir, { recursive: true, force: true });

      const child = spawn(process.execPath, ['apps/server/dist/index.js'], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          HOST: '127.0.0.1',
          PORT: String(port),
          DATA_DIR: dataDir,
        },
        stdio: 'ignore',
      });

      try {
        await waitForHealth(baseUrl, child);
        await use(baseUrl);
      } finally {
        await stopServer(child);
        rmSync(dataDir, { recursive: true, force: true });
      }
    },
    { scope: 'worker', auto: true },
  ],
  baseURL: async ({ workerBaseUrl }, use) => {
    await use(workerBaseUrl);
  },
});

export { expect, type Page };
