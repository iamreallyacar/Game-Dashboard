import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runReleaseCheckCli } from '../../scripts/release-check-cli.js';
import {
  checkContainerRelease,
  checkDirectInstallRelease,
  checkExampleSettings,
  checkLicence,
  findTrackedSecretProblems,
} from '../../scripts/release-check.js';
import {
  makeTempFolder,
  readShipped,
  REPO_ROOT,
  reservePort,
  startBuiltServer,
  trackedFiles,
  waitForHealth,
} from '../helpers/server.js';

const RELEASE_FILES = [
  'Dockerfile',
  'compose.yaml',
  'GUIDE.md',
  'package.json',
  'LICENSE',
  '.env.example',
] as const;

const tempFolders: string[] = [];

function trackTempFolder(prefix = 'game-dashboard-release-'): string {
  const folder = makeTempFolder(prefix);
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

describe('SYS-34 Container runtime and health check', () => {
  it('SYS_34_the_built_server_starts_with_container_like_settings_answers_health_and_keeps_data_across_a_restart', async () => {
    const dataDir = trackTempFolder('game-dashboard-release-runtime-');

    const first = await startBuiltServer({ dataDir, extraEnv: { HOST: '0.0.0.0' } });
    try {
      const health = await fetch(`${first.baseUrl}/api/health`);
      expect(health.status).toBe(200);
      expect(await health.json()).toEqual({ status: 'ok' });

      const dashboard = await fetch(`${first.baseUrl}/`);
      expect(dashboard.status).toBe(200);
      expect(await dashboard.text()).toContain('Game Dashboard');

      const created = await fetch(`${first.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Container Sam' }),
      });
      expect(created.status).toBe(201);
    } finally {
      await first.stop();
    }

    const second = await startBuiltServer({ dataDir, extraEnv: { HOST: '0.0.0.0' } });
    try {
      const players = await fetch(`${second.baseUrl}/api/players`);
      expect(await players.json()).toEqual({ playerIds: ['Container Sam'] });
    } finally {
      await second.stop();
    }
  }, 60_000);

  it('SYS_34_the_shipped_Dockerfile_compose_and_guide_declare_the_container_route_and_health_probe', () => {
    expect(
      checkContainerRelease(
        readShipped('Dockerfile'),
        readShipped('compose.yaml'),
        readShipped('GUIDE.md'),
      ),
    ).toEqual([]);
  });

  it('SYS_34_the_built_server_logs_a_shutdown_signal_and_exits_zero_after_closing', async () => {
    const dataDir = trackTempFolder('game-dashboard-shutdown-');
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
      await waitForHealth(`http://127.0.0.1:${String(port)}`, child, 15_000);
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

describe('SYS-37 Linux host with Node.js 24 or newer, or Docker', () => {
  it('SYS_37_the_documented_direct_install_route_builds_and_starts_on_Node_24', async () => {
    expect(Number(process.versions.node.split('.')[0])).toBeGreaterThanOrEqual(24);

    const server = await startBuiltServer({
      dataDir: trackTempFolder('game-dashboard-release-runtime-'),
    });
    try {
      const health = await fetch(`${server.baseUrl}/api/health`);
      expect(health.status).toBe(200);
    } finally {
      await server.stop();
    }
  }, 60_000);

  it('SYS_37_the_shipped_package_and_guide_declare_the_direct_install_route', () => {
    expect(checkDirectInstallRelease(readShipped('package.json'), readShipped('GUIDE.md'))).toEqual(
      [],
    );
  });
});

describe('SYS-38 MIT licence', () => {
  it('SYS_38_the_shipped_LICENSE_contains_the_MIT_text_and_names_the_copyright_holder', () => {
    expect(checkLicence(readShipped('LICENSE'))).toEqual([]);
  });
});

describe('SYS-40 No secrets in the project files', () => {
  it('SYS_40_the_example_settings_hold_only_the_four_non_secret_settings', () => {
    expect(checkExampleSettings(readShipped('.env.example'))).toEqual([]);
  });

  it('SYS_40_no_tracked_project_file_contains_a_password_a_secret_key_or_a_private_credential', () => {
    expect(findTrackedSecretProblems(trackedFiles())).toEqual([]);
  });

  it('SYS_40_the_release_check_cli_reports_a_tracked_env_secret_and_a_retired_internal_readme', async () => {
    const root = trackTempFolder('game-dashboard-release-check-');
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
