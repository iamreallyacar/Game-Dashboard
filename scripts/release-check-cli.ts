/* eslint-disable @typescript-eslint/no-unused-vars -- Phase 6 stub keeps the approved Phase 5 signature until Phase 7 fills it in. */
import type { TrackedFile } from './release-check.js';

/**
 * Release Package command-line verification (SYS-34, SYS-37, SYS-38, SYS-40).
 *
 * Phase 6 stub: the CLI entry point is declared with its M6 behavior but throws a
 * not-implemented error. Phase 7 loads the shipped files and the tracked file list,
 * prints every problem, and exits nonzero when any check fails.
 */

export interface ReleaseCheckCliResult {
  readonly exitCode: number;
  readonly output: string;
}

export function runReleaseCheckCli(_rootDirectory: string): Promise<ReleaseCheckCliResult> {
  return Promise.reject(new Error('The release check command is not implemented yet'));
}

export type { TrackedFile };
