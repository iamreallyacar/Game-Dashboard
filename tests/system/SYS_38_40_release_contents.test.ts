import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkExampleSettings,
  checkLicence,
  findTrackedSecretProblems,
  type TrackedFile,
} from '../../scripts/release-check.js';
import { REPO_ROOT } from '../helpers/server.js';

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
});
