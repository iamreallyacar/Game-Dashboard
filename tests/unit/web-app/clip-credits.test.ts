import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findClipCreditProblems } from '../../../apps/web/src/audio/clip-credits.js';

const CLIPS_DIR = join(process.cwd(), 'apps/web/src/audio/clips');

function creditsDocument(rows: readonly string[], intro: string): string {
  return [
    '# Sound Clip Credits',
    '',
    intro,
    '',
    '| File | Source | Author | Licence | Change |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

const COMPLETE_ROW =
  '| `cheer-a.mp3` | https://commons.wikimedia.org/wiki/File:Cheer-a | Ann | CC0 | Trimmed |';
const NON_COMMONS_ROW = '| `cheer-a.mp3` | https://example.test/cheer-a | Ann | CC0 | Trimmed |';

function shippedCredits(): string {
  return readFileSync(join(CLIPS_DIR, 'CREDITS.md'), 'utf8');
}

function shippedClipFiles(): readonly string[] {
  return readdirSync(CLIPS_DIR)
    .filter((fileName) => fileName.endsWith('.mp3'))
    .sort();
}

describe('audio/clip-credits (SYS-39, REQ-20.8)', () => {
  it('audio/clip-credits_accepts_a_credits_table_that_names_Wikimedia_Commons_in_words_or_through_a_commons_source_url_and_gives_every_clip_a_source_author_licence_and_change', () => {
    expect(
      findClipCreditProblems(creditsDocument([COMPLETE_ROW], 'Wikimedia Commons'), ['cheer-a.mp3']),
    ).toEqual([]);

    const urlOnly = creditsDocument([COMPLETE_ROW], 'Sources taken from commons.wikimedia.org');
    expect(findClipCreditProblems(urlOnly, ['cheer-a.mp3'])).toEqual([]);

    const wordsOnly = creditsDocument([NON_COMMONS_ROW], 'Wikimedia Commons');
    expect(findClipCreditProblems(wordsOnly, ['cheer-a.mp3'])).toEqual([]);
  });

  it('audio/clip-credits_reports_a_clip_with_no_row_and_a_row_with_a_blank_source_author_licence_or_change', () => {
    const document = creditsDocument(
      [
        '| `cheer-a.mp3` |  | Ann | CC0 |  |',
        '| `cheer-b.mp3` | https://example.test/cheer-b | Ann | CC0 | Trimmed |',
        '| `cheer-c.mp3` | https://example.test/cheer-c |  | CC0 | Trimmed |',
        '| `cheer-d.mp3` | https://example.test/cheer-d | Ann |  | Trimmed |',
      ],
      'Wikimedia Commons',
    );

    const problems = findClipCreditProblems(document, [
      'cheer-a.mp3',
      'cheer-b.mp3',
      'cheer-c.mp3',
      'cheer-d.mp3',
      'cheer-e.mp3',
    ]);
    const text = problems.join('\n').toLowerCase();

    expect(problems).toHaveLength(5);
    expect(text).toContain('cheer-a.mp3');
    expect(text).toContain('cheer-c.mp3');
    expect(text).toContain('cheer-d.mp3');
    expect(text).toContain('cheer-e.mp3');
    expect(text).toContain('source');
    expect(text).toContain('change');
    expect(text).toContain('author');
    expect(text).toContain('licence');
  });

  it('audio/clip-credits_reports_a_document_that_names_Wikimedia_Commons_neither_in_words_nor_through_a_source_url_and_returns_a_problem_instead_of_throwing_for_a_malformed_table', () => {
    const unnamed = creditsDocument([NON_COMMONS_ROW], 'Sound sources');
    const unnamedProblems = findClipCreditProblems(unnamed, ['cheer-a.mp3']);
    expect(unnamedProblems).toHaveLength(1);
    expect(unnamedProblems.join('\n')).toMatch(/wikimedia/i);

    const malformed = [
      '# Sound Clip Credits',
      '',
      'Wikimedia Commons',
      '',
      '| File | Source | Author | Licence | Change |',
      '| --- | --- | --- | --- | --- |',
      '| `cheer-a.mp3` |',
    ].join('\n');
    expect(() => findClipCreditProblems(malformed, ['cheer-a.mp3'])).not.toThrow();
    const malformedProblems = findClipCreditProblems(malformed, ['cheer-a.mp3']);
    expect(malformedProblems.length).toBeGreaterThan(0);
    expect(malformedProblems.join('\n')).toContain('cheer-a.mp3');
  });

  it('audio/clip-credits_the_shipped_CREDITS_md_credits_every_recorded_clip_file_and_names_Wikimedia_Commons', () => {
    const problems = findClipCreditProblems(shippedCredits(), shippedClipFiles());
    expect(problems).toEqual([]);
    expect(shippedCredits()).toMatch(/Wikimedia Commons|commons\.wikimedia\.org/);
    for (const licence of ['CC0', 'CC BY 2.0 FR', 'CC BY-SA 3.0 US', 'CC BY-SA 4.0']) {
      expect(shippedCredits()).toContain(licence);
    }
  });

  it('audio/clip-credits_removing_one_clip_row_from_the_shipped_document_produces_a_problem_naming_that_clip', () => {
    const withoutHuatFaat = shippedCredits()
      .split('\n')
      .filter((line) => !line.includes('huat-faat.mp3'))
      .join('\n');

    const problems = findClipCreditProblems(withoutHuatFaat, shippedClipFiles());

    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join('\n')).toContain('huat-faat.mp3');
  });
});
