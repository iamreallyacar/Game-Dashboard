import type { TrackedFile } from './release-check.js';

/** Internal package READMEs that the newer documentation replaced and that must not ship. */
const RETIRED_INTERNAL_READMES = new Set([
  'apps/server/README.md',
  'apps/server/src/games/README.md',
  'apps/web/README.md',
  'packages/block-game/README.md',
  'packages/number-game/README.md',
  'packages/seeded-random/README.md',
  'packages/stored-values/README.md',
]);

const SHIPPED_SOURCE = /\.(?:ts|svelte|js)$/;
const TEST_SOURCE = /\.(?:test|spec)\.(?:ts|svelte|js)$/;
// A retired spec ID starts a word and is followed by a number. Words that merely contain a prefix,
// such as SHOPPING-01, are prose and stay allowed.
const RETIRED_SPEC_ID = /(?<![A-Za-z0-9])(?:PS|PL|NG|BG|DF)-\d+/g;

function isShippedSource(path: string): boolean {
  return SHIPPED_SOURCE.test(path) && !TEST_SOURCE.test(path) && !path.startsWith('tests/');
}

/**
 * Reports every retired internal README path and every shipped source file that still holds a
 * retired legacy spec-ID comment (SYS-40). Test files and tests/ are excluded so earlier milestone
 * tests keep their historical references.
 */
export function findRetiredContentProblems(files: readonly TrackedFile[]): readonly string[] {
  const problems: string[] = [];
  for (const file of files) {
    if (RETIRED_INTERNAL_READMES.has(file.path)) {
      problems.push(`Tracked file ${file.path} is a retired internal README and must be removed`);
      continue;
    }
    if (!isShippedSource(file.path)) {
      continue;
    }
    for (const match of file.content.matchAll(RETIRED_SPEC_ID)) {
      problems.push(
        `Tracked source file ${file.path} contains the retired spec ID ${match[0]}`,
      );
    }
  }
  return problems;
}
