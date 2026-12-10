import type { TrackedFile } from './release-check.js';

/**
 * Reports every retired internal README path and every source file that still holds a retired
 * legacy spec-ID comment (SYS-40).
 */
/* eslint-disable @typescript-eslint/no-unused-vars -- Phase 6 stub keeps the Phase 5 signature */
export function findRetiredContentProblems(_files: readonly TrackedFile[]): readonly string[] {
  throw new Error('Not implemented');
}
/* eslint-enable @typescript-eslint/no-unused-vars */
