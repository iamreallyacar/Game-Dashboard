/* eslint-disable @typescript-eslint/no-unused-vars -- Phase 6 stubs keep the approved Phase 5 signatures until Phase 7 fills them in. */
/**
 * Release Package verification (SYS-34, SYS-37, SYS-38, SYS-40).
 *
 * Phase 6 stub: the public checks are declared with their M6 signatures but throw a
 * not-implemented error. Phase 7 replaces each throw with the real release check.
 */

export interface TrackedFile {
  readonly path: string;
  readonly content: string;
}

const NOT_IMPLEMENTED = 'The release check is not implemented yet';

/** Checks the container image, compose mapping, and hosting guide against the container route. */
export function checkContainerRelease(
  _dockerfile: string,
  _composeFile: string,
  _guide: string,
): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Checks the root package and guide against the direct-install route. */
export function checkDirectInstallRelease(_packageJson: string, _guide: string): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Checks the licence file for the MIT grant, warranty disclaimer, and copyright holder. */
export function checkLicence(_licence: string): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Checks the tracked example settings for the four documented non-secret settings. */
export function checkExampleSettings(_exampleSettings: string): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Scans every tracked file for a committed environment file, private key, secret, or credential URL. */
export function findTrackedSecretProblems(_files: readonly TrackedFile[]): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}
