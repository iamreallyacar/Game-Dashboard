import { describe, expect, it } from 'vitest';
import { checkDirectInstallRelease, checkLicence } from '../../../scripts/release-check.js';

const VALID_PACKAGE = JSON.stringify(
  {
    name: 'game-dashboard',
    private: true,
    type: 'module',
    engines: { node: '>=24' },
    scripts: {
      build: 'npm run build --workspaces',
      start: 'node --env-file-if-exists=.env apps/server/dist/index.js',
    },
  },
  null,
  2,
);

const VALID_GUIDE = [
  '# Hosting guide',
  '',
  '## Direct install',
  '',
  'Requires Node.js 24 or newer.',
  '',
  'Run `npm run build` and then `npm start`.',
].join('\n');

const VALID_LICENCE = [
  'MIT License',
  '',
  'Copyright (c) 2026 iamreallyacar',
  '',
  'Permission is hereby granted, free of charge, to any person obtaining a copy',
  'of this software and associated documentation files (the "Software"), to deal',
  'in the Software without restriction, including without limitation the rights',
  'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell',
  'copies of the Software, and to permit persons to whom the Software is',
  'furnished to do so, subject to the following conditions:',
  '',
  'The above copyright notice and this permission notice shall be included in all',
  'copies or substantial portions of the Software.',
  '',
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR',
  'IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,',
  'FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE',
  'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER',
  'LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,',
  'OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE',
  'SOFTWARE.',
].join('\n');

function expectOneProblem(problems: readonly string[], pattern: RegExp): void {
  expect(problems).toHaveLength(1);
  expect(problems[0] ?? '').toMatch(pattern);
}

describe('release-check direct install route (SYS-37)', () => {
  it('release-check_accepts_package_engines_Node_24_or_newer_a_build_script_a_start_script_and_the_direct_install_guide_steps', () => {
    expect(checkDirectInstallRelease(VALID_PACKAGE, VALID_GUIDE)).toEqual([]);
  });

  it('release-check_reports_a_missing_or_older_Node_engine_a_missing_build_or_start_script_or_a_guide_without_the_direct_install_steps', () => {
    const olderEngine = JSON.parse(VALID_PACKAGE) as { engines: { node: string } };
    olderEngine.engines.node = '>=22';
    expectOneProblem(
      checkDirectInstallRelease(JSON.stringify(olderEngine), VALID_GUIDE),
      /engine|node.?24/i,
    );

    const noEngine = JSON.parse(VALID_PACKAGE) as { engines?: { node: string } };
    delete noEngine.engines;
    expectOneProblem(
      checkDirectInstallRelease(JSON.stringify(noEngine), VALID_GUIDE),
      /engine|node.?24/i,
    );

    const noBuild = JSON.parse(VALID_PACKAGE) as { scripts: Record<string, string> };
    delete noBuild.scripts['build'];
    expectOneProblem(checkDirectInstallRelease(JSON.stringify(noBuild), VALID_GUIDE), /build/i);

    const noStart = JSON.parse(VALID_PACKAGE) as { scripts: Record<string, string> };
    delete noStart.scripts['start'];
    expectOneProblem(checkDirectInstallRelease(JSON.stringify(noStart), VALID_GUIDE), /start/i);

    const guideWithoutNode = VALID_GUIDE.replace('Requires Node.js 24 or newer.\n', '');
    expectOneProblem(checkDirectInstallRelease(VALID_PACKAGE, guideWithoutNode), /node.?24/i);

    const guideWithoutBuild = VALID_GUIDE.replace('`npm run build`', 'the build command');
    expectOneProblem(checkDirectInstallRelease(VALID_PACKAGE, guideWithoutBuild), /build/i);

    const guideWithoutStart = VALID_GUIDE.replace('`npm start`', 'the start command');
    expectOneProblem(checkDirectInstallRelease(VALID_PACKAGE, guideWithoutStart), /start/i);
  });

  it('release-check_reports_every_missing_part_for_empty_package_and_guide_inputs', () => {
    const problems = checkDirectInstallRelease('', '');
    expect(problems.length).toBeGreaterThanOrEqual(5);
    const text = problems.join('\n');
    expect(text).toMatch(/engine|node/i);
    expect(text).toMatch(/build/i);
    expect(text).toMatch(/start/i);
  });
});

describe('release-check licence (SYS-38)', () => {
  it('release-check_accepts_the_MIT_licence_text_with_a_copyright_holder', () => {
    expect(checkLicence(VALID_LICENCE)).toEqual([]);
  });

  it('release-check_reports_a_licence_without_the_MIT_grant_warranty_disclaimer_or_copyright_holder', () => {
    const withoutGrant = VALID_LICENCE.replace('Permission is hereby granted', 'You may use this');
    expectOneProblem(checkLicence(withoutGrant), /grant|permission/i);

    const withoutDisclaimer = VALID_LICENCE.replace(
      'THE SOFTWARE IS PROVIDED "AS IS"',
      'THE SOFTWARE COMES AS IT IS',
    );
    expectOneProblem(checkLicence(withoutDisclaimer), /warranty|disclaimer/i);

    const withoutHolder = VALID_LICENCE.replace('Copyright (c) 2026 iamreallyacar\n', '');
    expectOneProblem(checkLicence(withoutHolder), /copyright|holder/i);

    const blankHolder = VALID_LICENCE.replace(
      'Copyright (c) 2026 iamreallyacar',
      'Copyright (c) 2026',
    );
    expectOneProblem(checkLicence(blankHolder), /copyright|holder/i);
  });

  it('release-check_reports_every_missing_part_for_an_empty_licence_input', () => {
    const problems = checkLicence('');
    expect(problems.length).toBeGreaterThanOrEqual(3);
    const text = problems.join('\n');
    expect(text).toMatch(/grant|permission/i);
    expect(text).toMatch(/warranty|disclaimer/i);
    expect(text).toMatch(/copyright|holder/i);
  });
});
