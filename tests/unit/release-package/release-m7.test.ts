import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkContainerRelease,
  checkDirectInstallRelease,
  checkExampleSettings,
  checkLicence,
  findTrackedSecretProblems,
  type TrackedFile,
} from '../../../scripts/release-check.js';
import { findRetiredContentProblems } from '../../../scripts/release-hygiene.js';
import { REPO_ROOT } from '../../helpers/server.js';

const RETIRED_INTERNAL_READMES = [
  'apps/server/README.md',
  'apps/server/src/games/README.md',
  'apps/web/README.md',
  'packages/block-game/README.md',
  'packages/number-game/README.md',
  'packages/seeded-random/README.md',
  'packages/stored-values/README.md',
] as const;

function readShipped(fileName: string): string {
  return readFileSync(join(REPO_ROOT, fileName), 'utf8');
}

function withCrlf(text: string): string {
  return text.replaceAll('\n', '\r\n');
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

const SHIPPED_SOURCE = /\.(?:ts|svelte|js)$/;
const TEST_SOURCE = /\.(?:test|spec)\.(?:ts|svelte|js)$/;

function isShippedSource(path: string): boolean {
  return SHIPPED_SOURCE.test(path) && !TEST_SOURCE.test(path) && !path.startsWith('tests/');
}

function sourceFilesUnder(files: readonly TrackedFile[], prefix: string): readonly TrackedFile[] {
  return files.filter((file) => file.path.startsWith(prefix) && isShippedSource(file.path));
}

describe('release-check M7 (SYS-40)', () => {
  it('release-check_reports_the_path_of_a_tracked_env_and_also_scans_its_contents_for_secrets', () => {
    const nonSecretEnv = [
      'HOST=0.0.0.0',
      'PORT=3000',
      'DATA_DIR=./data',
      'SAVE_SLOTS_PER_GAME=10',
    ].join('\n');
    const pathOnly = findTrackedSecretProblems([{ path: '.env', content: nonSecretEnv }]);
    expect(pathOnly).toHaveLength(1);
    expect(pathOnly[0]).toContain('.env');

    const withAssignment = findTrackedSecretProblems([
      { path: '.env', content: `${nonSecretEnv}\nPASSWORD=real-password-value` },
    ]);
    expect(withAssignment).toHaveLength(2);
    for (const problem of withAssignment) {
      expect(problem).toContain('.env');
    }
    expect(withAssignment.join('\n')).toContain('PASSWORD');

    const privateKeyBlock = [
      ['-----BEGIN', 'RSA', 'PRIVATE', 'KEY-----'].join(' '),
      'abc',
      ['-----END', 'RSA', 'PRIVATE', 'KEY-----'].join(' '),
    ].join('\n');
    const withPrivateKey = findTrackedSecretProblems([
      { path: '.env', content: `${nonSecretEnv}\n${privateKeyBlock}` },
    ]);
    expect(withPrivateKey).toHaveLength(2);
    for (const problem of withPrivateKey) {
      expect(problem).toContain('.env');
    }
  });

  it('release-check_accepts_crlf_release_text_and_still_finds_a_secret_like_assignment_in_a_crlf_tracked_file', () => {
    expect(
      checkContainerRelease(
        withCrlf(readShipped('Dockerfile')),
        withCrlf(readShipped('compose.yaml')),
        withCrlf(readShipped('GUIDE.md')),
      ),
    ).toEqual([]);
    expect(
      checkDirectInstallRelease(
        withCrlf(readShipped('package.json')),
        withCrlf(readShipped('GUIDE.md')),
      ),
    ).toEqual([]);
    expect(checkLicence(withCrlf(readShipped('LICENSE')))).toEqual([]);
    expect(checkExampleSettings(withCrlf(readShipped('.env.example')))).toEqual([]);

    const crlfSecret = findTrackedSecretProblems([
      { path: 'config/settings.ts', content: 'PASSWORD=real-password-value\r\n' },
    ]);
    expect(crlfSecret).toHaveLength(1);
    expect(crlfSecret[0]).toContain('config/settings.ts');
    expect(crlfSecret[0]).toContain('PASSWORD');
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
