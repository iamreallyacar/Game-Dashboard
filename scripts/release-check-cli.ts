import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  checkContainerRelease,
  checkDirectInstallRelease,
  checkExampleSettings,
  checkLicence,
  findTrackedSecretProblems,
  type TrackedFile,
} from './release-check.js';
import { findRetiredContentProblems } from './release-hygiene.js';

/**
 * Release Package command-line verification (SYS-34, SYS-37, SYS-38, SYS-40).
 *
 * Loads the shipped release files and the tracked file list, then returns every readable problem
 * with the exit code the command should use. The command entry point prints the result.
 */

export interface ReleaseCheckCliResult {
  readonly exitCode: number;
  readonly output: string;
}

function readReleaseFile(rootDirectory: string, fileName: string): string {
  return readFileSync(join(rootDirectory, fileName), 'utf8');
}

function readTrackedFiles(rootDirectory: string): readonly TrackedFile[] {
  const paths = execFileSync('git', ['ls-files', '-z'], {
    cwd: rootDirectory,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((path) => path.length > 0);
  return paths.map((path) => ({
    path,
    content: readFileSync(join(rootDirectory, path), 'utf8'),
  }));
}

function collectReleaseProblems(rootDirectory: string): readonly string[] {
  const guide = readReleaseFile(rootDirectory, 'GUIDE.md');
  const trackedFiles = readTrackedFiles(rootDirectory);
  return [
    ...checkContainerRelease(
      readReleaseFile(rootDirectory, 'Dockerfile'),
      readReleaseFile(rootDirectory, 'compose.yaml'),
      guide,
    ),
    ...checkDirectInstallRelease(readReleaseFile(rootDirectory, 'package.json'), guide),
    ...checkLicence(readReleaseFile(rootDirectory, 'LICENSE')),
    ...checkExampleSettings(readReleaseFile(rootDirectory, '.env.example')),
    ...findTrackedSecretProblems(trackedFiles),
    ...findRetiredContentProblems(trackedFiles),
  ];
}

export function runReleaseCheckCli(rootDirectory: string): Promise<ReleaseCheckCliResult> {
  const problems = collectReleaseProblems(rootDirectory);
  return Promise.resolve({
    exitCode: problems.length === 0 ? 0 : 1,
    output: problems.join('\n'),
  });
}

async function main(): Promise<void> {
  const result = await runReleaseCheckCli(process.argv[2] ?? process.cwd());
  if (result.output === '') {
    return;
  }
  console.error(result.output);
  process.exitCode = result.exitCode;
}

const entryPoint = process.argv[1];
if (entryPoint !== undefined && import.meta.url === pathToFileURL(entryPoint).href) {
  await main();
}

export type { TrackedFile };
