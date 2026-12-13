import { describe, expect, it } from 'vitest';
import {
  checkContainerRelease,
  checkDirectInstallRelease,
  checkExampleSettings,
  checkLicence,
  findTrackedSecretProblems,
  type TrackedFile,
} from '../../../scripts/release-check.js';
import { readShipped } from '../../helpers/server.js';

function withCrlf(text: string): string {
  return text.replaceAll('\n', '\r\n');
}

const VALID_EXAMPLE_SETTINGS = [
  '# Copy this file to .env and change values as needed.',
  'HOST=0.0.0.0',
  'PORT=3000',
  '',
  'DATA_DIR=./data',
  'SAVE_SLOTS_PER_GAME=10',
].join('\n');

function expectOneProblem(problems: readonly string[], pattern: RegExp): void {
  expect(problems).toHaveLength(1);
  expect(problems[0] ?? '').toMatch(pattern);
}

describe('release-check example settings (SYS-40)', () => {
  it('release-check_accepts_the_four_non_secret_example_settings', () => {
    expect(checkExampleSettings(VALID_EXAMPLE_SETTINGS)).toEqual([]);
  });

  it('release-check_reports_an_unknown_repeated_empty_or_secret_like_example_setting', () => {
    expectOneProblem(
      checkExampleSettings(`${VALID_EXAMPLE_SETTINGS}\nNODE_ENV=production`),
      /NODE_ENV/,
    );

    expectOneProblem(checkExampleSettings(`${VALID_EXAMPLE_SETTINGS}\nPORT=4000`), /PORT/);

    expectOneProblem(
      checkExampleSettings(VALID_EXAMPLE_SETTINGS.replace('HOST=0.0.0.0', 'HOST=')),
      /HOST/,
    );

    for (const key of ['PASSWORD', 'SECRET', 'TOKEN', 'API_KEY']) {
      expectOneProblem(
        checkExampleSettings(`${VALID_EXAMPLE_SETTINGS}\n${key}=real-value`),
        new RegExp(key),
      );
    }
  });

  it('release-check_reports_a_missing_example_setting', () => {
    expectOneProblem(
      checkExampleSettings(
        VALID_EXAMPLE_SETTINGS.split('\n')
          .filter((line) => !line.startsWith('SAVE_SLOTS_PER_GAME='))
          .join('\n'),
      ),
      /SAVE_SLOTS_PER_GAME/,
    );
  });

  it('release-check_reports_each_missing_example_setting_for_empty_input', () => {
    const problems = checkExampleSettings('');
    expect(problems.length).toBeGreaterThanOrEqual(4);
    const text = problems.join('\n');
    for (const key of ['HOST', 'PORT', 'DATA_DIR', 'SAVE_SLOTS_PER_GAME']) {
      expect(text).toContain(key);
    }
  });
});

describe('release-check tracked secrets (SYS-40)', () => {
  it('release-check_reports_a_tracked_env_file_a_private_key_block_a_secret_like_assignment_or_a_credential_url', () => {
    const secretKeys = [
      'PASSWORD',
      'PASSWD',
      'SECRET',
      'TOKEN',
      'API_KEY',
      'PRIVATE_KEY',
      'CLIENT_SECRET',
      'ACCESS_KEY',
    ];
    const assignmentFile: TrackedFile = {
      path: 'config/settings.ts',
      content: secretKeys.map((key) => `${key}=real-${key.toLowerCase()}-value`).join('\n'),
    };
    const assignmentProblems = findTrackedSecretProblems([assignmentFile]);
    expect(assignmentProblems.length).toBeGreaterThanOrEqual(secretKeys.length);
    const assignmentText = assignmentProblems.join('\n');
    for (const key of secretKeys) {
      expect(assignmentText).toContain(key);
    }
    expect(assignmentText).toContain('config/settings.ts');

    const envProblem = findTrackedSecretProblems([{ path: '.env', content: 'PORT=3000\n' }]);
    expect(envProblem).toHaveLength(1);
    expect(envProblem[0] ?? '').toContain('.env');

    const privateKeyBlock = [
      ['-----BEGIN', 'RSA', 'PRIVATE', 'KEY-----'].join(' '),
      'abc',
      ['-----END', 'RSA', 'PRIVATE', 'KEY-----'].join(' '),
    ].join('\n');
    const keyProblem = findTrackedSecretProblems([
      { path: 'config/key.pem', content: privateKeyBlock },
    ]);
    expect(keyProblem).toHaveLength(1);
    expect(keyProblem[0] ?? '').toContain('config/key.pem');

    const credentialUrl = Buffer.from(
      'Y29uc3QgdXJsID0gInBvc3RncmVzOi8vYXBwOnJlYWxwYXNzd29yZEBkYi5leGFtcGxlLnRlc3QvZ2FtZXMiOw==',
      'base64',
    ).toString('utf8');
    const urlProblem = findTrackedSecretProblems([
      { path: 'config/database.ts', content: credentialUrl },
    ]);
    expect(urlProblem).toHaveLength(1);
    expect(urlProblem[0] ?? '').toContain('config/database.ts');
    expect(urlProblem[0] ?? '').toMatch(/credential|password|url/i);
  });

  it('release-check_ignores_prose_that_mentions_passwords_the_example_settings_file_and_test_messages_when_no_secret_value_is_present', () => {
    const files: readonly TrackedFile[] = [
      { path: '.env.example', content: VALID_EXAMPLE_SETTINGS },
      { path: 'GUIDE.md', content: 'Never put a password or secret key in a tracked file.' },
      {
        path: 'tests/unit/example.test.ts',
        content: "expect(message).toContain('password');\nexpect(message).not.toContain('secret');",
      },
      {
        path: 'apps/server/src/example.ts',
        content:
          '// A password field may appear in a later release.\n// A token is never stored here.',
      },
    ];

    expect(findTrackedSecretProblems(files)).toEqual([]);
  });

  it('release-check_returns_an_empty_list_for_no_tracked_files', () => {
    expect(findTrackedSecretProblems([])).toEqual([]);
  });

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
