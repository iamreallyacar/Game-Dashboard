import { execFileSync } from 'node:child_process';
import { copyFileSync, rmSync, writeFileSync } from 'node:fs';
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
import { findRetiredContentProblems } from '../../../scripts/release-hygiene.js';
import { makeTempFolder, readShipped, REPO_ROOT, trackedFiles } from '../../helpers/server.js';

const RELEASE_FILES = [
  'Dockerfile',
  'compose.yaml',
  'GUIDE.md',
  'package.json',
  'LICENSE',
  '.env.example',
] as const;

const RETIRED_INTERNAL_READMES = [
  'apps/server/README.md',
  'apps/server/src/games/README.md',
  'apps/web/README.md',
  'packages/block-game/README.md',
  'packages/number-game/README.md',
  'packages/seeded-random/README.md',
  'packages/stored-values/README.md',
] as const;

const SHIPPED_SOURCE = /\.(?:ts|svelte|js)$/;
const TEST_SOURCE = /\.(?:test|spec)\.(?:ts|svelte|js)$/;

const tempFolders: string[] = [];

function makeReleaseFixture(): string {
  const root = makeTempFolder('game-dashboard-release-check-');
  tempFolders.push(root);
  for (const fileName of RELEASE_FILES) {
    copyFileSync(join(REPO_ROOT, fileName), join(root, fileName));
  }
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  execFileSync('git', ['add', '--all'], { cwd: root });
  return root;
}

function isShippedSource(path: string): boolean {
  return SHIPPED_SOURCE.test(path) && !TEST_SOURCE.test(path) && !path.startsWith('tests/');
}

function sourceFilesUnder(files: readonly TrackedFile[], prefix: string): readonly TrackedFile[] {
  return files.filter((file) => file.path.startsWith(prefix) && isShippedSource(file.path));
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

describe('release-hygiene (SYS-40)', () => {
  it('release-hygiene_reports_every_retired_internal_readme_and_a_retired_spec_id_comment', () => {
    const readmeProblems = findRetiredContentProblems(
      RETIRED_INTERNAL_READMES.map((path) => ({ path, content: '# Internal notes' })),
    );
    expect(readmeProblems).toHaveLength(RETIRED_INTERNAL_READMES.length);
    for (const path of RETIRED_INTERNAL_READMES) {
      expect(readmeProblems.join('\n')).toContain(path);
    }

    const commentProblems = ['PS', 'PL', 'NG', 'BG', 'DF'].flatMap((prefix) =>
      findRetiredContentProblems([
        {
          path: `apps/web/src/retired-${prefix.toLowerCase()}.ts`,
          content: `// A retired note (${prefix}-01).`,
        },
      ]),
    );
    expect(commentProblems).toHaveLength(5);
    for (const problem of commentProblems) {
      expect(problem).toContain('apps/web/src/retired-');
    }

    const blockComment = findRetiredContentProblems([
      {
        path: 'apps/web/src/retired-block.ts',
        content: '/* A retired note (NG-02). */',
      },
    ]);
    expect(blockComment).toHaveLength(1);
    expect(blockComment[0]).toContain('apps/web/src/retired-block.ts');

    const svelteComment = findRetiredContentProblems([
      {
        path: 'apps/web/src/Retired.svelte',
        content: '<!-- A retired note (BG-02). -->',
      },
    ]);
    expect(svelteComment).toHaveLength(1);
    expect(svelteComment[0]).toContain('apps/web/src/Retired.svelte');
  });

  it('release-hygiene_accepts_v3_ids_prose_and_a_word_that_merely_contains_a_retired_prefix', () => {
    expect(
      findRetiredContentProblems([
        {
          path: 'apps/web/src/current.ts',
          content: [
            '/** SYS-20, REQ-17.2, CON-3, T-55, and M7 are V3 identifiers. */',
            '// The SHOPPING-01 and TIPS-01 settings are prose, not spec IDs.',
            "export const trace = 'SYS-20';",
          ].join('\n'),
        },
      ]),
    ).toEqual([]);
    expect(
      findRetiredContentProblems([
        {
          path: 'packages/block-game/src/retired.test.ts',
          content: '// A retired note (BG-01).',
        },
        {
          path: 'tests/unit/retired.ts',
          content: '// A retired note (BG-02).',
        },
      ]),
    ).toEqual([]);
    expect(findRetiredContentProblems([])).toEqual([]);
  });

  it('release-hygiene_the_shipped_tracked_files_contain_no_retired_internal_readme_path', () => {
    expect(findRetiredContentProblems(trackedFiles())).toEqual([]);
  });

  it('release-hygiene_the_shipped_web_app_source_files_contain_no_retired_legacy_spec_id_comment', () => {
    expect(findRetiredContentProblems(sourceFilesUnder(trackedFiles(), 'apps/web/src/'))).toEqual(
      [],
    );
  });

  it('release-hygiene_the_shipped_game_server_source_files_contain_no_retired_legacy_spec_id_comment', () => {
    expect(
      findRetiredContentProblems(sourceFilesUnder(trackedFiles(), 'apps/server/src/')),
    ).toEqual([]);
  });

  it('release-hygiene_the_shipped_game_rule_package_source_files_contain_no_retired_legacy_spec_id_comment', () => {
    const rulePackages = /^packages\/(?:block-game|number-game|seeded-random|stored-values)\/src\//;
    const files = trackedFiles().filter(
      (file) => rulePackages.test(file.path) && isShippedSource(file.path),
    );
    expect(findRetiredContentProblems(files)).toEqual([]);
  });
});
