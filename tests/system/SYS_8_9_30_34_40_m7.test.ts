import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { runReleaseCheckCli } from '../../scripts/release-check-cli.js';
import { insertResult, numberGameResult } from '../helpers/m2.js';
import { REPO_ROOT, reservePort, startInMemoryServer } from '../helpers/server.js';

const RELEASE_FILES = [
  'Dockerfile',
  'compose.yaml',
  'GUIDE.md',
  'package.json',
  'LICENSE',
  '.env.example',
] as const;

const tempFolders: string[] = [];

function makeTempFolder(prefix: string): string {
  const folder = mkdtempSync(join(tmpdir(), prefix));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

async function waitForHealth(baseUrl: string, child: ReturnType<typeof spawn>): Promise<void> {
  const deadline = Date.now() + 15_000;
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
      await new Promise((resolve) => setTimeout(resolve, 100));
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for the server health route');
}

describe('SYS-8, SYS-9, SYS-30 Bounded readable high scores', () => {
  it('SYS_8_SYS_9_SYS_30_the_leaderboard_returns_the_limit_of_readable_results_in_score_order_without_unreadable_rows', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const created = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      expect(created.statusCode).toBe(201);

      for (let score = 0; score < 25; score += 1) {
        insertResult(server.database, {
          ...numberGameResult(
            'Sam',
            score,
            `2026-01-01T00:00:${String(score).padStart(2, '0')}.000Z`,
          ),
        });
      }
      insertResult(server.database, {
        ...numberGameResult('Sam', 40, '2026-01-02T00:00:00.000Z'),
        category: 'easy',
        details: { stage: 3, difficulty: 'easy' },
      });
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 999,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-03T00:00:00.000Z',
      });

      const limited = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=normal&limit=3',
      });
      expect(limited.statusCode).toBe(200);
      expect(
        limited
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([24, 23, 22]);

      const byCategory = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=easy',
      });
      expect(
        byCategory
          .json<{ highScores: { score: number; category: string }[] }>()
          .highScores.map((result) => [result.category, result.score]),
      ).toEqual([['easy', 40]]);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-34 Clean shutdown', () => {
  it('SYS_34_the_built_server_logs_a_shutdown_signal_and_exits_zero_after_closing', async () => {
    const dataDir = makeTempFolder('game-dashboard-m7-shutdown-');
    const port = await reservePort();
    const child = spawn(process.execPath, ['apps/server/dist/index.js'], {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: String(port),
        DATA_DIR: dataDir,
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
    const closed = new Promise<number | null>((resolve) => {
      child.once('close', (code) => {
        resolve(code);
      });
    });

    try {
      await waitForHealth(`http://127.0.0.1:${String(port)}`, child);
      child.kill('SIGTERM');
      const exitCode = await closed;
      expect(exitCode).toBe(0);
      expect(output).toContain('Received SIGTERM, shutting down');
    } finally {
      if (child.exitCode === null) {
        child.kill('SIGKILL');
      }
    }
  }, 30_000);
});

describe('SYS-40 Release hygiene and tracked environment files', () => {
  it('SYS_40_the_release_check_cli_reports_a_tracked_env_secret_and_a_retired_internal_readme', async () => {
    const root = makeTempFolder('game-dashboard-m7-release-');
    for (const fileName of RELEASE_FILES) {
      copyFileSync(join(REPO_ROOT, fileName), join(root, fileName));
    }
    writeFileSync(join(root, '.env'), 'HOST=0.0.0.0\nPASSWORD=real-password-value\n');
    mkdirSync(join(root, 'apps', 'web'), { recursive: true });
    writeFileSync(join(root, 'apps', 'web', 'README.md'), '# Internal notes\n');
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    execFileSync('git', ['add', '--all'], { cwd: root });

    const result = await runReleaseCheckCli(root);

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('.env');
    expect(result.output).toContain('PASSWORD');
    expect(result.output).toContain('apps/web/README.md');
  });
});
