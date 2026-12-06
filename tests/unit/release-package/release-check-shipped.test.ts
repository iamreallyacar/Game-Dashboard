import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkContainerRelease,
  checkDirectInstallRelease,
  checkExampleSettings,
  checkLicence,
  findTrackedSecretProblems,
  type TrackedFile,
} from '../../../scripts/release-check.js';
import { runReleaseCheckCli } from '../../../scripts/release-check-cli.js';
import { REPO_ROOT } from '../../helpers/server.js';

const RELEASE_FILES = [
  'Dockerfile',
  'compose.yaml',
  'GUIDE.md',
  'package.json',
  'LICENSE',
  '.env.example',
] as const;

const tempFolders: string[] = [];

function makeReleaseFixture(): string {
  const root = mkdtempSync(join(tmpdir(), 'game-dashboard-release-check-'));
  tempFolders.push(root);
  for (const fileName of RELEASE_FILES) {
    copyFileSync(join(REPO_ROOT, fileName), join(root, fileName));
  }
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  execFileSync('git', ['add', '--all'], { cwd: root });
  return root;
}

function readShipped(fileName: string): string {
  return readFileSync(join(REPO_ROOT, fileName), 'utf8');
}

function trackedFiles(): readonly TrackedFile[] {
  const paths = execFileSync('git', ['ls-files', '-z'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((path) => path.length > 0);
  return paths.map((path) => ({
    path,
    content: readFileSync(join(REPO_ROOT, path), 'utf8'),
  }));
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

describe('release-check shipped release contents (SYS-34, SYS-37, SYS-38, SYS-40)', () => {
  it('release-check_the_shipped_Dockerfile_compose_and_guide_pass_the_container_checks', () => {
    expect(
      checkContainerRelease(
        readShipped('Dockerfile'),
        readShipped('compose.yaml'),
        readShipped('GUIDE.md'),
      ),
    ).toEqual([]);
  });

  it('release-check_the_shipped_package_guide_and_LICENSE_pass_the_direct_install_and_licence_checks', () => {
    expect(checkDirectInstallRelease(readShipped('package.json'), readShipped('GUIDE.md'))).toEqual(
      [],
    );
    expect(checkLicence(readShipped('LICENSE'))).toEqual([]);
  });

  it('release-check_the_shipped_env_example_and_every_tracked_file_pass_the_settings_and_secret_checks', () => {
    expect(checkExampleSettings(readShipped('.env.example'))).toEqual([]);
    expect(findTrackedSecretProblems(trackedFiles())).toEqual([]);
  });
});

describe('release-check-cli command', () => {
  it('release-check-cli_prints_no_problem_and_exits_zero_for_a_passing_release_fixture', async () => {
    const root = makeReleaseFixture();

    const result = await runReleaseCheckCli(root);

    expect(result).toEqual({ exitCode: 0, output: '' });
  });

  it('release-check-cli_prints_each_problem_and_exits_nonzero_for_a_failing_release_fixture', async () => {
    const root = makeReleaseFixture();
    const secretAssignment = ['PASSWORD', 'hunter2'].join('=');
    writeFileSync(join(root, '.env'), `${secretAssignment}\n`);
    execFileSync('git', ['add', '--all'], { cwd: root });

    const result = await runReleaseCheckCli(root);

    expect(result.exitCode).not.toBe(0);
    expect(result.output).toContain('.env');
    expect(result.output.toLowerCase()).toContain('password');
  });
});
