// @vitest-environment jsdom
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startBrowserApp } from '../../../apps/web/src/start-browser-app.js';

// Read from the working directory because jsdom replaces the global URL class the test helper uses.
const REPO_ROOT = process.cwd();

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-browser-build-'));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('start-browser-app (CON-13, SYS-34, SYS-37)', () => {
  it('start-browser-app_mounts_the_app_into_the_app_element', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ playerIds: [] }))),
    );
    document.body.innerHTML = '<div id="app"></div>';

    startBrowserApp();

    const appElement = document.getElementById('app');
    expect(appElement?.textContent).toContain('Game Dashboard');
  });

  it('start-browser-app_throws_a_clear_error_when_the_app_element_is_missing', () => {
    document.body.innerHTML = '';

    expect(() => {
      startBrowserApp();
    }).toThrow(/#app/);
  });

  it('start-browser-app_the_production_build_emits_index_html_a_hashed_entry_script_and_stylesheet_and_separate_sound_clips', () => {
    const outDir = makeTempFolder();
    execFileSync(
      process.execPath,
      [
        join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js'),
        'build',
        '--outDir',
        outDir,
        '--emptyOutDir',
      ],
      { cwd: join(REPO_ROOT, 'apps', 'web'), stdio: 'pipe' },
    );

    const html = readFileSync(join(outDir, 'index.html'), 'utf8');
    const scriptMatch = /assets\/[A-Za-z0-9_]+-[A-Za-z0-9_-]{6,}\.js/.exec(html);
    const styleMatch = /assets\/[A-Za-z0-9_]+-[A-Za-z0-9_-]{6,}\.css/.exec(html);
    expect(scriptMatch).not.toBeNull();
    expect(styleMatch).not.toBeNull();
    expect(existsSync(join(outDir, scriptMatch?.[0] ?? ''))).toBe(true);
    expect(existsSync(join(outDir, styleMatch?.[0] ?? ''))).toBe(true);

    const soundClips = readdirSync(join(outDir, 'assets')).filter((fileName) =>
      fileName.endsWith('.mp3'),
    );
    expect(soundClips.length).toBeGreaterThan(0);
  }, 60_000);
});
